// Shape Area UI: the figure, Type answer and Steps modes, the pad, rule chips,
// 3-step hints, undo, show answer, codes (# Code, share, ?p= links), daily,
// timer, pause, save, stats.
(function () {
  'use strict';
  var KEY = 'og.shapearea.v1';
  var A = window.ShapeArea, FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var mainEl = document.querySelector('.area'), figEl = $('fig'), linesEl = $('lines'), chipsEl = $('chips'), padWrap = $('pad-wrap');
  var sayEl = $('say'), levelSel = $('level'), timerEl = $('timer'), countsEl = $('counts'), statusEl = $('status'), ansEl = $('ans');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err'), doneEl = $('done');
  var hintBtn = $('hint'), undoBtn = $('undo'), giveBtn = $('giveup');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  // S is saved: { code, daily, level, mode, hist: [{k:'line', i} | {k:'type', part}], typed, pending,
  //   wrong, hints, hint: {i, tier} | null, elapsed, paused, solved, gaveUp }
  var S = null, P = null;   // P: the puzzle for S.code, rebuilt from the code, never saved
  var sel = null, sayHtml = '', sayHint = false, lastLine = -1;
  var runningSince = 0, lastSaved = 0, toastTimer = 0;

  // ---- chips and rules list (the same chips for every puzzle of a level) ----
  function chipHtml(id) { var c = A.CHIPS[id]; return esc(c.name) + ' <b>' + esc(c.sym) + '</b>'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  (function rulesList() {
    var from = {};
    A.LV.slice().reverse().forEach(function (lv) { A.LEVELS[lv].chips.forEach(function (c) { from[c] = A.LEVELS[lv].name; }); });
    $('rules-list').innerHTML = Object.keys(A.CHIPS).map(function (id) {
      return '<tr><td>' + chipHtml(id) + '</td><td>' + esc(A.CHIPS[id].why) + ' <i>(' + from[id] + ' up)</i></td></tr>';
    }).join('');
  })();

  // ---- state ----
  function known() {
    var k = A.givenSet(P);
    S.hist.forEach(function (h) { k[h.k === 'line' ? P.rules[h.i].out : h.part] = true; });
    return k;
  }
  function targetNow(k) { for (var i = 0; i < P.targets.length; i++) if (!k[P.targets[i]]) return P.targets[i]; return null; }
  function decOk() { return A.LEVELS[S.level].dec; }
  function stepsTyped() { return S.level === '6' || S.level === 'C'; }
  function save() {
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var p = s && A.fromCode(s.code);
      if (!p || !Array.isArray(s.hist)) return null;
      P = p;
      s.level = p.level;
      s.mode = s.mode === 'steps' ? 'steps' : 'type';
      s.hist = s.hist.filter(function (h) { return h && (h.k === 'line' ? p.rules[h.i] != null : p.parts[h.part] != null); });
      s.typed = typeof s.typed === 'string' ? s.typed.slice(0, 8) : '';
      s.pending = typeof s.pending === 'number' && p.rules[s.pending] ? s.pending : null;
      s.wrong = +s.wrong || 0; s.hints = +s.hints || 0; s.elapsed = +s.elapsed || 0;
      s.hint = s.hint && p.rules[s.hint.i] ? s.hint : null;
      s.solved = !!s.solved; s.gaveUp = !!s.gaveUp;
      s.paused = !s.solved;   // reopening mid-game always starts paused
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.solved && (S.hist.length > 0 || S.wrong > 0 || S.hints > 0 || S.elapsed >= 1000); }
  function newGame(code, daily) {
    var p = A.fromCode(code);
    if (!p) return;
    stopClock();
    if (started() && window.Stats) Stats.record('shapearea', { result: 'loss', level: 'l' + S.level });
    var mode = S ? S.mode : 'type';
    P = p;
    S = { code: p.code, daily: daily || null, level: p.level, mode: mode, hist: [], typed: '', pending: null, wrong: 0, hints: 0, hint: null,
      elapsed: 0, paused: false, solved: false, gaveUp: false };
    sel = null; lastLine = -1;
    levelSel.value = p.level;
    say(intro(), false);
    save(); render(); startClock();
  }
  function newRandom(lv) { newGame(A.randomCode(lv)); }
  function intro() {
    if (S.mode === 'steps') return stepsTyped() ? 'Tap a rule, then type the answer to its sum.' : 'Tap a rule. The game does the sum.';
    return P.targets.length > 1 ? 'Find x first, then y.' : 'Type the answer and press OK.';
  }

  // ---- timer ----
  function syncClock() { if (!S || !runningSince) return; var now = Date.now(); S.elapsed += now - runningSince; runningSince = now; }
  function startClock() {
    if (S && !S.solved && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() { syncClock(); runningSince = 0; }
  function fmt(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () { if (!runningSince) return; renderTime(); if (Date.now() - lastSaved > 5000) save(); }, 250);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { stopClock(); if (S) save(); } else startClock();
  });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { stopClock(); if (S) save(); });

  // ---- drawing ----
  function say(html, hint) { sayHtml = html; sayHint = !!hint; }
  function askHtml() {
    return esc(P.ask).replace(/\b([xy])\b/g, '<span class="x">$1</span>');
  }
  function lineHtml(i, hide, now, n) {
    var r = P.rules[i], t = A.lineText(P, i, hide), cut = t.lastIndexOf(' = ');
    var isT = P.targets.indexOf(r.out) >= 0;
    return '<li class="' + (now ? 'now' : '') + (n === lastLine ? ' in' : '') + '"><span class="n">' + (n + 1) + '</span><span class="t">' + esc(t.slice(0, cut + 3)) +
      '<span class="' + (isT ? 'xv' : 'v') + '">' + esc(t.slice(cut + 3)) + '</span></span><span class="r">' + esc(A.CHIPS[r.chip].name) + '</span></li>';
  }
  function render() {
    var k = known(), hintOn = S.hint && !S.solved, ringPart = hintOn ? P.rules[S.hint.i].out : null;
    var lv = A.LEVELS[S.level];
    $('ask').innerHTML = askHtml();
    $('lv').textContent = lv.name + ' \u00b7 ' + P.steps + (P.steps === 1 ? ' step' : ' steps');
    $('given').textContent = P.note;
    figEl.innerHTML = A.render(P, { known: k, ring: ringPart, sel: sel, tap: S.mode === 'steps' && !S.solved });
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === A.dateKey());
    countsEl.textContent = 'Hints: ' + S.hints + ' \u00b7 Wrong tries: ' + S.wrong;
    // Steps
    var lines = [], n = 0;
    S.hist.forEach(function (h) { if (h.k === 'line') lines.push(lineHtml(h.i, false, false, n++)); });
    if (S.pending != null && !S.solved) lines.push(lineHtml(S.pending, true, true, n));
    linesEl.innerHTML = lines.join('');
    // Chips
    chipsEl.hidden = S.mode !== 'steps' || S.solved;
    var glow = hintOn && S.hint.tier >= 2 ? P.rules[S.hint.i].chip : null;
    chipsEl.innerHTML = lv.chips.map(function (c) {
      var on = S.pending != null && P.rules[S.pending].chip === c;
      return '<button type="button" class="chip' + (c === glow ? ' glow' : '') + '" data-chip="' + c + '" aria-pressed="' + on + '">' + chipHtml(c) + '</button>';
    }).join('');
    // Answer line and pad
    var tgt = targetNow(k), part = S.mode === 'steps' ? (S.pending != null ? P.rules[S.pending].out : null) : tgt;
    padWrap.hidden = S.solved || !part;
    if (part) {
      var lb = P.parts[part].label, isT = P.targets.indexOf(part) >= 0;
      $('ans-x').textContent = isT && lb.length > 1 ? '?' : lb;
      $('ans-unit').textContent = A.unitOf(P, part);
      $('ans-val').textContent = S.typed;
      $('pad').querySelector('[data-k="."]').disabled = !decOk();
    }
    sayEl.innerHTML = sayHtml;
    sayEl.classList.toggle('hint', sayHint);
    doneEl.hidden = !S.solved;
    var dis = S.solved || S.paused;
    hintBtn.disabled = dis; giveBtn.disabled = dis;
    undoBtn.disabled = dis || (!S.hist.length && S.pending == null);
    $('mode-type').setAttribute('aria-pressed', String(S.mode === 'type'));
    $('mode-steps').setAttribute('aria-pressed', String(S.mode === 'steps'));
    renderTime(); renderPause();
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    $('work').inert = p; figEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) { $('pz-code').textContent = S.code; $('pz-time').textContent = fmt(S.elapsed); }
  }
  function pop(part) {
    if (!FX || (reduce && reduce.matches)) return;
    var g = figEl.querySelector('[data-part="' + part + '"]');
    if (g) FX.pop(g, P.targets.indexOf(part) >= 0 ? 0.35 : 0.22);
  }
  function shake() {
    ansEl.classList.remove('shake');
    if (reduce && reduce.matches) return;
    void ansEl.offsetWidth;
    ansEl.classList.add('shake');
  }

  // ---- play ----
  function canPlay() { return S && !S.solved && !S.paused; }
  function key(k) {
    if (!canPlay() || padWrap.hidden) return;
    startClock();
    if (k === 'del') S.typed = S.typed.slice(0, -1);
    else if (k === 'ok') { check(); return; }
    else if (k === '.') { if (decOk() && S.typed.indexOf('.') < 0 && S.typed.length < 7) S.typed += S.typed ? '.' : '0.'; }
    else if (/^\d$/.test(k)) { var dot = S.typed.indexOf('.'); if (S.typed.length < 7 && (dot < 0 || S.typed.length - dot <= 2)) S.typed = S.typed === '0' ? k : S.typed + k; }
    save(); render();
  }
  function check() {
    if (!S.typed) { toast('Type a number first.'); return; }
    var k = known(), part, rule = null;
    if (S.mode === 'steps' && S.pending != null) { rule = S.pending; part = P.rules[rule].out; } else part = targetNow(k);
    if (!part) return;
    if (!A.matches(P.vals[part], S.typed)) {
      S.wrong++;
      say('Not yet. Try again.', false);
      S.typed = '';
      save(); render(); shake();
      return;
    }
    S.typed = '';
    if (rule != null) { S.hist.push({ k: 'line', i: rule }); lastLine = lineCount() - 1; S.pending = null; } else S.hist.push({ k: 'type', part: part });
    if (S.hint && P.rules[S.hint.i].out === part) S.hint = null;
    afterFill(part);
  }
  function lineCount() { return S.hist.filter(function (h) { return h.k === 'line'; }).length; }
  function afterFill(part) {
    var k = known(), lb = P.parts[part].label, unit = A.unitOf(P, part), done = !targetNow(k);
    var shown = (lb.length === 1 ? lb : lb) + ' = ' + A.fmt(P.vals[part]) + ' ' + unit;
    if (done) { win(); pop(part); return; }
    if (P.targets.indexOf(part) >= 0) say('<span class="ok">' + esc(shown) + ' \u2713</span> Now find ' + esc(targetNow(k)) + '.', false);
    else say(esc(shown) + '.', false);
    sel = null;
    save(); render(); pop(part);
  }
  function tapChip(c) {
    if (!canPlay()) return;
    startClock();
    var k = known(), r = A.tryChip(P, k, c, sel);
    if (r.err) {
      var lb = sel ? P.parts[sel].label : '';
      var msg = r.err === 'known' ? lb + ' is already found.' : r.err === 'wait' ? lb + ' needs other parts first.'
        : r.err === 'chip' ? A.CHIPS[c].name + ' does not give ' + lb + '.' : A.NEED[c];
      if (r.err !== 'known') S.wrong++;
      say(esc(msg), false);
      S.pending = null;
      save(); render();
      return;
    }
    if (stepsTyped()) {
      S.pending = r.i; S.typed = '';
      say('Work out the sum and type it.', false);
      save(); render();
      return;
    }
    S.hist.push({ k: 'line', i: r.i }); lastLine = lineCount() - 1;
    if (S.hint && S.hint.i === r.i) S.hint = null;
    afterFill(P.rules[r.i].out);
  }
  function tapPart(part) {
    if (!canPlay() || S.mode !== 'steps' || !P.parts[part] || P.given.indexOf(part) >= 0) return;
    sel = sel === part ? null : part;
    if (sel) say('You picked ' + esc(P.parts[part].label) + '. Now tap a rule.', false);
    render();
  }
  function hint() {
    if (!canPlay()) return;
    startClock();
    var k = known(), i = S.pending != null ? S.pending : A.next(P, k);
    if (i == null) return;
    var tier = S.hint && S.hint.i === i ? S.hint.tier + 1 : 1;
    S.hints++;
    var r = P.rules[i], lb = P.parts[r.out].label, chip = A.CHIPS[r.chip];
    var onFig = !!figEl.querySelector('[data-part="' + r.out + '"]');
    if (tier >= 3) {
      S.hint = null; S.pending = null; S.typed = '';
      S.hist.push({ k: 'line', i: i }); lastLine = lineCount() - 1;
      var kk = known();
      if (!targetNow(kk)) { win(); return; }
      say('<b>Hint 3 of 3.</b> ' + esc(A.lineText(P, i)) + '.', true);
      save(); render(); pop(r.out);
      return;
    }
    S.hint = { i: i, tier: tier };
    var where = onFig ? ' (ringed on the figure)' : '';
    say(tier === 1 ? '<b>Hint 1 of 3.</b> Find <b>' + esc(lb) + '</b> next' + esc(where) + '.'
      : '<b>Hint 2 of 3.</b> Find <b>' + esc(lb) + '</b> next. ' + esc(chip.why) + ' Try <b>' + esc(chip.name) + '</b>.', true);
    save(); render();
  }
  function undo() {
    if (!canPlay()) return;
    if (S.pending != null) { S.pending = null; S.typed = ''; }
    else if (S.hist.length) S.hist.pop();
    else return;
    S.hint = null; sel = null; lastLine = -1;
    say('Took back the last step.', false);
    save(); render();
  }
  function setMode(m) {
    if (!S || S.mode === m) return;
    S.mode = m; S.pending = null; S.typed = ''; sel = null;
    say(intro(), false);
    save(); render();
  }

  function win() {
    stopClock();
    S.solved = true; S.pending = null; S.hint = null;
    var prev = bestTime();
    if (window.Stats) Stats.record('shapearea', { result: 'win', timeMs: S.elapsed, level: 'l' + S.level,
      daily: !!S.daily && S.daily === A.dateKey(), extra: { hints: S.hints, wrong: S.wrong, clean: S.hints ? 0 : 1 } });
    var t = P.targets.map(function (p) { return (P.parts[p].label.length === 1 ? p + ' = ' : '') + A.fmt(P.vals[p]) + ' ' + A.unitOf(P, p); }).join(', ');
    say('<span class="ok">' + esc(t) + ' \u2713</span> Solved!', false);
    save(); render(); showResult(prev && S.elapsed < prev);
    if (FX && !(reduce && reduce.matches)) { FX.confetti(); FX.vibrate(30); }
  }
  function giveUp() {
    if (!canPlay()) return;
    if (!window.confirm('Show the answer? This puzzle counts as not solved.')) return;
    stopClock();
    var pl = A.plan(P, known());
    S.pending = null; S.typed = ''; S.hint = null;
    (pl ? pl.list : []).forEach(function (i) { S.hist.push({ k: 'line', i: i }); });
    S.solved = true; S.gaveUp = true;
    if (window.Stats) Stats.record('shapearea', { result: 'loss', level: 'l' + S.level, extra: { gaveup: 1 } });
    say('The working is above. Try a new puzzle.', false);
    save(); render(); showResult(false);
  }
  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('shapearea').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function showResult(newBest) {
    var st = $('done-stamp');
    st.textContent = S.gaveUp ? 'Answer shown' : 'Solved';
    st.className = 'stamp' + (S.gaveUp ? ' gave' : '') + ' in';
    $('r-time').textContent = fmt(S.elapsed);
    $('r-hints').textContent = String(S.hints);
    $('r-wrong').textContent = String(S.wrong);
    var b = bestTime();
    $('r-best').textContent = b ? fmt(b) + ' ' + A.LEVELS[S.level].name + (newBest ? ' (new best!)' : '') : '\u2013';
    var sm = window.Stats ? Stats.summary('shapearea') : null;
    $('r-streak').textContent = sm ? sm.streak + (sm.streak === 1 ? ' day' : ' days') : '\u2013';
    $('r-share').hidden = S.gaveUp;
  }

  // ---- pause ----
  function pause() {
    if (!canPlay()) return;
    stopClock(); S.paused = true; save(); render();
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false; save(); render(); startClock();
    liveEl.textContent = 'Resumed.';
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = A.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { if (daily && !S.solved) { S.daily = daily; save(); render(); } return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(lv) {
    if (!started() || window.confirm('Start a new ' + A.LEVELS[lv].name + ' puzzle? Your current game will be lost.')) { newRandom(lv); return true; }
    return false;
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) { navigator.share({ title: 'Shape Area ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ }); return; }
    var all = text + ' ' + url, shown = function () { toast('Code ' + S.code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }
  function openCodeDialog() {
    codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show'); codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); }

  // ---- events ----
  $('pad').addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b && !b.disabled) key(b.dataset.k); });
  chipsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-chip]'); if (b) tapChip(b.dataset.chip); });
  figEl.addEventListener('click', function (e) { var g = e.target.closest('[data-part]'); if (g && g.classList.contains('tap')) tapPart(g.dataset.part); });
  figEl.addEventListener('keydown', function (e) {
    var g = e.target.closest && e.target.closest('[data-part]');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); tapPart(g.dataset.part); }
  });
  $('mode-type').addEventListener('click', function () { setMode('type'); });
  $('mode-steps').addEventListener('click', function () { setMode('steps'); });
  hintBtn.addEventListener('click', hint);
  undoBtn.addEventListener('click', undo);
  giveBtn.addEventListener('click', giveUp);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = S.level; });
  $('r-next').addEventListener('click', function () { newRandom(levelSel.value); });
  $('r-share').addEventListener('click', function () { share('I solved Shape Area ' + S.code + ' in ' + fmt(S.elapsed) + '. Can you?'); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(A.dailyCode(levelSel.value, now), A.dateKey(now)); });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = A.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use 4, 5, 6 or C and a number, like 4-06133.';
      codeInput.setAttribute('aria-invalid', 'true'); codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });
  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (codeOv.classList.contains('show')) { if (e.key === 'Escape') closeCodeDialog(); return; }
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) { if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); } return; }
    if (/^[0-9.]$/.test(k)) key(k);
    else if (k === 'Backspace') key('del');
    else if (k === 'Enter') { if (tag === 'BUTTON') return; key('ok'); }
    else if (k === 'h' || k === 'H') hint();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 's' || k === 'S') setMode(S.mode === 'steps' ? 'type' : 'steps');
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'Escape') { sel = null; render(); }
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=4-06133 opens that puzzle (works offline: the service worker ignores the query).
  S = load();
  var linked = A.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    levelSel.value = S.level;
    say(S.solved ? (S.gaveUp ? 'The working is above. Try a new puzzle.' : 'Solved!') : intro(), false);
    if (S.paused) save();
    render();
    if (S.solved) showResult(false);
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom('4');
  } else if (!S) {
    newRandom('4');
  }
  window.__shapearea = { get: function () { return S; }, puzzle: function () { return P; } };
})();
