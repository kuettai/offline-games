// Angle Hunt UI: the figure (SVG from Angle.scene), Type answer / Steps,
// answer pad, rule chips, 3-stage hints, undo, show answer, codes, daily,
// timer, pause, save, stats.
(function () {
  'use strict';
  var KEY = 'og.anglehunt.v1', SET_KEY = 'og.anglehunt.settings';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg', DEG = '\u00b0';
  var figEl = $('fig'), levelSel = $('level'), linesEl = $('lines'), sayEl = $('say'), chipsEl = $('chips');
  var ansEl = $('answer'), ansV = $('ans-v'), ansN = $('ans-n'), padEl = $('pad'), timerEl = $('timer');
  var statusEl = $('status'), countsEl = $('counts'), overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var hintBtn = $('hint'), undoBtn = $('undo'), giveBtn = $('giveup'), mainEl = document.querySelector('.angle');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  var set = { mode: 'T', level: '4' };
  try { var s0 = JSON.parse(localStorage.getItem(SET_KEY)); if (s0) { if (s0.mode === 'S') set.mode = 'S'; if (Angle.LEVELS[s0.level]) set.level = s0.level; } } catch (e) { /* default */ }
  var S = null;   // saved game
  var P = null;   // the puzzle for S.code, never saved
  var SC = null;  // its scene
  var sel = null, chipSel = null;   // Steps: the tapped angle and chip
  var markEls = {}, chipEls = {};
  var runningSince = 0, lastSaved = 0, toastTimer = 0;

  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  // Steps at P6 and Challenge: the player types each line's answer.
  function typesLines() { return P.level === '6' || P.level === 'C'; }

  // ---- state ----
  function save() {
    if (!S) return;
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var p = s && Angle.fromCode(s.code);
      if (!p || !Array.isArray(s.lines)) return null;
      s.found = {};
      for (var i = 0; i < s.lines.length; i++) {
        var ln = s.lines[i];
        if (!ln || !p.show[ln.v] || p.giv.indexOf(ln.v) >= 0 || s.found[ln.v]) return null;
        s.found[ln.v] = true;
      }
      if (s.pending && (!p.show[s.pending.v] || s.found[s.pending.v])) s.pending = null;
      s.elapsed = +s.elapsed || 0; s.hints = +s.hints || 0; s.wrong = +s.wrong || 0; s.typed = String(s.typed || '').replace(/\D/g, '').slice(0, 3);
      s.paused = !s.solved && started(s);
      return { s: s, p: p };
    } catch (e) { return null; }
  }
  function started(s) { s = s || S; return !!s && !s.solved && (s.lines.length > 0 || s.hints > 0 || s.wrong > 0 || s.elapsed >= 1000); }

  function newGame(code, daily) {
    var p = Angle.fromCode(code);
    if (!p) return;
    stopClock();
    if (started()) Stats.record('anglehunt', { result: 'loss', level: 'l' + S.level });
    hideOverlay();
    P = p;
    S = { code: p.code, level: p.level, daily: daily || null, lines: [], found: {}, pending: null, typed: '', hints: 0, wrong: 0,
      hint: null, say: '', elapsed: 0, paused: false, solved: false, gaveup: false };
    set.level = p.level; saveSet();
    sel = null; chipSel = null;
    build();
    save();
    render();
    startClock();
  }
  function newRandom(L) { newGame(Angle.randomCode(L)); }

  // ---- timer ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.solved && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() { syncClock(); runningSince = 0; }
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (S && !S.solved && !S.paused) pause(true); else { stopClock(); save(); } }
    else startClock();
  });
  window.addEventListener('pagehide', function () { save(); });
  document.addEventListener('og:exit', function () { if (S && !S.solved && !S.paused) pause(true); else { stopClock(); save(); } });

  // ---- figure ----
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function pts(list) { return list.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '); }
  function arcPath(a) {
    var R = Math.PI / 180, s = [a.at[0] + Math.cos(a.a1 * R) * a.r, a.at[1] - Math.sin(a.a1 * R) * a.r];
    var e = [a.at[0] + Math.cos((a.a1 + a.d) * R) * a.r, a.at[1] - Math.sin((a.a1 + a.d) * R) * a.r];
    return 'M' + f1(s[0]) + ' ' + f1(s[1]) + ' A' + f1(a.r) + ' ' + f1(a.r) + ' 0 0 ' + (a.d > 0 ? 0 : 1) + ' ' + f1(e[0]) + ' ' + f1(e[1]);
  }
  function build() {
    SC = Angle.scene(P);
    figEl.textContent = '';
    markEls = {};
    var svg = el('svg', { 'class': 'fig', viewBox: '0 0 ' + SC.W + ' ' + SC.H, role: 'group', 'aria-label': 'Figure, not drawn to scale' }, figEl);
    if (SC.circ) el('circle', { 'class': 'ln', cx: f1(SC.circ.c[0]), cy: f1(SC.circ.c[1]), r: f1(SC.circ.r) }, svg);
    SC.lines.forEach(function (l) { el('line', { 'class': 'ln', x1: f1(l[0][0]), y1: f1(l[0][1]), x2: f1(l[1][0]), y2: f1(l[1][1]) }, svg); });
    SC.rts.forEach(function (r) { el('polyline', { 'class': 'rt', points: pts(r) }, svg); });
    SC.tks.forEach(function (t) { el('line', { 'class': 'tk', x1: f1(t[0][0]), y1: f1(t[0][1]), x2: f1(t[1][0]), y2: f1(t[1][1]) }, svg); });
    SC.pars.forEach(function (t) { el('polyline', { 'class': 'tk', points: pts(t) }, svg); });
    SC.names.forEach(function (n) {
      el('circle', { 'class': 'dot', cx: f1(n.at[0]), cy: f1(n.at[1]), r: 2.4 }, svg);
      el('text', { 'class': 'pt', x: f1(n.lp[0]), y: f1(n.lp[1]) }, svg).textContent = n.n;
    });
    SC.arcs.forEach(function (a) {
      var given = P.giv.indexOf(a.v) >= 0;
      var g = el('g', { 'class': 'mk', 'data-v': a.v }, svg);
      el('path', { 'class': 'arc', d: arcPath(a) }, g);
      var bg = el('rect', { 'class': 'selbg', x: f1(a.lp[0] - 17), y: f1(a.lp[1] - 12), width: 34, height: 24, rx: 5 }, g);
      var ring = el('circle', { 'class': 'ring', cx: f1(a.lp[0]), cy: f1(a.lp[1]), r: 16 }, g);
      var t = el('text', { x: f1(a.lp[0]), y: f1(a.lp[1]) }, g);
      if (!given) {
        el('circle', { 'class': 'tap', cx: f1(a.lp[0]), cy: f1(a.lp[1]), r: 22 }, g);
        g.setAttribute('tabindex', '-1');
        g.setAttribute('role', 'button');
      }
      markEls[a.v] = { g: g, t: t, ring: ring, bg: bg, given: given };
    });
    el('text', { 'class': 'nts', x: SC.W - 6, y: SC.H - 4 }, svg).textContent = 'Not drawn to scale';
    // Chips: the level's whole list, the same for every puzzle.
    chipsEl.textContent = '';
    chipEls = {};
    P.chips.forEach(function (c) {
      var ch = Angle.CHIPS[c], b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.c = c;
      b.innerHTML = ch.name + ' <b>' + ch.num + '</b>';
      b.setAttribute('aria-pressed', 'false');
      b.title = ch.rule;
      chipsEl.appendChild(b);
      chipEls[c] = b;
    });
    $('note').textContent = P.note;
    $('note').hidden = !P.note;
    $('ask').innerHTML = P.y ? 'Find <i class="xl">x</i>, then <i class="xl">y</i>.' : 'Find <i class="xl">x</i>.';
    $('lv').textContent = Angle.LEVELS[P.level].name + ' \u00b7 ' + P.steps + (P.steps === 1 ? ' step' : ' steps');
  }

  // What the answer line asks for now: Type mode -> x then y; Steps -> the pending line.
  function target() {
    if (S.solved) return null;
    if (set.mode === 'S') return S.pending ? S.pending.v : null;
    if (!S.found[P.x]) return P.x;
    if (P.y && !S.found[P.y]) return P.y;
    return null;
  }
  function render() {
    var on = !S.solved && !S.paused;
    // Figure marks
    for (var v in markEls) {
      var m = markEls[v], isT = v === P.x || v === P.y, got = !!S.found[v] || m.given;
      m.t.textContent = S.found[v] ? P.vals[v] + DEG : P.label[v];
      m.t.setAttribute('class', m.given ? 'lg' : S.found[v] ? 'lf' : isT ? 'lx' : 'lh');
      m.g.setAttribute('class', 'mk' + (isT ? ' tx' : '') + (!m.given && S.found[v] ? ' got' : '') + (!got ? ' unk' : ''));
      var hinted = S.hint && S.hint.v === v && !S.found[v];
      m.ring.style.display = hinted ? '' : 'none';
      m.bg.style.display = sel === v && set.mode === 'S' && !S.found[v] ? '' : 'none';
      if (!m.given) {
        m.g.setAttribute('aria-label', 'Angle ' + P.label[v] + (S.found[v] ? ' = ' + P.vals[v] + DEG : ', not found yet'));
        m.g.setAttribute('aria-pressed', String(sel === v));
        m.g.setAttribute('tabindex', set.mode === 'S' && on && !S.found[v] ? '0' : '-1');
      }
    }
    // Lines
    linesEl.textContent = '';
    S.lines.forEach(function (ln, i) { linesEl.appendChild(lineEl(i + 1, ln.text, ln.v, ln.c)); });
    if (S.pending && set.mode === 'S' && !S.solved) {
      var li = lineEl(S.lines.length + 1, S.pending.ask, S.pending.v, Angle.BY_ID[P.t].rels[S.pending.rel].c);
      li.classList.add('now');
      linesEl.appendChild(li);
    }
    // Mode switch
    ['T', 'S'].forEach(function (m) { $('m-' + m).setAttribute('aria-checked', String(set.mode === m)); });
    chipsEl.hidden = set.mode !== 'S' || S.solved;
    var t = target();
    ansEl.hidden = !t;
    padEl.hidden = !t;
    if (t) { ansV.textContent = P.label[t]; ansV.className = t === P.x || t === P.y ? 'xl' : 'xl hv'; ansN.textContent = S.typed; }
    for (var c in chipEls) {
      chipEls[c].setAttribute('aria-pressed', String(chipSel === c));
      chipEls[c].classList.toggle('glow', !!(S.hint && S.hint.n >= 2 && S.hint.c === c && !S.found[S.hint.v]));
      chipEls[c].disabled = !on || !!S.pending;
    }
    Array.prototype.forEach.call(padEl.querySelectorAll('[data-k]'), function (b) { if (b.dataset.k !== '.') b.disabled = !on; });
    sayEl.textContent = S.say || introText();
    sayEl.className = 'say' + (S.sayKind ? ' ' + S.sayKind : '');
    countsEl.textContent = 'Hints: ' + S.hints + ' \u00b7 Wrong tries: ' + S.wrong;
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Angle.dateKey());
    levelSel.value = S.level;
    $('stamp').hidden = !S.solved || S.gaveup;
    hintBtn.disabled = !on;
    giveBtn.disabled = !on;
    undoBtn.disabled = !on || (!S.lines.length && !S.pending);
    renderTime();
    renderPause();
  }
  function introText() {
    if (S.solved) return S.gaveup ? 'Answer shown.' : 'Solved!';
    if (set.mode === 'S') {
      if (S.pending) return 'Type the answer of line ' + (S.lines.length + 1) + '.';
      return 'Tap an angle, then the rule that gives it.';
    }
    if (P.y && S.found[P.x]) return 'x = ' + P.vals[P.x] + DEG + '. Now find y.';
    return P.y ? 'Find x first, then y.' : 'Type x and press OK.';
  }
  function lineEl(n, text, v, c) {
    var li = document.createElement('li'), isT = v === P.x || v === P.y;
    var m = /^(.*= )([^=]+)$/.exec(text);
    li.innerHTML = '<span class="n">' + n + '</span><span class="t"></span>' + (c ? '<span class="r"></span>' : '');
    var t = li.querySelector('.t');
    if (m && m[2] !== '?') { t.appendChild(document.createTextNode(m[1])); var b = document.createElement('span'); b.className = isT ? 'xv' : 'v'; b.textContent = m[2]; t.appendChild(b); }
    else t.textContent = text;
    if (c) li.querySelector('.r').textContent = Angle.CHIPS[c].name + ' ' + Angle.CHIPS[c].num;
    return li;
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    figEl.inert = p; padEl.inert = p; chipsEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) { $('pz-code').textContent = S.code; $('pz-time').textContent = fmt(S.elapsed); $('pz-hints').textContent = String(S.hints); }
  }

  // ---- play ----
  function say(text, kind) { S.say = text; S.sayKind = kind || ''; }
  function shake(node) {
    if (!node) return;
    node.classList.remove('shake');
    void node.offsetWidth;
    node.classList.add('shake');
    if (FX) FX.vibrate(20);
  }
  function popMark(v) {
    var m = markEls[v];
    if (!m || !FX) return;
    FX.pop(m.t, v === P.x || v === P.y ? 0.35 : 0.22);
    if (!FX.reduced()) FX.burst(m.t, v === P.x || v === P.y ? 14 : 7);
  }
  // A line is done: the angle fills in.
  function fill(v, rel, text, by) {
    S.found[v] = true;
    S.lines.push({ v: v, c: rel >= 0 ? Angle.BY_ID[P.t].rels[rel].c : null, text: text, by: by });
    S.pending = null; S.typed = '';
    if (S.hint && S.hint.v === v) S.hint = null;
    sel = null; chipSel = null;
    liveEl.textContent = text;
    if (Angle.solved(P, S.found)) { win(); return; }
  }
  function tapMark(v) {
    if (!S || S.solved || S.paused || set.mode !== 'S' || S.pending || !markEls[v] || markEls[v].given || S.found[v]) return;
    startClock();
    sel = sel === v ? null : v;
    if (sel && chipSel) { applyStep(); return; }
    say(sel ? 'You tapped ' + P.label[v] + '. Now tap a rule.' : '');
    save(); render();
  }
  function tapChip(c) {
    if (!S || S.solved || S.paused || set.mode !== 'S' || S.pending) return;
    startClock();
    chipSel = chipSel === c ? null : c;
    if (sel && chipSel) { applyStep(); return; }
    say(chipSel ? Angle.CHIPS[c].rule + ' Now tap an angle.' : '');
    save(); render();
  }
  function applyStep() {
    var v = sel, c = chipSel, r = Angle.tryStep(P, S.found, v, c), ch = Angle.CHIPS[c];
    if (!r.ok) {
      S.wrong++;
      say(r.why, 'bad');
      chipSel = null; sel = null;
      save(); render();
      shake(chipEls[c]);
      return;
    }
    if (typesLines()) {
      var rel = Angle.BY_ID[P.t].rels[r.rel];
      S.pending = { v: v, rel: r.rel, ask: Angle.lineText(P, v, rel, Angle.known(P, S.found), true), text: r.line };
      S.typed = '';
      sel = null; chipSel = null;
      say('You tapped ' + P.label[v] + ' and ' + ch.name + ' ' + ch.num + '. Work out the line.');
      save(); render();
      return;
    }
    say('You tapped ' + P.label[v] + ' and ' + ch.name + ' ' + ch.num + '. ' + r.line.replace(/ = .* = /, ' = ') + '.', 'good');
    fill(v, r.rel, r.line, 'step');
    save(); render();
    popMark(v);
  }
  function key(k) {
    if (!S || S.solved || S.paused) return;
    var t = target();
    if (!t) return;
    startClock();
    if (k === 'del') S.typed = S.typed.slice(0, -1);
    else if (k === 'ok') { submit(t); return; }
    else if (/^\d$/.test(k) && S.typed.length < 3) S.typed = (S.typed === '0' ? '' : S.typed) + k;
    save(); render();
  }
  function submit(t) {
    if (!S.typed) { say('Type a number first.'); render(); return; }
    var n = parseInt(S.typed, 10);
    if (n !== P.vals[t]) {
      S.wrong++;
      S.typed = '';
      say('Not yet. ' + P.label[t] + ' is not ' + n + DEG + '.', 'bad');
      save(); render();
      shake(ansEl);
      return;
    }
    if (set.mode === 'S' && S.pending) {
      var pd = S.pending;
      say(pd.text + ' \u2713', 'good');
      fill(t, pd.rel, pd.text, 'step');
    } else {
      say(P.label[t] + ' = ' + n + DEG + ' \u2713' + (P.y && t === P.x ? ' Now find y.' : ''), 'good');
      fill(t, -1, P.label[t] + ' = ' + n + DEG, 'type');
    }
    save(); render();
    popMark(t);
  }
  function undo() {
    if (!S || S.solved || S.paused) return;
    if (S.pending) { S.pending = null; S.typed = ''; say(''); save(); render(); return; }
    var ln = S.lines.pop();
    if (!ln) return;
    delete S.found[ln.v];
    say('Took back ' + P.label[ln.v] + '.');
    save(); render();
  }
  // Hint: 1 rings the next angle, 2 lights its rule and says why, 3 fills it in.
  function hint() {
    if (!S || S.solved || S.paused) return;
    startClock();
    if (S.pending) {
      // The line is already chosen: the hint gives its answer.
      S.hints++;
      var pd = S.pending;
      say('Hint: ' + pd.text + '.', 'hint');
      fill(pd.v, pd.rel, pd.text, 'hint');
      save(); render(); popMark(pd.v);
      return;
    }
    var nx = Angle.nextStep(P, S.found);
    if (!nx) return;
    S.hints++;
    if (!S.hint || S.hint.v !== nx.v) S.hint = { v: nx.v, c: nx.c, n: 0 };
    S.hint.n++;
    var ch = Angle.CHIPS[nx.c];
    if (S.hint.n === 1) say('Hint 1 of 3: find ' + P.label[nx.v] + ' next.', 'hint');
    else if (S.hint.n === 2) say('Hint 2 of 3: use ' + ch.name + ' ' + ch.num + ' for ' + P.label[nx.v] + '. ' + ch.rule, 'hint');
    else {
      say('Hint 3 of 3: ' + nx.line + '.', 'hint');
      fill(nx.v, nx.rel, nx.line, 'hint');
      save(); render(); popMark(nx.v);
      return;
    }
    save(); render();
    if (FX && markEls[nx.v]) FX.pulse(markEls[nx.v].ring, 1);
  }
  function giveUp() {
    if (!S || S.solved || S.paused) return;
    if (!window.confirm('Show the answer? This puzzle will count as not solved.')) return;
    stopClock();
    S.pending = null; S.typed = '';
    P.plan.forEach(function (st) {
      if (S.found[st.v]) return;
      var r = Angle.BY_ID[P.t].rels[st.rel];
      S.found[st.v] = true;
      S.lines.push({ v: st.v, c: r.c, text: Angle.lineText(P, st.v, r, Angle.known(P, S.found)), by: 'shown' });
    });
    S.solved = true; S.gaveup = true; S.hint = null; sel = null; chipSel = null;
    Stats.record('anglehunt', { result: 'loss', level: 'l' + S.level, extra: { gaveup: 1 } });
    say('Answer shown.');
    save(); render();
    showResult('');
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('anglehunt').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function win() {
    stopClock();
    S.solved = true; S.hint = null; S.pending = null;
    var prev = bestTime();
    Stats.record('anglehunt', { result: 'win', timeMs: S.elapsed, level: 'l' + S.level, extra: { hints: S.hints, wrong: S.wrong, clean: S.hints ? 0 : 1 },
      daily: !!S.daily && S.daily === Angle.dateKey() });
    setTimeout(function () { if (S.solved && !S.gaveup) showResult(prev && S.elapsed < prev ? ' (new best!)' : ''); }, FX && !FX.reduced() ? 700 : 0);
    if (FX) { FX.confetti(); FX.vibrate(30); if (!FX.reduced()) FX.pop($('stamp'), 0.3); }
  }
  function showResult(note) {
    var t = $('ov-title');
    t.textContent = S.gaveup ? 'Answer shown' : 'Solved';
    t.classList.toggle('gave', !!S.gaveup);
    var lv = Angle.LEVELS[S.level].name;
    $('ov-text').textContent = S.gaveup ? 'Here are the steps. Try another one?' : 'You found ' + (P.y ? 'x and y' : 'x') + ' in ' + (S.daily ? "today's " : 'a ') + lv + ' puzzle.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-hints').textContent = String(S.hints);
    $('ov-wrong').textContent = String(S.wrong);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' ' + lv + (note || '') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause(quiet) {
    if (!S || S.solved || S.paused) return;
    stopClock();
    S.paused = true;
    save(); render();
    if (quiet === true) return;
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    startClock();
    liveEl.textContent = 'Resumed.';
  }
  function setMode(m) {
    if (set.mode === m) return;
    set.mode = m; saveSet();
    if (S) { S.pending = null; S.typed = ''; S.say = ''; S.sayKind = ''; sel = null; chipSel = null; save(); render(); }
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = Angle.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { hideOverlay(); if (daily && !S.daily) { S.daily = daily; save(); render(); } if (S.solved) showResult(''); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(L) {
    if (!started() || window.confirm('Start a new ' + Angle.LEVELS[L].name + ' puzzle? Your current game will be lost.')) { newRandom(L); return true; }
    return false;
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) { navigator.share({ title: 'Angle Hunt ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ }); return; }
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
  figEl.addEventListener('click', function (e) { var g = e.target.closest('[data-v]'); if (g) tapMark(g.getAttribute('data-v')); });
  figEl.addEventListener('keydown', function (e) {
    var g = e.target.closest && e.target.closest('[data-v]');
    if (g && (e.key === 'Enter' || e.key === ' ')) { tapMark(g.getAttribute('data-v')); e.preventDefault(); e.stopPropagation(); }
  });
  chipsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) tapChip(b.dataset.c); });
  padEl.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b && !b.disabled) key(b.dataset.k); });
  document.querySelector('.seg').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  hintBtn.addEventListener('click', hint);
  undoBtn.addEventListener('click', undo);
  giveBtn.addEventListener('click', giveUp);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = S.level; });
  $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share(S.gaveup ? 'Try Angle Hunt ' + S.code + '.' : 'I solved Angle Hunt ' + S.code + ' (' + Angle.LEVELS[S.level].name + ') in ' + fmt(S.elapsed) + ' with ' + S.hints + (S.hints === 1 ? ' hint' : ' hints') + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Angle Hunt puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(Angle.dailyCode(levelSel.value, now), Angle.dateKey(now)); });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = Angle.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use 4, 5, 6 or C and a number, like 5-01234.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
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
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) { if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); } return; }
    if (/^[0-9]$/.test(k)) key(k);
    else if (k === 'Backspace' || k === 'Delete') key('del');
    else if (k === 'Enter' && tag !== 'BUTTON' && tag !== 'A') key('ok');
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'h' || k === 'H') hint();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=5-01234 opens that puzzle (offline too: the service worker ignores the query).
  var qs = new URLSearchParams(location.search);
  var linked = Angle.parseCode(qs.get('p'));
  var got = load();
  if (got) { S = got.s; P = got.p; build(); if (!started()) S.paused = false; render(); startClock(); }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom(set.level);
  } else if (!S) newRandom(set.level);
})();
