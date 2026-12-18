// Bar Models UI: the story, Type answer / Steps, the bar board (bars, units,
// bits, braces), Check and the working lines, the answer pad, 3 hints, Show
// answer, codes (enter, share, ?p= links), daily, timer, pause, save, stats.
(function () {
  'use strict';
  var B = window.BarModels, FX = window.FX || null;
  var SAVE_KEY = 'og.bars.v1', STATS_ID = 'barmodels', NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var mainEl = document.querySelector('.bm'), levelSel = $('level'), storyEl = $('story'), figEl = $('fig'), boardEl = $('board');
  var panelEl = $('panel'), chipsEl = $('chips'), linesEl = $('lines'), sayEl = $('say'), ansEl = $('ans'), padEl = $('pad');
  var timerEl = $('timer'), statusEl = $('status'), countsEl = $('counts'), overlay = $('overlay'), codeOv = $('code-ov');
  var codeInput = $('code-input'), codeErr = $('code-err'), pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var playWrap = document.querySelector('.play-wrap');
  var TOOLS = { bar: $('t-bar'), units: $('t-units'), bit: $('t-bit'), brace: $('t-brace'), check: $('t-check') };
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var MAX_BARS = 4, MAX_BITS = 2, MAX_BRACES = 6;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  var S = null, P = null;
  var runningSince = 0, lastSaved = 0, toastTimer = 0, revealTimer = 0, shown = 0;

  // ---- state ----
  function blankState(P, daily) {
    return { code: P.code, daily: daily || null, level: P.level, mode: 'steps', M: { bars: [], braces: [] }, history: [], typed: '',
      sel: null, braceMode: false, braceStart: null, checked: false, scale: 1, u: 0, lineVals: [], solved: false, shown: false, badge: false,
      tries: 0, hints: 0, hintKey: '', hintStage: 0, vis: null, bad: null, say: '', sayKind: '', elapsed: 0, paused: false };
  }
  function save() {
    if (!S) return;
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function validModel(M, P) {
    if (!M || !Array.isArray(M.bars) || !Array.isArray(M.braces) || M.bars.length > MAX_BARS || M.braces.length > MAX_BRACES) return false;
    var okLab = function (v) { return v === null || v === '?' || (typeof v === 'number' && v >= 0 && v < 1e6); };
    return M.bars.every(function (b) {
      return b && (b.q === null || (b.q >= 0 && b.q < P.chips.length)) && b.n >= 1 && b.n <= B.MAX_UNITS[P.level] && Array.isArray(b.bits) && b.bits.length <= MAX_BITS && b.bits.every(okLab);
    }) && M.braces.every(function (b) { return b && (b.k === 'p' || b.k === 't') && okLab(b.lab); });
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY));
      var p = s && B.fromCode(s.code);
      if (!p || !validModel(s.M, p)) return null;
      var base = blankState(p, s.daily);
      for (var k in base) if (s[k] === undefined) s[k] = base[k];
      s.mode = s.mode === 'type' ? 'type' : 'steps';
      s.history = Array.isArray(s.history) ? s.history.slice(-60) : [];
      B.tidy(s.M);
      s.elapsed = +s.elapsed || 0; s.hints = Math.min(3, +s.hints || 0); s.tries = +s.tries || 0;
      s.braceMode = false; s.braceStart = null; s.typed = '';
      s.paused = !s.solved && started(s);   // reopening mid-game starts paused
      return { s: s, p: p };
    } catch (e) { return null; }
  }
  function started(s) { s = s || S; return !!s && !s.solved && (s.history.length > 0 || s.hints > 0 || s.tries > 0 || s.elapsed >= 1000); }
  function lvlId(l) { return l === 'C' ? 'c' : 'p' + l; }

  function newGame(code, daily) {
    var p = B.fromCode(code);
    if (!p) return;
    stopClock();
    if (started() && window.Stats) Stats.record('barmodels', { result: 'loss', level: lvlId(S.level) });
    hideOverlay();
    var mode = S ? S.mode : 'steps';
    P = p; S = blankState(p, daily); S.mode = mode;
    shown = 0;
    save(); render(); startClock();
  }
  function newRandom(level) { newGame(B.randomCode(level)); }

  // ---- timer ----
  function syncClock() { if (!S || !runningSince) return; var now = Date.now(); S.elapsed += now - runningSince; runningSince = now; }
  function startClock() { if (S && !S.solved && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now(); renderTime(); }
  function stopClock() { syncClock(); runningSince = 0; }
  function fmt(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () { if (!runningSince) return; renderTime(); if (Date.now() - lastSaved > 5000) save(); }, 250);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (S && !S.solved && !S.paused) pause(true); else { stopClock(); save(); } }
    else startClock();
  });
  window.addEventListener('pagehide', function () { save(); });
  document.addEventListener('og:exit', function () { if (S && !S.solved && !S.paused) pause(true); else { stopClock(); save(); } });

  // ---- model edits ----
  function edit(fn) {
    if (!S || S.solved || S.paused || S.checked) return false;
    var before = JSON.stringify(S.M);
    fn(S.M);
    B.tidy(S.M);
    if (JSON.stringify(S.M) === before) return false;
    S.history.push(before);
    if (S.history.length > 60) S.history.shift();
    S.vis = null; S.bad = null;
    startClock();
    return true;
  }
  function undo() {
    if (!S || S.solved || S.paused || S.checked || !S.history.length) return;
    S.M = JSON.parse(S.history.pop());
    S.sel = null; S.braceMode = false; S.braceStart = null; S.typed = ''; S.vis = null; S.bad = null; S.say = '';
    save(); render();
  }
  function selBar() {
    var s = S.sel;
    if (!s) return S.M.bars.length ? S.M.bars.length - 1 : -1;
    if (s.k === 'bar' || s.k === 'bit') return s.i;
    var br = S.M.braces[s.i];
    return br && br.k === 'p' ? br.bar : S.M.bars.length - 1;
  }
  function say(text, kind) { S.say = text || ''; S.sayKind = kind || ''; }
  function addBar() {
    if (S.M.bars.length >= MAX_BARS) { say(MAX_BARS + ' bars at most.'); render(); return; }
    var used = S.M.bars.map(function (b) { return b.q; }), q = null;
    for (var i = 0; i < P.chips.length; i++) if (used.indexOf(i) < 0) { q = i; break; }
    edit(function (M) { M.bars.push({ q: q, n: 1, bits: [] }); });
    S.sel = { k: 'bar', i: S.M.bars.length - 1 }; S.braceMode = false; S.braceStart = null;
    say('Pick who this bar is, then set its units.');
    save(); render();
  }
  function unitsTool() {
    var i = selBar();
    if (i < 0) { say('Add a bar first with + Bar.'); render(); return; }
    S.sel = { k: 'bar', i: i }; S.braceMode = false;
    say('Set the units with \u2212 and +. All units are the same size.');
    render();
  }
  function addBit() {
    var i = selBar();
    if (i < 0) { say('Add a bar first with + Bar.'); render(); return; }
    if (S.M.bars[i].bits.length >= MAX_BITS) { say('A bar has ' + MAX_BITS + ' bits at most.'); render(); return; }
    edit(function (M) { M.bars[i].bits.push(null); });
    S.sel = { k: 'bit', i: i, j: S.M.bars[i].bits.length - 1 }; S.braceMode = false; S.typed = '';
    say('A bit is a piece that is not a unit. Type its number, then OK.');
    save(); render();
  }
  function braceTool() {
    if (!S.M.bars.length) { say('Add a bar first with + Bar.'); render(); return; }
    if (S.M.braces.length >= MAX_BRACES && !S.braceMode) { say(MAX_BRACES + ' braces at most. Remove one first (select it, then \u232b).'); render(); return; }
    S.braceMode = !S.braceMode; S.braceStart = null; S.sel = null;
    say(S.braceMode ? 'Brace: tap the first part, then the last part. Tap a part on another bar for a total. Tap a name for its whole bar.' : '');
    render();
  }
  function makeBrace(br) {
    edit(function (M) { M.braces.push(br); });
    S.braceMode = false; S.braceStart = null; S.typed = '';
    S.sel = { k: 'brace', i: S.M.braces.length - 1 };
    say('Type the brace\u2019s number from the story, or ? for what the story asks. Then OK.');
    save(); render();
  }
  function tapPart(i, part) {
    if (S.braceMode) {
      if (!S.braceStart) { S.braceStart = { bar: i, part: part }; say('Now tap the last part, or a part on another bar for a total.'); render(); return; }
      var st = S.braceStart;
      if (st.bar === i) makeBrace({ k: 'p', bar: i, a: Math.min(st.part, part), b: Math.max(st.part, part), lab: null });
      else makeBrace({ k: 't', i0: Math.min(st.bar, i), i1: Math.max(st.bar, i), lab: null });
      return;
    }
    var b = S.M.bars[i];
    S.typed = '';
    if (part >= b.n) { S.sel = { k: 'bit', i: i, j: part - b.n }; say('Type the bit\u2019s number, then OK. \u232b removes it.'); }
    else { S.sel = { k: 'bar', i: i }; say(''); }
    render();
  }
  function tapName(i) {
    if (S.braceMode) {
      var b = S.M.bars[i];
      if (S.braceStart && S.braceStart.bar !== i) makeBrace({ k: 't', i0: Math.min(S.braceStart.bar, i), i1: Math.max(S.braceStart.bar, i), lab: null });
      else makeBrace({ k: 'p', bar: i, a: 0, b: b.n + b.bits.length - 1, lab: null });
      return;
    }
    S.sel = { k: 'bar', i: i }; S.typed = ''; say('');
    render();
  }
  function setLabel(v) {
    var s = S.sel;
    if (!s) return;
    edit(function (M) {
      if (s.k === 'bit') M.bars[s.i].bits[s.j] = v;
      else if (s.k === 'brace') M.braces[s.i].lab = v;
    });
    S.sel = null; S.typed = ''; say('');
    save(); render();
  }
  function removeSel() {
    var s = S.sel;
    if (!s) return;
    if (s.k === 'bit') {
      edit(function (M) {
        var b = M.bars[s.i], part = b.n + s.j;
        b.bits.splice(s.j, 1);
        M.braces.forEach(function (br) { if (br.k === 'p' && br.bar === s.i) { if (br.a > part) br.a--; if (br.b >= part) br.b--; } });
      });
    } else if (s.k === 'brace') edit(function (M) { M.braces.splice(s.i, 1); });
    else if (s.k === 'bar') {
      edit(function (M) {
        M.bars.splice(s.i, 1);
        M.braces = M.braces.filter(function (br) { return br.k === 't' ? true : br.bar !== s.i; });
        M.braces.forEach(function (br) {
          if (br.k === 'p') { if (br.bar > s.i) br.bar--; }
          else { if (br.i0 > s.i) br.i0--; if (br.i1 >= s.i) br.i1--; }
        });
      });
    }
    S.sel = null; S.typed = ''; say('');
    save(); render();
  }
  function setUnits(d) {
    var s = S.sel;
    if (!s || s.k !== 'bar') return;
    var b = S.M.bars[s.i], n = b.n + d;
    if (n < 1 || n > B.MAX_UNITS[P.level]) { say('A bar has 1 to ' + B.MAX_UNITS[P.level] + ' units here.'); render(); return; }
    edit(function (M) {
      var bb = M.bars[s.i], old = bb.n, last = old + bb.bits.length - 1;
      bb.n = n;
      // Braces on this bar: bits keep their braces, a whole-bar brace stays whole.
      M.braces.forEach(function (br) {
        if (br.k !== 'p' || br.bar !== s.i) return;
        var wasWhole = br.a === 0 && br.b === last;
        if (br.a >= old) br.a += d;
        if (br.b >= old || wasWhole) br.b += d;
      });
    });
    save(); render();
  }
  function setWho(q) {
    var s = S.sel;
    if (!s || s.k !== 'bar') return;
    edit(function (M) { M.bars[s.i].q = q; });
    save(); render();
  }

  // ---- check and the working lines ----
  function lines() { return P.lines(S.scale || 1); }
  function autoLines() { return P.level === '4' || P.level === '5'; }
  function doCheck() {
    if (!S || S.solved || S.paused || S.checked) return;
    if (!S.M.bars.length) { say('Add a bar for each person with + Bar.'); render(); return; }
    var r = B.check(P, S.M);
    S.braceMode = false; S.braceStart = null; S.sel = null; S.vis = null;
    if (!r.ok) {
      S.tries++; S.bad = r.at; say(r.msg, 'bad');
      save(); render(); shakeAns();
      return;
    }
    S.checked = true; S.scale = r.scale; S.u = r.u; S.bad = null; S.typed = '';
    var L = lines();
    S.lineVals = [];
    if (autoLines()) {
      S.lineVals = L.map(function (l) { return l.v; });
      say('Right! The units solve themselves.');
      shown = 0;
      save(); render();
      revealLines(true);
    } else {
      fillGiven();
      say('Right! Now work it out: type each line, then OK.');
      save(); render();
      if (S.lineVals.length >= L.length) win(true);
    }
  }
  // Lines that just read a number off the model fill in at once.
  function fillGiven() { var L = lines(); while (S.lineVals.length < L.length && L[S.lineVals.length].given) S.lineVals.push(L[S.lineVals.length].v); }
  function revealLines(winAtEnd) {
    var L = lines();
    clearTimeout(revealTimer);
    if (reduced()) { shown = L.length; render(); if (winAtEnd) win(true); return; }
    var step = function () {
      shown++;
      render();
      var li = linesEl.children[shown - 1];
      if (FX && li) FX.pop(li, 0.06);
      if (shown < L.length) revealTimer = setTimeout(step, 520);
      else if (winAtEnd) revealTimer = setTimeout(function () { win(true); }, 420);
    };
    revealTimer = setTimeout(step, 200);
  }
  function lineAt() { return S.lineVals.length; }

  // ---- answer pad ----
  function padKey(k) {
    if (!S || S.solved || S.paused) return;
    if (/^[0-9]$/.test(k)) {
      if (S.typed.length >= 5 || (S.typed === '' && k === '0')) return;
      S.typed += k; startClock(); renderAns(); return;
    }
    if (k === 'del') {
      if (S.typed) { S.typed = S.typed.slice(0, -1); renderAns(); return; }
      if (S.mode === 'steps' && !S.checked && S.sel && (S.sel.k === 'bit' || S.sel.k === 'brace')) removeSel();
      return;
    }
    if (k === '?') {
      if (S.mode === 'steps' && !S.checked && S.sel && (S.sel.k === 'bit' || S.sel.k === 'brace')) setLabel('?');
      return;
    }
    if (k === 'ok') ok();
  }
  function ok() {
    var v = +S.typed;
    if (S.mode === 'steps' && !S.checked && S.sel && (S.sel.k === 'bit' || S.sel.k === 'brace')) {
      if (!S.typed) { say('Type a number from the story, or ?.'); render(); return; }
      setLabel(v); return;
    }
    if (!S.typed) { shakeAns(); return; }
    if (S.mode === 'steps' && S.checked && !autoLines()) {
      var L = lines(), at = lineAt();
      if (at >= L.length) return;
      if (v === L[at].v) {
        S.lineVals.push(v); S.typed = ''; fillGiven();
        if (S.vis && S.vis.line != null) S.vis = null;
        say(S.lineVals.length < L.length ? 'Yes. Next line.' : '');
        save(); render();
        var li = linesEl.children[at];
        if (FX && li) FX.pop(li, 0.06);
        if (S.lineVals.length >= L.length) win(true);
      } else wrong();
      return;
    }
    if (v === P.answer) { S.typed = ''; win(false); }
    else wrong();
  }
  function wrong() {
    S.tries++; S.typed = '';
    say('Not yet. Try again.', 'bad');
    save(); render(); shakeAns();
  }
  function shakeAns() {
    ansEl.classList.remove('shake');
    void ansEl.offsetWidth;
    ansEl.classList.add('shake');
  }

  // ---- hints ----
  function useHint(key, vis, apply) {
    if (S.hintKey !== key) { S.hintKey = key; S.hintStage = 0; }
    S.hintStage = Math.min(3, S.hintStage + 1);
    S.hints++;
    if (S.hintStage === 3 && apply) apply();
    S.vis = vis(S.hintStage);
  }
  function hint() {
    if (!S || S.solved || S.paused) return;
    if (S.hints >= 3) { toast('No hints left. Show answer gives the model.'); return; }
    var L = P.lines(S.checked ? S.scale : 1);
    if (S.mode === 'type') {
      var n = S.hints + 1;
      S.hints++;
      var txt = L.slice(0, Math.min(n, L.length - 1)).map(function (l) { return l.t + l.v; }).join(' \u2192 ');
      S.vis = { text: '<b>Hint ' + n + ' of 3.</b> ' + esc(txt || L[0].t) + (n >= L.length - 1 ? ' \u2192 ' + esc(L[L.length - 1].t) + '?' : ' \u2026') };
      save(); render(); return;
    }
    if (S.checked) {
      var at = lineAt();
      if (at >= L.length) return;
      useHint('line' + at, function (st) {
        if (st === 1) return { line: at, text: '<b>Hint ' + S.hints + ' of 3.</b> Work out this line: ' + esc(L[at].t) + '?' };
        if (st === 2) return { line: at, text: '<b>Hint ' + S.hints + ' of 3.</b> ' + esc(L[at].t) + '? Use the line above: ' + (at ? esc(L[at - 1].t + L[at - 1].v) : 'the model') + '.' };
        return { line: at, text: '<b>Hint ' + S.hints + ' of 3.</b> Filled in: ' + esc(L[at].t + L[at].v) + '.' };
      }, function () { S.lineVals.push(L[at].v); fillGiven(); });
      save(); render();
      if (S.lineVals.length >= L.length) win(true);
      return;
    }
    var st = B.nextStep(P, S.M);
    if (!st) {
      var r = B.check(P, S.M);
      if (r.ok) { say('Your model is ready: tap Check.'); S.vis = { glow: 'check' }; render(); return; }
      useHint('fix' + r.why + JSON.stringify(r.at), function (stage) {
        if (stage === 1) return { bad: r.at, text: '<b>Hint ' + S.hints + ' of 3.</b> Look at the ring.' };
        if (stage === 2) return { bad: r.at, glow: r.at && r.at.k === 'brace' ? 'brace' : r.at && r.at.k === 'bit' ? 'bit' : 'units', text: '<b>Hint ' + S.hints + ' of 3.</b> ' + esc(r.msg) };
        return { text: '<b>Hint ' + S.hints + ' of 3.</b> Removed the wrong part. ' + esc(r.msg) };
      }, function () { if (r.at) { S.sel = r.at.k === 'bar' ? { k: 'bar', i: r.at.i } : r.at; removeSel(); } });
      save(); render(); return;
    }
    useHint(st.tool + JSON.stringify(st.ring), function (stage) {
      if (stage === 1) return { ring: st.ring, text: '<b>Hint ' + S.hints + ' of 3.</b> The ring shows the next part to build.' };
      if (stage === 2) return { ring: st.ring, glow: st.tool, text: '<b>Hint ' + S.hints + ' of 3.</b> ' + esc(st.text) };
      return { glow: st.tool, text: '<b>Hint ' + S.hints + ' of 3.</b> Done for you: ' + esc(st.text) };
    }, function () {
      var before = JSON.stringify(S.M), m = st.apply(S.M);
      S.history.push(before); S.M = B.tidy(m); S.sel = null; S.braceMode = false; S.braceStart = null;
    });
    save(); render();
  }
  function giveUp() {
    if (!S || S.solved || S.paused) return;
    if (!window.confirm('Show the answer? This puzzle will not count as solved.')) return;
    stopClock();
    S.M = JSON.parse(JSON.stringify(P.model)); S.checked = true; S.scale = 1; S.u = P.U;
    S.lineVals = P.lines(1).map(function (l) { return l.v; }); shown = S.lineVals.length;
    S.solved = true; S.shown = true; S.sel = null; S.braceMode = false; S.vis = null; S.bad = null; S.typed = '';
    say('The answer is ' + B.answerText(P, P.answer) + '.');
    if (window.Stats) Stats.record('barmodels', { result: 'loss', level: lvlId(S.level), extra: { gaveup: 1 } });
    save(); render(); showResult('');
  }

  // ---- win ----
  function summary() { return window.Stats ? Stats.summary(STATS_ID) : null; }
  function bestTime() { var s = summary(), b = s && s.best[lvlId(S.level)]; return b && b.timeMs || 0; }
  function win(badge) {
    if (S.solved) return;
    stopClock();
    S.solved = true; S.badge = !!badge; S.sel = null; S.vis = null; S.braceMode = false; S.typed = '';
    if (S.checked) { S.lineVals = lines().map(function (l) { return l.v; }); shown = S.lineVals.length; }
    var prev = bestTime();
    if (window.Stats) Stats.record('barmodels', { result: 'win', timeMs: S.elapsed, level: lvlId(S.level), daily: !!S.daily && S.daily === B.dateKey(),
      extra: { hints: S.hints, tries: S.tries, model: S.badge ? 1 : 0, nohint: S.hints ? 0 : 1 } });
    say('');
    save(); render();
    showResult(prev && S.elapsed < prev ? ' (new best!)' : '');
    if (FX) { FX.confetti(); FX.vibrate(30); }
  }
  function showResult(note) {
    $('ov-title').textContent = S.shown ? 'The answer' : 'You got it';
    $('ov-stamp').textContent = S.shown ? 'Answer shown' : 'Solved';
    $('ov-stamp').classList.toggle('shown', !!S.shown);
    $('ov-badge').hidden = !S.badge || S.shown;
    $('ov-text').textContent = P.ask.replace(/\*/g, '') + ' ' + B.answerText(P, P.answer) + '.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-hints').textContent = String(S.hints);
    $('ov-tries').textContent = String(S.tries);
    $('ov-code').textContent = S.code;
    var b = bestTime(), sm = summary();
    $('ov-best-l').textContent = 'Best ' + P.levelName;
    $('ov-best').textContent = b ? fmt(b) + (note || '') : '\u2013';
    $('ov-streak').textContent = sm && sm.streak ? sm.streak + (sm.streak === 1 ? ' day' : ' days') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause(quiet) {
    if (!S || S.solved || S.paused) return;
    stopClock(); S.paused = true; save(); render();
    if (quiet === true) return;
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false; save(); render(); startClock();
    liveEl.textContent = 'Resumed.';
  }

  // ---- drawing ----
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function storyHtml() {
    return '<span class="kind">' + P.levelName + ' \u00b7 ' + esc(P.kind) + '</span>' + esc(P.story).replace(/\*([^*]+)\*/g, '<b>$1</b>') +
      '<span class="ask">' + esc(P.ask).replace(/\*([^*]+)\*/g, '<b>$1</b>') + '</span><span class="scale">Not drawn to scale.</span>';
  }
  function hBrace(x0, x1, y, dir) {
    var h = Math.min(6, (x1 - x0) / 4), m = (x0 + x1) / 2, s = dir;
    return 'M' + x0 + ' ' + y + ' q0 ' + (s * h) + ' ' + h + ' ' + (s * h) + ' L' + (m - h) + ' ' + (y + s * h) + ' q' + h + ' 0 ' + h + ' ' + (s * h) +
      ' q0 ' + (-s * h) + ' ' + h + ' ' + (-s * h) + ' L' + (x1 - h) + ' ' + (y + s * h) + ' q' + h + ' 0 ' + h + ' ' + (-s * h);
  }
  function vBrace(x, y0, y1) {
    var h = Math.min(6, (y1 - y0) / 4), m = (y0 + y1) / 2;
    return 'M' + x + ' ' + y0 + ' q' + h + ' 0 ' + h + ' ' + h + ' L' + (x + h) + ' ' + (m - h) + ' q0 ' + h + ' ' + h + ' ' + h +
      ' q' + (-h) + ' 0 ' + (-h) + ' ' + h + ' L' + (x + h) + ' ' + (y1 - h) + ' q0 ' + h + ' ' + (-h) + ' ' + h;
  }
  function el(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function rect(x, y, w, h, cls, extra) {
    var a = { x: x.toFixed(1), y: y.toFixed(1), width: Math.max(1, w).toFixed(1), height: h.toFixed(1), 'class': cls };
    for (var k in extra || {}) a[k] = extra[k];
    return el('rect', a);
  }
  function fmtLab(v) { return v === '?' ? '?' : v == null ? '' : String(v); }
  function wholeOf(br, M) { var b = br.k === 'p' && M.bars[br.bar]; return !!b && br.a === 0 && br.b === b.n + b.bits.length - 1; }
  function draw() {
    var M = S.M, W = Math.max(200, figEl.clientWidth || 300);
    figEl.textContent = '';
    var vis = S.vis || {};
    if (!M.bars.length && !(vis.ring && vis.ring.k === 'newbar')) {
      var p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'Tap + Bar to draw the first bar.';
      figEl.appendChild(p);
      return;
    }
    var L = B.layout(P, M, W), uw = L.unitPx, x0 = L.nameW + 2, BH = 30, LAB = 22, fs = 13;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' 10', width: W, height: 10, role: 'img', 'aria-label': modelAria() });
    var y = 4, rows = [], solvedFill = S.checked && (autoLines() ? shown >= lines().length : S.solved);
    var unitTxt = S.checked ? String(+(S.u).toFixed(2)) : null;
    var tBr = M.braces.map(function (br, k) { return { br: br, k: k }; }).filter(function (o) { return o.br.k === 't'; });
    // Lanes for partial braces under each bar.
    M.bars.forEach(function (b, i) {
      var parts = b.n + b.bits.length, xs = [], x = x0;
      for (var j = 0; j < parts; j++) { var w = j < b.n ? uw : B.bitW(P, b.bits[j - b.n]) * uw; xs.push([x, w]); x += w; }
      var above = [], below = [];
      M.braces.forEach(function (br, k) { if (br.k === 'p' && br.bar === i) (wholeOf(br, M) ? above : below).push(k); });
      var lanes = [];
      below.forEach(function (k) {
        var br = M.braces[k], ln = 0;
        while (lanes[ln] && lanes[ln].some(function (o) { return !(o.b < br.a || o.a > br.b); })) ln++;
        (lanes[ln] = lanes[ln] || []).push({ a: br.a, b: br.b, k: k });
      });
      if (L.namesAbove) y += 15;
      if (above.length) y += LAB;
      rows.push({ top: y, xs: xs, above: above, lanes: lanes, end: x });
      y += BH + lanes.length * (LAB + 2) + 10;
    });
    var ghostTop = y;
    if (vis.ring && vis.ring.k === 'newbar') y += BH + 10;
    var H = y;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('height', H);
    var fills = ['f0', 'f1', 'f2', 'f3'];
    M.bars.forEach(function (b, i) {
      var R = rows[i], g = el('g', {});
      var nm = b.q == null ? 'Who?' : P.chips[b.q].name;
      var nmAttrs = L.namesAbove ? { x: x0, y: R.top - (R.above.length ? LAB : 0) - 5, 'text-anchor': 'start', 'font-size': fs } :
        { x: L.nameW - 4, y: R.top + BH / 2 + 5, 'text-anchor': 'end', 'font-size': nm.length > 6 ? 11 : fs + 1 };
      nmAttrs['class'] = 'nm' + (b.q == null ? ' none' : '');
      g.appendChild(el('text', nmAttrs, nm));
      var hitN = L.namesAbove ? rect(x0, R.top - (R.above.length ? LAB : 0) - 17, 90, 16, 'hit', { 'data-name': i }) : rect(0, R.top, L.nameW, BH, 'hit', { 'data-name': i });
      hitN.setAttribute('role', 'button'); hitN.setAttribute('aria-label', nm + ' bar');
      g.appendChild(hitN);
      var fill = b.q == null ? 'fx' : fills[b.q % 4];
      R.xs.forEach(function (xw, j) {
        var isBit = j >= b.n;
        var r = rect(xw[0], R.top, xw[1], BH, (isBit ? 'bit fx' : 'unit ' + fill), { 'data-bar': i, 'data-part': j });
        g.appendChild(r);
        var lab = isBit ? fmtLab(b.bits[j - b.n]) : (solvedFill ? unitTxt : '');
        if (isBit && b.bits[j - b.n] === '?' && S.solved) lab = String(P.answer);
        if (isBit && solvedFill && b.bits[j - b.n] == null) lab = String(P.chips[b.q].v - b.n * S.u - b.bits.reduce(function (s, v) { return s + (typeof v === 'number' ? v : 0); }, 0));
        if (lab) {
          var isQ = isBit && b.bits[j - b.n] === '?';
          var t = el('text', { x: (xw[0] + xw[1] / 2).toFixed(1), y: R.top + BH / 2 + 5, 'text-anchor': 'middle', 'font-size': (isQ ? fs + 4 : (xw[1] < 26 ? 10 : fs)), 'class': 'lab' + (isQ ? (S.solved ? ' ans' : ' q') : '') + (solvedFill && !isBit ? ' pop' : ''), 'pointer-events': 'none' }, lab);
          if (solvedFill && !isBit && !reduced()) t.style.animationDelay = (j * 60) + 'ms';
          g.appendChild(t);
        }
      });
      R.above.forEach(function (k) { g.appendChild(braceH(M.braces[k], k, R, -1, 0)); });
      R.lanes.forEach(function (lane, ln) { lane.forEach(function (o) { g.appendChild(braceH(M.braces[o.k], o.k, R, 1, ln)); }); });
      svg.appendChild(g);
    });
    // Total braces on the right, one lane each (2 at most side by side).
    tBr.forEach(function (o, n) {
      var br = o.br, k = o.k, ra = rows[br.i0], rb = rows[br.i1];
      if (!ra || !rb) return;
      var xr = W - L.rightW + 4 + (n % 2) * 40, ya = ra.top, yb = rb.top + BH, isQ = br.lab === '?';
      var g = el('g', {});
      g.appendChild(el('path', { d: vBrace(xr, ya, yb), 'class': 'brace' + (isQ ? ' q' : '') }));
      var lab = isQ && S.solved ? String(P.answer) : fmtLab(br.lab);
      if (lab) g.appendChild(el('text', { x: xr + 25, y: (ya + yb) / 2 + 5, 'text-anchor': 'middle', 'font-size': isQ && !S.solved ? fs + 4 : fs, 'class': 'lab' + (isQ ? (S.solved ? ' ans' : ' q') : '') }, lab));
      g.appendChild(rect(xr - 4, ya, 40, yb - ya, 'hit', { 'data-brace': k }));
      if (isSel('brace', k)) g.appendChild(rect(xr - 5, ya - 3, 40, yb - ya + 6, 'sel', { rx: 4 }));
      if (isBad('brace', k)) g.appendChild(rect(xr - 7, ya - 5, 44, yb - ya + 10, 'bad', { rx: 6 }));
      svg.appendChild(g);
    });
    // Selection, brace start, red rings.
    M.bars.forEach(function (b, i) {
      var R = rows[i], x1 = R.end;
      if (isSel('bar', i)) svg.appendChild(rect(x0 - 3, R.top - 3, x1 - x0 + 6, BH + 6, 'sel', { rx: 4 }));
      if (isBad('bar', i)) svg.appendChild(rect(x0 - 5, R.top - 5, x1 - x0 + 10, BH + 10, 'bad', { rx: 6 }));
      b.bits.forEach(function (v, j) {
        var xw = R.xs[b.n + j];
        if (isSel('bit', i, j)) svg.appendChild(rect(xw[0] - 3, R.top - 3, xw[1] + 6, BH + 6, 'sel', { rx: 4 }));
        if (isBad('bit', i, j)) svg.appendChild(rect(xw[0] - 5, R.top - 5, xw[1] + 10, BH + 10, 'bad', { rx: 6 }));
      });
      if (S.braceStart && S.braceStart.bar === i) { var sx = R.xs[S.braceStart.part]; if (sx) svg.appendChild(rect(sx[0] - 2, R.top - 2, sx[1] + 4, BH + 4, 'start', { rx: 3 })); }
    });
    var ring = vis.ring;
    if (ring) {
      if (ring.k === 'newbar') svg.appendChild(rect(x0, ghostTop, Math.min(ring.len * uw, W - x0 - 6), BH, 'ghost ring-mark', { rx: 2 }));
      else if (ring.k === 'bar' && rows[ring.i]) svg.appendChild(rect(x0 - 6, rows[ring.i].top - 6, rows[ring.i].end - x0 + 12, BH + 12, 'ring ring-mark', { rx: 8 }));
      else if (ring.k === 'bit' && rows[ring.i] && rows[ring.i].xs[S.M.bars[ring.i].n + ring.j]) { var bx = rows[ring.i].xs[S.M.bars[ring.i].n + ring.j]; svg.appendChild(rect(bx[0] - 6, rows[ring.i].top - 6, bx[1] + 12, BH + 12, 'ring ring-mark', { rx: 8 })); }
      else if (ring.k === 'want') {
        var w = ring.brace;
        if (w.k === 'p' && rows[w.bar]) {
          var xs = rows[w.bar].xs, a = xs[Math.min(w.a, xs.length - 1)], z = xs[Math.min(w.b, xs.length - 1)];
          if (a && z) svg.appendChild(rect(a[0] - 4, rows[w.bar].top - 6, z[0] + z[1] - a[0] + 8, BH + 12, 'ring ring-mark', { rx: 8 }));
        } else if (w.k === 't' && rows[w.i0] && rows[w.i1]) {
          svg.appendChild(rect(x0 - 6, rows[w.i0].top - 6, Math.max(rows[w.i0].end, rows[w.i1].end) - x0 + 12, rows[w.i1].top + BH - rows[w.i0].top + 12, 'ring ring-mark', { rx: 8 }));
        }
      }
    }
    figEl.appendChild(svg);

    function braceH(br, k, R, dir, lane) {
      var g = el('g', {}), isQ = br.lab === '?';
      var a = R.xs[br.a], z = R.xs[br.b];
      if (!a || !z) return g;
      var bx0 = a[0] + 1, bx1 = z[0] + z[1] - 1, yy = dir < 0 ? R.top - 3 : R.top + BH + 3 + lane * (LAB + 2);
      g.appendChild(el('path', { d: hBrace(bx0, bx1, yy, dir), 'class': 'brace' + (isQ ? ' q' : '') }));
      var ly = dir < 0 ? R.top - LAB + 6 : yy + LAB - 7;
      var lab = isQ && S.solved ? String(P.answer) : fmtLab(br.lab);
      if (lab) g.appendChild(el('text', { x: ((bx0 + bx1) / 2).toFixed(1), y: ly + 4, 'text-anchor': 'middle', 'font-size': isQ && !S.solved ? fs + 4 : fs, 'class': 'lab' + (isQ ? (S.solved ? ' ans' : ' q') : '') }, lab));
      var hy = dir < 0 ? R.top - LAB : yy - 1;
      g.appendChild(rect(bx0, hy, Math.max(24, bx1 - bx0), LAB, 'hit', { 'data-brace': k }));
      if (isSel('brace', k)) g.appendChild(rect(bx0 - 3, hy - 1, bx1 - bx0 + 6, LAB + 1, 'sel', { rx: 4 }));
      if (isBad('brace', k)) g.appendChild(rect(bx0 - 5, hy - 3, bx1 - bx0 + 10, LAB + 5, 'bad', { rx: 6 }));
      return g;
    }
  }
  function isSel(k, i, j) { var s = S.sel; return !!s && !S.solved && s.k === k && s.i === i && (j == null || s.j === j); }
  function isBad(k, i, j) { var b = S.bad || (S.vis && S.vis.bad); return !!b && b.k === k && b.i === i && (j == null || b.j === j); }
  function modelAria() {
    var M = S.M;
    return 'Bar model: ' + M.bars.map(function (b) { return (b.q == null ? 'unnamed' : P.chips[b.q].name) + ' ' + b.n + ' units' + (b.bits.length ? ' and ' + b.bits.length + ' bit' + (b.bits.length > 1 ? 's' : '') : ''); }).join(', ') +
      (M.braces.length ? '; ' + M.braces.length + ' brace' + (M.braces.length > 1 ? 's' : '') : '');
  }

  function render() {
    if (!S) return;
    var steps = S.mode === 'steps';
    mainEl.classList.toggle('typing', !steps);
    storyEl.innerHTML = storyHtml();
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === B.dateKey());
    levelSel.value = S.level;
    countsEl.textContent = 'Hints: ' + S.hints + '/3 \u00b7 Wrong: ' + S.tries;
    $('mode-type').setAttribute('aria-pressed', String(!steps));
    $('mode-steps').setAttribute('aria-pressed', String(steps));
    var locked = S.solved || S.paused;
    $('mode-type').disabled = $('mode-steps').disabled = locked || S.checked;
    if (steps) draw();
    // Bar panel: who + units, for the picked bar.
    var sb = S.sel && S.sel.k === 'bar' && !S.checked && !S.solved ? S.M.bars[S.sel.i] : null;
    panelEl.hidden = !sb || !steps;
    if (sb) {
      chipsEl.textContent = '';
      var w = document.createElement('span'); w.className = 'who'; w.textContent = 'Who?'; chipsEl.appendChild(w);
      P.chips.forEach(function (c, q) {
        var bt = document.createElement('button');
        bt.type = 'button'; bt.className = 'btn'; bt.dataset.q = q; bt.textContent = c.name; bt.setAttribute('aria-pressed', String(sb.q === q));
        chipsEl.appendChild(bt);
      });
      $('st-name').textContent = (sb.q == null ? 'This bar' : P.chips[sb.q].name) + ': units';
      $('st-n').textContent = String(sb.n);
      $('st-minus').disabled = sb.n <= 1; $('st-plus').disabled = sb.n >= B.MAX_UNITS[P.level];
    }
    var vis = S.vis || {};
    Object.keys(TOOLS).forEach(function (k) {
      var t = TOOLS[k];
      t.disabled = locked || S.checked;
      t.classList.toggle('glow', vis.glow === k && !locked);
      t.classList.toggle('lit', (k === 'units' && !!sb) || (k === 'brace' && S.braceMode));
    });
    TOOLS.brace.setAttribute('aria-pressed', String(!!S.braceMode));
    renderLines();
    if (vis.text) { sayEl.innerHTML = vis.text; sayEl.className = 'say hint'; }
    else { sayEl.textContent = S.say || (steps ? (S.checked ? '' : 'Build the model, then tap Check.') : 'Type the answer, then OK.'); sayEl.className = 'say' + (S.sayKind === 'bad' ? ' bad' : ''); }
    $('hint').disabled = locked || S.hints >= 3;
    $('undo').disabled = locked || S.checked || !S.history.length || !steps;
    $('giveup').disabled = locked;
    renderAns();
    renderTime();
    renderPause();
  }
  function renderLines() {
    var show = S.mode === 'steps' && S.checked;
    linesEl.hidden = !show;
    if (!show) return;
    var L = lines(), at = lineAt(), auto = autoLines() && !S.solved;
    var n = auto ? shown : L.length;
    linesEl.textContent = '';
    for (var i = 0; i < n; i++) {
      var l = L[i], li = document.createElement('li'), done = i < at || S.solved;
      if (!auto && i === at && !S.solved) li.className = 'now';
      else if (!auto && i > at && !S.solved) li.className = 'next';
      if (i === L.length - 1) li.classList.add('last');
      if (S.vis && S.vis.line === i) li.classList.add('ringed');
      li.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="tx">' + esc(l.t) +
        (done ? '<span class="v">' + l.v + '</span>' : (i === at ? '<span class="gap">' + esc(S.typed || '?') + '</span>' : '?')) + '</span><span class="r">' + esc(l.tag) + '</span>';
      linesEl.appendChild(li);
    }
  }
  function renderAns() {
    var lbl = $('ans-lbl'), val = $('ans-val'), unit = $('ans-unit'), s = S.sel, steps = S.mode === 'steps';
    var labelling = steps && !S.checked && !S.solved && s && (s.k === 'bit' || s.k === 'brace');
    var lineMode = steps && S.checked && !autoLines() && !S.solved;
    lbl.className = 'x';
    if (labelling) {
      var cur;
      if (s.k === 'bit') { lbl.textContent = 'Bit'; cur = S.M.bars[s.i].bits[s.j]; }
      else {
        var br = S.M.braces[s.i];
        lbl.textContent = br.k === 't' ? (br.i1 - br.i0 === 1 ? 'Both' : 'All') : wholeOf(br, S.M) && S.M.bars[br.bar].q != null ? P.chips[S.M.bars[br.bar].q].name : 'Part';
        cur = br.lab;
      }
      lbl.className = 'x lbl2';
      val.textContent = S.typed || fmtLab(cur);
      unit.textContent = '';
    } else if (lineMode) {
      lbl.textContent = 'Line ' + (lineAt() + 1); lbl.className = 'x lbl2';
      val.textContent = S.typed; unit.textContent = '';
    } else {
      lbl.textContent = '?';
      val.textContent = S.solved ? String(P.answer) : S.typed;
      unit.textContent = P.th.money ? 'dollars' : P.th.n;
    }
    ansEl.classList.toggle('off', S.solved || S.paused);
    var off = S.solved || S.paused || (steps && S.checked && autoLines());
    Array.prototype.forEach.call(padEl.querySelectorAll('[data-k]'), function (b) {
      var k = b.dataset.k;
      b.disabled = off || (k === '?' && !labelling);
    });
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    playWrap.classList.toggle('paused-min', p);
    boardEl.inert = p; padEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) { $('pz-code').textContent = S.code; $('pz-time').textContent = fmt(S.elapsed); $('pz-hints').textContent = String(S.hints); }
  }
  var lastW = 0;
  window.addEventListener('resize', function () { var w = figEl.clientWidth; if (S && w !== lastW) { lastW = w; render(); } fitLevel(); });
  // At narrow widths the closed level picker shows its full name in a smaller size.
  function fitLevel() { levelSel.classList.toggle('narrow', window.innerWidth <= 360); }

  // ---- modes, codes, share ----
  function setMode(m) {
    if (!S || S.solved || S.paused || S.checked || S.mode === m) return;
    S.mode = m; S.typed = ''; S.sel = null; S.braceMode = false; S.braceStart = null; S.vis = null; say('');
    save(); render();
  }
  function playCode(code, daily) {
    var c = B.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { hideOverlay(); if (S.solved) showResult(''); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(level) {
    if (!started() || window.confirm('Start a new ' + B.LEVEL_NAME[level] + ' puzzle? Your current game will be lost.')) { newRandom(level); return true; }
    return false;
  }
  function toast(msg) { statusEl.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000); }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) { navigator.share({ title: 'Bar Models ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ }); return; }
    var all = text + ' ' + url, shownT = function () { toast('Code ' + S.code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shownT);
    else shownT();
  }
  function openCodeDialog() { codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid'); codeOv.classList.add('show'); codeInput.focus(); }
  function closeCodeDialog() { codeOv.classList.remove('show'); }

  // ---- events ----
  figEl.addEventListener('click', function (e) {
    if (!S || S.solved || S.paused || S.checked || S.mode !== 'steps') return;
    var t = e.target.closest('[data-bar],[data-name],[data-brace]');
    if (!t) return;
    if (t.hasAttribute('data-bar')) tapPart(+t.getAttribute('data-bar'), +t.getAttribute('data-part'));
    else if (t.hasAttribute('data-name')) tapName(+t.getAttribute('data-name'));
    else { S.sel = { k: 'brace', i: +t.getAttribute('data-brace') }; S.typed = ''; S.braceMode = false; S.braceStart = null; say('Type its number, or ?. \u232b removes it.'); render(); }
  });
  chipsEl.addEventListener('click', function (e) { var t = e.target.closest('[data-q]'); if (t) setWho(+t.dataset.q); });
  $('st-minus').addEventListener('click', function () { setUnits(-1); });
  $('st-plus').addEventListener('click', function () { setUnits(1); });
  $('st-del').addEventListener('click', removeSel);
  TOOLS.bar.addEventListener('click', addBar);
  TOOLS.units.addEventListener('click', unitsTool);
  TOOLS.bit.addEventListener('click', addBit);
  TOOLS.brace.addEventListener('click', braceTool);
  TOOLS.check.addEventListener('click', doCheck);
  $('mode-type').addEventListener('click', function () { setMode('type'); });
  $('mode-steps').addEventListener('click', function () { setMode('steps'); });
  padEl.addEventListener('click', function (e) { var t = e.target.closest('[data-k]'); if (t) padKey(t.dataset.k); });
  $('hint').addEventListener('click', hint);
  $('undo').addEventListener('click', undo);
  $('giveup').addEventListener('click', giveUp);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = S.level; });
  $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I solved Bar Models ' + S.code + ' (' + P.levelName + ') in ' + fmt(S.elapsed) + (S.badge ? ' with the model' : '') + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Bar Models puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(B.dailyCode(levelSel.value, now), B.dateKey(now)); });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = B.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use 4, 5, 6 or C and a number, like 4-01234.';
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
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) { if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); } return; }
    if (/^[0-9]$/.test(k)) padKey(k);
    else if (k === '?') padKey('?');
    else if (k === 'Backspace' || k === 'Delete') padKey('del');
    else if (k === 'Enter' && tag !== 'BUTTON') padKey('ok');
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'Escape') { if (S.braceMode || S.sel) { S.braceMode = false; S.braceStart = null; S.sel = null; say(''); render(); } }
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=4-01234 opens that puzzle (offline too: the service worker ignores the query).
  var qs = new URLSearchParams(location.search), linked = B.parseCode(qs.get('p'));
  fitLevel();
  var got = load();
  if (got) { S = got.s; P = got.p; shown = S.checked ? lines().length : 0; render(); startClock(); }
  if (linked) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } }
  if (linked) { if (!playCode(linked.code, null) && !S) newRandom('4'); }
  else if (!S) newGame(B.dailyCode('4', new Date()), B.dateKey(new Date()));
  window.BarModelsUI = { state: function () { return S; }, puzzle: function () { return P; } };
})();
