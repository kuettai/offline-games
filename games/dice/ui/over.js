// Pip Climb screens, part 11: run over, the practice fight, Stats and the Library.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, DS = priv.DS, Mt = priv.Mt, R = priv.R, REC = priv.REC, achToast = priv.achToast,
      brief = priv.brief, clsOpen = priv.clsOpen, codeLabel = priv.codeLabel, dd = priv.dd, esc = priv.esc,
      foeName = priv.foeName, lvRead = priv.lvRead, lvWrite = priv.lvWrite, metaRead = priv.metaRead,
      metaWrite = priv.metaWrite, recSave = priv.recSave, render = priv.render, renderFight = priv.renderFight,
      save = priv.save, say = priv.say, setTutDone = priv.setTutDone, startRun = priv.startRun,
      theName = priv.theName, toCover = priv.toCover, toast = priv.toast, toffLong = priv.toffLong,
      toffTag = priv.toffTag, wH = priv.wH, wpOpen = priv.wpOpen;
  priv.addPasted = addPasted; priv.closeLib = closeLib; priv.closeStats = closeStats; priv.endTutorial = endTutorial;
  priv.finish = finish; priv.openPaste = openPaste; priv.openStats = openStats; priv.renderLib = renderLib;
  priv.renderOver = renderOver; priv.renderRec = renderRec; priv.renderStats = renderStats; priv.seenGet = seenGet;
  priv.seenPut = seenPut; priv.seenSync = seenSync; priv.share = share; priv.startTutorial = startTutorial;
  priv.statsCopy = statsCopy; priv.statsImport = statsImport; priv.statsSaveFile = statsSaveFile; priv.sxMsg = sxMsg;
  priv.tutHint = tutHint;
  // ---- run over ----
  function finish() {
    var s = ui.S;
    if (!s.recorded) {
      s.recorded = true;
      var o = s.over, today = D.dailyCode(), zen = s.level === D.ZEN;
      // v1.29.0: Pips for this run go in the wallet (win or lose); the class counts as played.
      var mst = metaRead();
      s.pipsGot = Mt.earn(mst, s);
      var ach = Mt.achRun(mst, s);   // v1.38.0 pact challenges
      s.achGot = ach.got;
      Mt.winAdd(mst, s);   // v1.88.0 won before: the start screen marks
      metaWrite(mst);
      if (ach.done.length) setTimeout(function () { achToast(ach.done); }, 400);
      // Zen counts for nothing in Stats; a won level opens the next one.
      if (window.Stats && !zen) {
        Stats.record('dice', { result: o.won ? 'win' : 'loss', score: o.score, timeMs: s.elapsed, level: 'all',
          daily: s.daily && D.parseCode(s.code).seed === D.parseCode(today).seed,
          extra: { rooms: s.rooms, foes: s.foes, bosses: s.bosses, daily: s.daily ? 1 : 0, level: s.level, win_sword: o.won && (s.weapon || 'sword') === 'sword' ? 1 : 0, win_dual: o.won && s.weapon === 'dual' ? 1 : 0, win_long: o.won && s.weapon === 'long' ? 1 : 0, win_fire: o.won && s.weapon === 'fire' ? 1 : 0,
            win_warrior: o.won && (s.cls || 'warrior') === 'warrior' ? 1 : 0, win_archer: o.won && s.cls === 'archer' ? 1 : 0,
            win_guardian: o.won && s.cls === 'guardian' ? 1 : 0, win_tower: o.won && s.weapon === 'tower' ? 1 : 0, win_spiked: o.won && s.weapon === 'spiked' ? 1 : 0, win_mace: o.won && s.weapon === 'mace' ? 1 : 0, win_bash: o.won && s.weapon === 'bash' ? 1 : 0,
            win_druid: o.won && s.cls === 'druid' ? 1 : 0, win_magician: o.won && s.cls === 'magician' ? 1 : 0, win_bear: o.won && s.weapon === 'bear' ? 1 : 0, win_wolf: o.won && s.weapon === 'wolf' ? 1 : 0, win_wyvern: o.won && s.weapon === 'wyvern' ? 1 : 0, win_owl: o.won && s.weapon === 'owl' ? 1 : 0,
            win_mage: o.won && s.cls === 'mage' ? 1 : 0, win_oak: o.won && s.weapon === 'oak' ? 1 : 0, win_firestaff: o.won && s.weapon === 'firestaff' ? 1 : 0, win_rune: o.won && s.weapon === 'rune' ? 1 : 0, win_storm: o.won && s.weapon === 'storm' ? 1 : 0,
            win_short: o.won && s.weapon === 'short' ? 1 : 0, win_longbow: o.won && s.weapon === 'longbow' ? 1 : 0, win_cross: o.won && s.weapon === 'cross' ? 1 : 0, win_acid: o.won && s.weapon === 'acid' ? 1 : 0,
            firstwin: s.fwGot ? 1 : 0,   // v1.85.0 the first win with a subclass (Mt.FIRST_WIN Pips)
            pips: s.pipsGot || 0, toff: s.toff ? 1 : 0, deep: s.deepWon ? 1 : 0, threat: Mt.threatPts(s.thrPick), resigned: o.cause === 'resigned' ? 1 : 0 } });   // v1.33.0: cause 'resigned'
      }
      if (o.won && !zen) {
        var lv = lvRead();
        // v1.153.0 a first win at a level opens the next one: say it once (s.lvUp) and pick it on the cover.
        if (s.level > lv.won && s.level < D.TOP) { s.lvUp = s.level + 1; lv.pick = s.lvUp; }
        if (s.level > lv.won) lv.won = s.level;
        if (s.cls === 'archer' && s.level > (lv.wonA == null ? -1 : lv.wonA)) lv.wonA = s.level;   // opens bows
        if (s.cls === 'mage' && s.level > (lv.wonM == null ? -1 : lv.wonM)) lv.wonM = s.level;   // opens staffs (v1.26.0) and the Guardian (v1.28.0)
        if (s.cls === 'guardian' && s.level > (lv.wonG == null ? -1 : lv.wonG)) lv.wonG = s.level;   // opens shields (v1.28.0) and the Druid (v1.58.0)
        if (s.cls === 'druid' && s.level > (lv.wonD == null ? -1 : lv.wonD)) lv.wonD = s.level;   // opens beasts (v1.58.0) and the Magician (v1.70.0)
        if (s.cls === 'magician' && s.level > (lv.wonK == null ? -1 : lv.wonK)) lv.wonK = s.level;   // v1.70.0
        lvWrite(lv);
      }
      R.addResult('dice', s.code, { who: 'You', won: o.won, reached: o.won ? D.FLOORS : o.floor, score: o.score, time: D.mmss(s.elapsed), restarts: s.restarts || 0 });
    }
    save();
    render();
    window.scrollTo(0, 0);
    if (window.FX) { if (s.over.won) FX.confetti && FX.confetti(); }
  }
  function renderOver() {
    var s = ui.S, o = s.over, sc = D.score(s);
    var lvl = D.lvl(s.level || 0);
    $('ov-banner').innerHTML = o.deep === 'won' ? 'Deep!<small>' + esc(theName(D.deepBoss(s.seed))) + ' is beaten on the secret floor 4. +' + D.DEEP_PIPS + ' base Pips and a Deep mark.</small>'
      : o.deep === 'lost' ? 'Run won<small>' + esc(theName(D.deepBoss(s.seed))) + ' got you on the secret floor 4. The run still counts as won.</small>'
      : o.won ? 'Run won<small>The ' + esc(foeName('king')) + ' is beaten' + (s.level && !lvl.zen ? ' on level ' + s.level : '') + (o.won && !lvl.zen && s.lvUp ? '. Level ' + s.lvUp + ' is open.' : '') + '</small>'
      : 'Run lost<small>' + (o.cause === 'resigned' ? 'You gave up on floor ' + o.floor : s.fight ? 'Beaten by the ' + esc(foeName(s.fight.foe)) + ' on floor ' + o.floor : 'On floor ' + o.floor) + '</small>';
    $('ov-tag').hidden = !s.daily;
    toffTag($('ov-toff'), s);
    $('ov-next').hidden = !(o.won && s.lvUp);
    if (s.lvUp) $('ov-next').textContent = 'Play level ' + s.lvUp;
    var rt = !ui.T && !D.cantRetry(s);
    $('ov-retrybox').hidden = !rt;
    if (rt) $('ov-rnote').textContent = 'Back to the start of the fight you lost, with the same dice. No limit; each retry counts as a restart (so far: ' + (s.restarts || 0) + ').';
    $('ov-code').textContent = codeLabel(s);
    // v1.29.0: the Pips this run earned.
    var pg = $('ov-pips'), mst = metaRead();
    pg.hidden = s.pipsGot == null;
    if (s.pipsGot != null) pg.innerHTML = '<b>+' + s.pipsGot + ' Pips</b> <span class="muted">\u00b7 ' + (s.level === D.ZEN ? 'Zen earns none' : 'you have ' + mst.pips) +
      (Mt.treeOpen(lvRead()) ? '. Spend them in the Hero tree.' : '. Win a run to open the Hero tree.') + '</span>' +
      // v1.153.0 a loss before the first win: say it is normal, and that the Pips stay (review rank 9)
      (!o.won && s.level !== D.ZEN && !Mt.treeOpen(lvRead()) ? '<span class="pg-gold" id="ov-first">Most first runs end at the first boss. Your Pips are kept for the Hero tree.</span>' : '') +
      (s.toff ? '<span class="pg-gold" id="ov-toffl">Played with the ' + esc(toffLong(s).replace(' this run', '')) + '. Same Pips as with ' + (s.toff.length > 1 ? 'them' : 'it') + ' on.</span>' : '') +   // v1.168.0
      (s.fwGot ? '<span class="pg-gold" id="ov-fw">First win with the ' + esc(D.weapon(s.weapon).name) + ': +' + s.fwGot + ' Pips (once)</span>' : '') +   // v1.85.0
      (s.level !== D.ZEN && Mt.goldWon(s) > 0 ? '<span class="pg-gold" id="ov-gpips">Gold won ' + Mt.goldWon(s) + ' \u2192 ' + Mt.goldPips(s) + (Mt.goldPips(s) === 1 ? ' Pip' : ' Pips') + '</span>' : '');   // v1.39.0; v1.65.1 gold won (not the start gold)
    var dt = s.daily && D.codeDate(s.code);
    $('ov-day').textContent = dt ? D.dayLabel(dt) : '';
    $('ov-score').textContent = D.num(sc.total);
    $('ov-rows').innerHTML = sc.rows.map(function (r) {
      return '<li><span>' + r.label + '</span><span>' + r.n + ' \u00d7 ' + r.each + ' = ' + D.num(r.pts) + '</span></li>';
    }).join('') + (sc.mult !== 1 ? '<li><span>' + (lvl.zen ? 'Zen: no score' : 'Danger level ' + s.level) + '</span><span>' + D.num(sc.sub) + ' \u00d7 ' + sc.mult + ' = ' + D.num(sc.total) + '</span></li>' : '') + '<li><span>Time</span><span class="muted">' + D.mmss(s.elapsed) + '</span></li>' +
      '<li><span>Restarts (turn or battle)</span><span' + (s.restarts ? '' : ' class="muted"') + '>' + (s.restarts || 0) + '</span></li>';
    renderVersus();
    $('sharebox').textContent = D.shareText(s);
  }
  function renderVersus() {
    var rows = R.sortRows(R.results('dice', ui.S.code));
    $('versus').innerHTML = rows.length ? rows.map(function (r) {
      return '<tr' + (r.who === 'You' ? ' class="me"' : '') + '><td>' + esc(r.who) + '</td><td>' + (r.won ? 'won' : r.reached) + (r.restarts ? ' <small class="muted">' + r.restarts + (r.restarts === 1 ? ' restart' : ' restarts') + '</small>' : '') + '</td><td>' + D.num(r.score) + '</td><td>' + esc(r.time || '') + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">No results yet.</td></tr>';
  }
  function share() {
    var text = D.shareText(ui.S);
    if (navigator.share) { navigator.share({ text: text }).catch(function () { /* closed */ }); return; }
    copy(text);
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Copied. Paste it in a message.'); }, function () { toast('Copy the text in the box.'); });
    } else toast('Copy the text in the box.');
  }
  function openPaste() {
    var box = $('pastebox'), inp = $('paste-in');
    box.hidden = false;
    $('paste-err').textContent = '';
    inp.value = '';
    inp.focus();
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) { if (!inp.value && D.parseResult(t)) inp.value = t; }, function () { /* no permission */ });
    }
  }
  function addPasted(text) {
    var r = D.parseResult(text), err = $('paste-err');
    if (!r) { err.textContent = 'That does not look like a Pip Climb result. It needs the Code line and the points line.'; return false; }
    if (r.code !== ui.S.code) { err.textContent = 'That result is for ' + r.code + ', not ' + ui.S.code + '.'; return false; }
    var n = R.results('dice', ui.S.code).filter(function (x) { return x.who !== 'You'; }).length + 1;
    var row = { who: 'Pasted ' + n, won: r.won, reached: r.won ? D.FLOORS : r.floor, score: r.score, time: r.time, restarts: r.restarts || 0 };
    if (R.hasResult('dice', ui.S.code, row) || !R.addResult('dice', ui.S.code, row)) { err.textContent = 'That result is in the table already.'; return false; }
    $('pastebox').hidden = true;
    renderVersus();
    toast('Added to the table.');
    return true;
  }

  // ---- the practice fight ----
  ui.TUT = [
    { need: 'roll', msg: 'Each turn you roll your dice. Tap Roll.' },
    { die: 5, card: 'sword', msg: 'Put the 5 on Sword to hit for 5. Drag it there, or tap the 5 and then Sword.' },
    { die: 3, card: 'shield', msg: 'The foe\u2019s Next line is its next move: Swing 3. Put the 3 on Shield to block it.' },
    { die: 6, card: 'torch', msg: 'Torch takes a 5 or 6. Put the 6 on Torch: the foe burns 3 every turn.' },
    { need: 'end', msg: 'The 2 fits nowhere. That is fine. Tap End turn: the foe swings, and your Shield blocks it.' },
    { need: 'reroll', msg: 'Two 1s do little. Roll them again: tap Re-roll, tap both 1s, then Roll 2. The 5 and the 3 stay.' },
    { die: 4, card: 'cleaver', msg: 'You kept the 5 and the 3. Cleaver cuts a die in two. Put the 4 on Cleaver.' },
    { die: 2, card: 'shield', msg: 'Now you have two 2s. The foe swings for 2: put a 2 on Shield.' },
    { die: 5, card: 'sword', msg: 'Put the 5 on Sword to win.' }
  ];
  function startTutorial(then) {
    ui.T = D.tutorial();
    ui.tutStep = 0; ui.tutRolled = false; ui.tutThen = then || null; ui.sel = -1; ui.rr = null;
    render();
    $('foe-art').dataset.foe = '';
    renderFight();
    tutHint();
    window.scrollTo(0, 0);
  }
  function tutHint() { if (ui.T && ui.TUT[ui.tutStep]) say(ui.TUT[ui.tutStep].msg, 'tut'); }
  function endTutorial() {
    setTutDone();
    ui.rr = null;
    var then = ui.tutThen;
    ui.T = null; ui.tutThen = null;
    if (then) startRun(then); else toCover();
  }

  // ---- Stats (v1.27.0): recorded runs as tables; Export (Save file, Copy), Import, Clear ----
  ui.statsOpen = false; ui.statsWho = '*'; var statsFrom = '';
  function renderRec() {
    $('rec-toggle').setAttribute('aria-pressed', String(!!(REC && REC.on)));
    $('stats-open').hidden = !REC;
    $('rec-toggle').hidden = !REC;
  }
  var DEEP_MARK = '<svg class="deepmark" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 11 H4 V8 H7 V5 H10 V2"/></svg>';
  function sxMsg(t) { $('sx-msg').textContent = t; }
  function sxTable(label, head, rows) {
    if (!rows.length) return '';
    return '<table class="versus sx" aria-label="' + esc(label) + '"><caption>' + esc(label) + '</caption><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
  }
  function sxRow(cells, few) { return '<tr' + (few ? ' class="few"' : '') + '>' + cells.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th scope="row">' + esc(c) + '</th>'; }).join('') + '</tr>'; }
  // v1.154.0 Your progress (review rank 14): one view of the climb, from the Pip save and the On this code results (not
  // Record stats, so it shows with recording off): hero tree boxes, Pips, weapons won, each class's best level, signature
  // tasks, and the Daily of the last 7 days (each day's best try on this phone).
  function dailyWeek() {
    var all = {};
    try { all = JSON.parse(localStorage.getItem('og.dice.results.v1')) || {}; } catch (e) { all = {}; }
    var best = {};
    Object.keys(all).forEach(function (code) {
      var dt = D.codeDate(code), rows = Array.isArray(all[code]) ? all[code].filter(function (r) { return r && r.who === 'You'; }) : [];
      if (!dt || !rows.length) return;
      var k = dt.toDateString(), b = R.sortRows(rows)[0];
      if (!best[k] || R.sortRows([best[k], b])[0] === b) best[k] = b;
    });
    var out = [], d = new Date();
    for (var i = 0; i < 7; i++) {
      var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i), b = best[day.toDateString()];
      out.push({ label: (i ? '' : 'Today, ') + D.dayLabel(day), r: b || null });
    }
    return out;
  }
  function progressHtml(mst) {
    var own = (mst.own || []).filter(function (id) { return Mt.node(id); }).length, wn = 0, wt = 0;
    D.CLASSES.forEach(function (k) { k.weapons.forEach(function (w) { wt++; if (Mt.wonOf(mst, 'w', w.id).any) wn++; }); });
    var spent = Mt.spentOn(mst), wk = dailyWeek(), played = wk.filter(function (x) { return x.r; }).length;
    var h = '<h3 class="lb-h" id="prog-h">Your progress</h3><ul class="rows" id="prog">' +
      '<li><span>Hero tree boxes</span><span><b>' + own + '</b> of ' + Mt.NODES.length + '</span></li>' +
      '<li><span>Pips spent</span><span><b>' + D.num(spent) + '</b> \u00b7 ' + D.num(mst.pips) + ' to spend</span></li>' +
      '<li><span>Weapons won</span><span><b>' + wn + '</b> of ' + wt + '</span></li>' +
      '<li><span>Signature tasks</span><span><b>' + Mt.sigOpen(mst) + '</b> of ' + Mt.SIGS.length + '</span></li>' +
      (mst.toffWins ? '<li id="prog-toff"><span>Wins with a tree off</span><span><b>' + mst.toffWins + '</b></span></li>' : '') + '</ul>';   // v1.168.0
    h += sxTable('Best level by class', ['Class', 'Best'], D.CLASSES.filter(function (k) { return !k.secret; }).map(function (k) {
      var wo = Mt.wonOf(mst, 'c', k.id);
      return sxRow([k.name, !clsOpen(k) ? '<span class="muted">locked</span>' : wo.best >= 0 ? 'Level ' + wo.best : wo.zen ? 'Zen only' : wo.any ? 'won' : '<span class="muted">none yet</span>'], false);
    }));
    h += sxTable('Daily, last 7 days: ' + played + ' of 7 played', ['Day', 'Best try'], wk.map(function (x) {
      return sxRow([x.label, x.r ? (x.r.won ? 'won' : 'floor ' + x.r.reached) + ' \u00b7 ' + D.num(x.r.score) : '<span class="muted">not played</span>'], false);
    }));
    return h;
  }
  function renderStats() {
    var all = REC.runs, who = DS.players(all);
    if (ui.statsWho !== '*' && who.indexOf(ui.statsWho) < 0) ui.statsWho = '*';
    var runs = ui.statsWho === '*' ? all : all.filter(function (r) { return (r.player || '') === ui.statsWho; });
    $('sx-note').textContent = (REC.on ? 'Record stats is on. Each new run is kept on this phone (the last ' + DS.MAX_RUNS + '). Nothing is sent anywhere.'
      : 'Record stats is off. Turn it on under the game to record your next runs.') + ' Rows with fewer than ' + DS.FEW + ' are grey: too few to tell.';
    if (document.activeElement !== $('sx-player')) $('sx-player').value = REC.player || '';
    $('sx-who').innerHTML = '<option value="*">All players</option>' + who.map(function (p) { return '<option value="' + esc(p) + '"' + (p === ui.statsWho ? ' selected' : '') + '>' + esc(p || 'No name') + '</option>'; }).join('');
    var T = DS.tables(runs, D), h = '';
    if (!runs.length) h = '<p class="note sx-none">No runs recorded yet.</p>';
    else {
      h += '<ul class="rows"><li><span>Runs</span><span><b>' + T.runs + '</b></span></li><li><span>Won</span><span>' + T.won + ' \u00b7 ' + T.winPct + '%</span></li>' +
        (T.deep ? '<li><span>' + DEEP_MARK + ' Deep (secret floor 4 won)</span><span>' + T.deep + '</span></li>' : '') + '</ul>';
      // Foe dice round 2: a Deep column (a small stair) once any run won the secret floor 4.
      var grp = function (label, list) { return sxTable(label, [label.replace('By ', ''), 'Runs', 'Won', 'Win %'].concat(T.deep ? ['Deep'] : []), list.map(function (g) { return sxRow([g.label, g.runs, g.won, g.winPct + '%'].concat(T.deep ? [g.deep ? DEEP_MARK + ' ' + g.deep : '\u2013'] : []), g.few); })); };
      h += grp('By class', T.byClass) + grp('By weapon', T.byWeapon) + grp('By level', T.byLevel);
      var items = function (label, list) {
        return sxTable(label, [label, 'Seen', 'Pick %', 'Win %'], list.map(function (x) { return sxRow([x.label, x.offered, x.pickPct + '%', x.runs ? x.winPct + '% <small>(' + x.runs + ')</small>' : '\u2013'], x.few); }));
      };
      h += items('Cards', T.cards) + items('Artifacts', T.arts) + items('Other picks', T.other);
      h += sxTable('Foes', ['Foe', 'Fights', 'Turns', 'Lost', 'Died'], T.foes.map(function (g) { return sxRow([g.label, g.fights, g.avgTurns, g.avgLost, g.deaths], g.few); }));
      h += '<p class="note">Seen: times it was offered. Pick %: how often it was taken. Win %: runs that took it and won (how many runs). Turns and Lost (health) are a fight\u2019s average.</p>';
    }
    // v1.87.0 the signature boxes (hero tree): which tasks are done, from the Pip save (not the recorded runs).
    var mst = metaRead();
    h = sxTable('Signature boxes: ' + Mt.sigOpen(mst) + ' of ' + Mt.SIGS.length + ' open', ['Box', 'Tree', 'Task as', 'Open'], Mt.SIGS.map(function (x) {
      var done = Mt.achDone(mst, x.id);
      return sxRow([x.name, esc(D.cls(x.cls).name), esc(D.cls(x.by).name), done ? (Mt.owns(mst, x.id) ? 'Owned' : 'Open \u2713') : 'Locked'], false);
    })) + h;
    // v1.88.0 won before: each weapon (beast, hands) with a win, its levels won (L3: + the most threat points).
    var wrows = [];
    D.CLASSES.forEach(function (k) {
      k.weapons.forEach(function (w) {
        var wo = Mt.wonOf(mst, 'w', w.id);
        if (!wo.any) return;
        var lvs = ['0', '1', '2', '3', 'z'].filter(function (x) { return wo.lv.hasOwnProperty(x); }).map(function (x) { return x === 'z' ? 'Zen' : x === String(D.TOP) && wo.lv[x] ? x + '+' + wo.lv[x] : x; });   // v1.89.0 levels 0-3
        wrows.push(sxRow([w.name, esc(k.name), wo.best >= 0 ? 'L' + wo.best : wo.zen ? 'Zen' : '\u2713', lvs.length ? lvs.join(' ') : 'level not known'], false));
      });
    });
    h = sxTable('Won before', ['Weapon', 'Class', 'Best', 'Levels won'], wrows) + h;
    h = progressHtml(mst) + h;   // v1.154.0 one progress view first (review rank 14)
    $('sx-tables').innerHTML = h;
    $('sx-save').disabled = $('sx-copy').disabled = $('sx-clear').disabled = !all.length;
  }
  function openStats() { if (!REC) return; statsFrom = dd.dataset.screen; ui.statsOpen = true; sxMsg(''); render(); window.scrollTo(0, 0); }
  function closeStats() { ui.statsOpen = false; if (statsFrom === 'cover' || !ui.S) toCover(); else { render(); window.scrollTo(0, 0); } $('stats-open').focus(); }
  // ---- v1.80.0 Library (dice-lib.js): every entry built from the game's tables; '?' for what you have not met ----
  // seen (cards and artifacts offered or held, gifts, foes fought, foe dice) and Show all live in the meta save.
  var DL = window.DiceLib; ui.libOpen = false; var libFrom = '', libBtn = null, libTab = 'basics', libSeen = null;
  function seenGet() { if (!libSeen) libSeen = DL.cleanSeen(metaRead().seen); return libSeen; }
  function seenPut() { var st = metaRead(); st.seen = libSeen; metaWrite(st); }
  function seenSync(s) { if (DL && s && s !== ui.T && DL.mark(seenGet(), s)) seenPut(); }
  function openLib(btn) { if (!DL) return; libFrom = dd.dataset.screen; libBtn = btn; ui.libOpen = true; render(); window.scrollTo(0, 0); $('lib-q').focus(); }
  function closeLib() { ui.libOpen = false; if (libFrom === 'cover' || !ui.S) toCover(); else { render(); window.scrollTo(0, 0); } var kb = libKey && document.querySelector('#fight [data-lib="' + libKey + '"]'); libKey = ''; if (libBtn && libBtn.offsetParent) libBtn.focus(); else if (kb && kb.offsetParent) kb.focus(); }
  function libBuild() { return DL.build({ seen: seenGet(), all: !!metaRead().libAll, clsOpen: clsOpen, wpOpen: wpOpen, sigDone: function (id) { return Mt.achDone(metaRead(), id); } }); }
  // v1.107.1 a fight chip or the foe tip's Library button (data-lib: a row key) opens the Library at that row; Back
  // comes back to the fight. A key with no open row (a '?' row) opens nothing.
  var libKey = '';
  function libAt(key, btn) {
    if (!DL || ui.T) return;
    var t = libBuild().filter(function (x) { return x.groups.some(function (g) { return g.rows.some(function (r) { return r.key === key && !r.hid; }); }); })[0];
    if (!t) return;
    libTab = t.id; libKey = key; $('lib-q').value = '';
    openLib(btn);
    var el = $('lib-body').querySelector('[data-key="' + key + '"]');
    if (el) { el.classList.add('lb-hit'); el.tabIndex = -1; el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); }
  }
  function libChip(e) {
    var b = e.target.closest && e.target.closest('[data-lib]');
    if (!b || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); libAt(b.dataset.lib, b);
  }
  ['me-fx', 'foe-fx', 'foe-tip'].forEach(function (id) { $(id).addEventListener('click', libChip); $(id).addEventListener('keydown', libChip); });
  function renderLib() {
    var all = !!metaRead().libAll, q = $('lib-q').value;
    var tabs = libBuild();
    $('lib-tabs').innerHTML = DL.TABS.map(function (t) { var on = t[0] === libTab && !q.trim(); return '<button type="button" role="tab" class="btn" data-tab="' + t[0] + '" aria-selected="' + on + '" tabindex="' + (t[0] === libTab ? 0 : -1) + '">' + esc(t[1]) + '</button>'; }).join('');
    var n = DL.render($('lib-body'), tabs, { tab: libTab, q: q, brief: brief, words: function (t) { return wH(t); } });   // v1.137.0 icon lines
    $('lib-n').textContent = q.trim() ? n + (n === 1 ? ' match' : ' matches') : '';
    $('lib-all').setAttribute('aria-pressed', String(all));
  }
  $('lib-open').addEventListener('click', function () { openLib(this); });
  $('pz-lib').addEventListener('click', function () { openLib(this); });
  $('lib-back').addEventListener('click', closeLib);
  $('lib-q').addEventListener('input', renderLib);
  $('lib-all').addEventListener('click', function () { var st = metaRead(); st.libAll = !st.libAll; if (!st.libAll) delete st.libAll; metaWrite(st); renderLib(); $('lib-all').focus(); });
  $('lib-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; libTab = b.dataset.tab; $('lib-q').value = ''; renderLib(); $('lib-tabs').querySelector('[data-tab="' + libTab + '"]').focus(); });
  $('lib-tabs').addEventListener('keydown', function (e) {   // arrow keys move along the tabs
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); var ids = DL.TABS.map(function (t) { return t[0]; }); libTab = ids[(ids.indexOf(libTab) + d + ids.length) % ids.length];
    $('lib-q').value = ''; renderLib(); $('lib-tabs').querySelector('[data-tab="' + libTab + '"]').focus();
  });
  $('lib').addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); if ($('lib-q').value) { $('lib-q').value = ''; renderLib(); } else closeLib(); } });
  // v1.29.0: the export also carries your Pips, hero tree and threat pick (a backup to read; Import adds runs only).
  function statsText() { var o = DS.exportObj(REC); o.meta = metaRead(); return JSON.stringify(o); }
  function statsName() { return 'pip-climb-stats' + (REC.player ? '-' + REC.player.replace(/[^\w-]+/g, '_').slice(0, 20) : '') + '-' + new Date().toISOString().slice(0, 10) + '.json'; }
  function statsSaveFile() {
    var text = statsText(), name = statsName(), n = REC.runs.length + (REC.runs.length === 1 ? ' run' : ' runs');
    // A phone app on iOS (added to the home screen) cannot download: hand the file to the share sheet.
    if (navigator.standalone === true && navigator.share && typeof File === 'function') {
      try {
        var file = new File([text], name, { type: 'application/json' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'Pip Climb stats' }).then(function () { sxMsg('Shared ' + name + ' (' + n + ').'); }, function () { /* closed */ });
          return;
        }
      } catch (e) { /* fall back to a download */ }
    }
    var url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = name; a.hidden = true;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    sxMsg('Saved ' + name + ' (' + n + ').');
  }
  function statsCopy() {
    var text = statsText(), box = $('sx-in');
    var fallback = function () { box.value = text; box.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* no */ } sxMsg(ok ? 'Copied. Paste it in a message.' : 'Copy the text in the box.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { sxMsg('Copied ' + REC.runs.length + ' runs. Paste it in a message.'); }, fallback);
    else fallback();
  }
  function statsImport(text) {
    var p = DS.parse(text);
    if (!p) { sxMsg('That is not Pip Climb stats. Paste the text from Copy, or pick a saved file.'); return; }
    var n = DS.merge(REC, p.runs);
    recSave();
    $('sx-in').value = '';
    renderStats();
    sxMsg('Added ' + n + (n === 1 ? ' run' : ' runs') + (p.runs.length - n ? ' (' + (p.runs.length - n) + ' already here)' : '') + (p.player ? ' from ' + p.player : '') + '.');
  }


  priv.DL = DL;
})();
