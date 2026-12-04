// Middle Letter UI: honeycomb, typing, found words, bonus words, rank, hints (grid,
// first letter, reveal), Easy / Classic, codes (enter, share, ?p= links), daily,
// timer, pause, save, effects, stats.
(function () {
  'use strict';
  var KEY = 'og.hive.v1', PREFS = 'og.hive.prefs';
  var FX = window.FX || null, K = window.WGKit;
  var $ = function (id) { return document.getElementById(id); };
  var combEl = $('comb'), entryEl = $('entry'), lineEl = $('line'), foundEl = $('found'), mainEl = document.querySelector('.hive');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), overlay = $('overlay'), hintOv = $('hint-ov');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var HEX = '<svg viewBox="0 0 100 86.6" preserveAspectRatio="none" aria-hidden="true"><polygon points="25,0.8 75,0.8 99.2,43.3 75,85.8 25,85.8 0.8,43.3"/></svg>';
  var POS = [[0, 0], [0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]];
  var INTRO = 'Make words with the centre letter.';

  var S = null, P = null, typed = '', lineTimer = 0;
  // Easy (B codes) is the default for a new player (v1.13.0).
  var prefs = (function () { try { return JSON.parse(localStorage.getItem(PREFS)) || {}; } catch (e) { return {}; } })();
  if (prefs.easy == null) prefs.easy = true;
  function savePrefs() { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* blocked */ } }
  var clock = K.clock({
    state: function () { return S; },
    running: function (s) { return !s.paused && !s.full; },
    tick: renderTime,
    save: function () { if (S) save(); },
    hidden: function () { typed = ''; if (S && !S.full && !S.paused && started()) { S.paused = true; renderPause(); } }
  });

  function save() {
    clock.sync();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var p = s && Hive.fromCode(s.code);
      if (!p || !Array.isArray(s.found)) return null;
      // v1.13.0: words that no longer score (not common) move to the bonus list.
      var bonus = (Array.isArray(s.bonus) ? s.bonus : []).concat(s.found.filter(function (w) { return p.answers.indexOf(w) < 0; }));
      s.bonus = bonus.filter(function (w, i) { return bonus.indexOf(w) === i && Hive.check(p, w, []).bonus; });
      s.found = s.found.filter(function (w) { return p.answers.indexOf(w) >= 0; });
      s.starts = (Array.isArray(s.starts) ? s.starts : []).filter(function (w) { return p.answers.indexOf(w) >= 0; });
      s.revealed = (s.revealed || []).filter(function (w) { return p.answers.indexOf(w) >= 0; });
      s.order = Array.isArray(s.order) && s.order.slice().sort().join('') === p.outer.join('') ? s.order : p.outer.slice();
      s.elapsed = +s.elapsed || 0; s.hints = +s.hints || 0;
      s.paused = !s.full && (s.found.length > 0 || s.elapsed >= 1000);   // reopening mid-game starts paused
      P = p;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.done && S.found.length > 0; }
  function pts() { return Hive.points(S.found.filter(function (w) { return S.revealed.indexOf(w) < 0; })); }

  function newGame(code, daily) {
    var p = Hive.fromCode(code);
    if (!p) return;
    clock.stop();
    if (started() && window.Stats) Stats.record('hive', { result: 'loss', score: pts() });
    hide(overlay); hide(hintOv);
    P = p;
    S = { code: p.code, daily: daily || null, found: [], bonus: [], starts: [], revealed: [], order: p.outer.slice(), elapsed: 0,
      paused: false, hints: 0, sawHints: false, done: false, full: false };
    typed = '';
    build();
    save();
    render();
    clock.start();
  }

  // ---- drawing ----
  function build() {
    combEl.textContent = '';
    var letters = [P.center].concat(S.order);
    letters.forEach(function (l, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cell' + (i === 0 ? ' mid' : '');
      b.dataset.l = l;
      b.style.setProperty('--dx', POS[i][0]);
      b.style.setProperty('--dy', POS[i][1]);
      b.innerHTML = HEX + '<span></span>';
      b.lastChild.textContent = l;
      b.setAttribute('aria-label', l.toUpperCase() + (i === 0 ? ', centre letter' : ''));
      combEl.appendChild(b);
    });
    var tr = $('track');
    tr.innerHTML = '<span class="fill"></span>' + Hive.RANKS.map(function () { return '<i></i>'; }).join('');
  }
  function renderEntry() {
    entryEl.textContent = '';
    for (var i = 0; i < typed.length; i++) {
      var s = document.createElement('span'), ch = typed[i];
      if (ch === P.center) s.className = 'c';
      else if (P.letters.indexOf(ch) < 0) s.className = 'x';
      s.textContent = ch;
      entryEl.appendChild(s);
    }
    entryEl.setAttribute('aria-label', typed ? 'Your word: ' + typed : 'Your word: empty');
  }
  function render() {
    var score = pts(), ri = Hive.rankIndex(P, score);
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Hive.dateKey());
    $('counts').textContent = 'Hints ' + S.hints + ' · ' + P.answers.length + ' words';
    $('rank').textContent = Hive.RANKS[ri].name;
    $('score').textContent = String(score);
    var ticks = $('track').querySelectorAll('i');
    for (var i = 0; i < ticks.length; i++) ticks[i].className = i < ri ? 'on' : i === ri ? 'on now' : '';
    var fill = $('track').querySelector('.fill');
    fill.style.width = (ticks.length > 1 ? 100 * ri / (ticks.length - 1) : 0) + '%';
    // Found words, A-Z; pangrams in bold ink, revealed ones muted.
    var list = S.found.slice().sort();
    foundEl.textContent = '';
    list.forEach(function (w) {
      var li = document.createElement('li');
      li.textContent = w;
      if (S.revealed.indexOf(w) >= 0) { li.className = 'miss'; li.title = 'Revealed, no points'; }
      else if (Hive.isPangram(w)) li.className = 'pan';
      foundEl.appendChild(li);
    });
    $('found-n').textContent = S.found.length + ' of ' + P.answers.length;
    $('found-empty').hidden = S.found.length > 0;
    var bl = $('bonus');
    bl.textContent = '';
    S.bonus.slice().sort().forEach(function (w) { var li = document.createElement('li'); li.textContent = w; bl.appendChild(li); });
    $('bonus-n').textContent = String(S.bonus.length);
    $('bonus-wrap').hidden = !S.bonus.length;
    $('kind-easy').setAttribute('aria-pressed', String(!!prefs.easy));
    $('kind-classic').setAttribute('aria-pressed', String(!prefs.easy));
    $('kind-note').textContent = P.easy ? 'This hive: Easy' : 'This hive: Classic';
    renderEntry();
    renderTime();
    renderPause();
  }
  function renderTime() { if (S) { clock.sync(); $('timer').textContent = K.fmt(S.elapsed); } }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    combEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = !!S.full;
    ['del', 'shuffle', 'enter', 'hints'].forEach(function (id) { $(id).disabled = p || S.full; });
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-time').textContent = K.fmt(S.elapsed);
      $('pz-score').textContent = String(pts());
    }
  }
  function say(text, cls) {
    lineEl.textContent = text;
    lineEl.className = 'line' + (cls ? ' ' + cls : '');
    clearTimeout(lineTimer);
    lineTimer = setTimeout(function () { lineEl.textContent = INTRO; lineEl.className = 'line'; }, 2600);
  }

  // ---- play ----
  function canPlay() { return S && !S.paused && !S.full; }
  function add(ch) {
    if (!canPlay() || typed.length >= 19) return;
    clock.start();
    typed += ch;
    renderEntry();
    var b = combEl.querySelector('[data-l="' + ch + '"]');
    if (b) { b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 120); }
  }
  function del() { if (!canPlay()) return; typed = typed.slice(0, -1); renderEntry(); }
  function shuffle() {
    if (!canPlay()) return;
    var o = S.order;
    for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = o[i]; o[i] = o[j]; o[j] = x; }
    var cells = combEl.querySelectorAll('.cell');
    for (var k = 1; k < cells.length; k++) {
      cells[k].dataset.l = o[k - 1];
      cells[k].lastChild.textContent = o[k - 1];
      cells[k].setAttribute('aria-label', o[k - 1].toUpperCase());
      if (FX) FX.pop(cells[k].lastChild, 0.2);
    }
    save();
  }
  function enter() {
    if (!canPlay() || !typed) return;
    var r = Hive.check(P, typed, S.found.concat(S.bonus));
    if (r.ok && r.bonus) {
      S.bonus.push(typed);
      typed = '';
      save();
      render();
      say('Bonus word! A real word, no points.', 'on');
      var bli = Array.prototype.filter.call($('bonus').children, function (x) { return x.textContent === S.bonus[S.bonus.length - 1]; })[0];
      if (FX && bli) FX.pop(bli, 0.18);
      return;
    }
    if (!r.ok) {
      say(r.text, 'bad');
      entryEl.classList.remove('shake'); void entryEl.offsetWidth; entryEl.classList.add('shake');
      typed = '';
      setTimeout(renderEntry, 260);
      return;
    }
    var before = Hive.rankIndex(P, pts());
    var w = typed;
    S.found.push(w);
    typed = '';
    save();
    render();
    var after = Hive.rankIndex(P, pts());
    var li = Array.prototype.filter.call(foundEl.children, function (x) { return x.textContent === w; })[0];
    if (r.pangram) {
      say('Pangram! +' + r.score, 'on');
      if (FX) { FX.burst(combEl, 30, 1.6); FX.badge(combEl, 'Pangram!', { place: 'over', ms: 1500 }); FX.vibrate(25); }
    } else {
      say((r.score >= 7 ? 'Great word! +' : r.score >= 5 ? 'Nice! +' : 'Good. +') + r.score, 'on');
      if (FX) { FX.pop($('score'), 0.25); if (w.length >= 7) FX.burst($('score'), 16); }
    }
    if (FX && li) FX.pop(li, 0.18);
    if (after > before && FX && !r.pangram) FX.badge($('rank'), Hive.RANKS[after].name, { place: 'near' });
    afterFind(before, after);
  }

  var BRILLIANT = Hive.RANKS.length - 2;
  function afterFind(before, after) {
    if (!S.done && after >= BRILLIANT) {
      S.done = true;
      clock.sync();
      if (window.Stats) Stats.record('hive', { result: 'win', score: pts(), timeMs: S.elapsed,
        extra: { pangrams: S.found.filter(Hive.isPangram).length, hints: S.hints },
        daily: !!S.daily && S.daily === Hive.dateKey() });
      save();
      showResult(false);
      if (FX) FX.confetti(60);
    }
    if (!S.full && S.found.length === P.answers.length) {
      S.full = true;
      clock.stop();
      save();
      render();
      showResult(true);
      if (FX) { FX.confetti(); FX.vibrate(30); }
    }
  }
  function showResult(full) {
    $('ov-title').textContent = full ? 'Full hive!' : 'Brilliant!';
    $('ov-text').textContent = full ? 'You found every word in this hive.' : 'Puzzle done. Keep going for a Full hive.';
    $('ov-score').textContent = pts() + ' of ' + P.total;
    $('ov-words').textContent = S.found.length + ' of ' + P.answers.length;
    $('ov-time').textContent = K.fmt(S.elapsed);
    $('ov-hints').textContent = String(S.hints);
    $('ov-code').textContent = S.code;
    $('ov-keep').hidden = full;
    overlay.classList.add('show');
    (full ? $('ov-new') : $('ov-keep')).focus();
  }
  function hide(el) { el.classList.remove('show'); }

  // ---- hints ----
  // The hints grid: first letter by word length, words still to find (and totals).
  function hintGrid(h) {
    var lens = Object.keys(h.len).map(Number).sort(function (a, b) { return a - b; });
    var letters = Object.keys(h.grid).sort();
    if (!letters.length) return '';
    var head = '<tr><th scope="col"><span class="sr-only">First letter</span></th>' +
      lens.map(function (n) { return '<th scope="col">' + n + '</th>'; }).join('') + '<th scope="col">\u03a3</th></tr>';
    var body = letters.map(function (f) {
      var sum = 0;
      return '<tr><th scope="row">' + f + '</th>' + lens.map(function (n) {
        var c = h.grid[f][n] || 0; sum += c;
        return '<td' + (c ? '' : ' class="z"') + '>' + (c || '\u2013') + '</td>';
      }).join('') + '<td class="t">' + sum + '</td></tr>';
    }).join('');
    var tot = 0;
    var foot = '<tr><th scope="row">\u03a3</th>' + lens.map(function (n) { tot += h.len[n]; return '<td class="t">' + h.len[n] + '</td>'; }).join('') + '<td class="t">' + tot + '</td></tr>';
    return '<table class="hint-grid"><caption class="sr-only">Words left by first letter and length</caption><thead>' + head +
      '</thead><tbody>' + body + foot + '</tbody></table>';
  }
  function openHints() {
    if (!canPlay()) return;
    if (!S.sawHints) { S.sawHints = true; S.hints++; save(); render(); }
    var h = Hive.hints(P, S.found), left = P.answers.length - S.found.length;
    $('hint-grid').innerHTML = hintGrid(h);
    var starts = S.starts.filter(function (w) { return S.found.indexOf(w) < 0; });
    $('hint-starts').textContent = starts.length ? 'First letters: ' + starts.map(function (w) {
      return w[0].toUpperCase() + '\u2009' + new Array(w.length).join('_\u2009') + '(' + w.length + ')';
    }).join(' \u00b7 ') : '';
    $('first').disabled = !left || starts.length >= left;
    $('hint-sum').textContent = left ? left + ' words left. Starting with:' : 'No words left.';
    var two = $('hint-two');
    two.textContent = '';
    Object.keys(h.two).sort().forEach(function (k) {
      var s = document.createElement('span');
      s.innerHTML = '<b></b>';
      s.firstChild.textContent = k;
      s.appendChild(document.createTextNode(String(h.two[k])));
      two.appendChild(s);
    });
    $('hint-len').textContent = '';
    $('reveal').disabled = !left;
    hintOv.classList.add('show');
    $('hint-close').focus();
  }
  function reveal() {
    if (!canPlay()) return;
    var left = P.answers.filter(function (w) { return S.found.indexOf(w) < 0; });
    if (!left.length) return;
    // The shortest word left (first A-Z among them): the gentlest help.
    left.sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); });
    var w = left[0], before = Hive.rankIndex(P, pts());
    S.found.push(w); S.revealed.push(w); S.hints++;
    save();
    hide(hintOv);
    render();
    say('Revealed: ' + w.toUpperCase() + ' (no points).', 'on');
    afterFind(before, Hive.rankIndex(P, pts()));
  }

  // Show first letter: the shortest word left not shown yet (A-Z among ties); counts a hint.
  function firstLetter() {
    if (!canPlay()) return;
    var left = P.answers.filter(function (w) { return S.found.indexOf(w) < 0 && S.starts.indexOf(w) < 0; });
    if (!left.length) return;
    left.sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); });
    S.starts.push(left[0]); S.hints++;
    save(); render();
    openHints();
    say('A word starts with ' + left[0][0].toUpperCase() + ', ' + left[0].length + ' letters.', 'on');
  }

  // ---- pause ----
  function pause() {
    if (!S || S.paused || S.full) return;
    clock.stop();
    S.paused = true;
    save(); render();
    $('pause-live').textContent = 'Paused at ' + K.fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    clock.start();
    $('pause-live').textContent = 'Resumed.';
  }

  // ---- codes ----
  function playCode(code, daily) {
    var c = Hive.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { hide(overlay); return true; }
    if (started() && !S.done && !window.confirm('Play hive ' + c.code + '? This one counts as not finished.')) return false;
    newGame(c.code, daily);
    return true;
  }
  var dlg = K.codeDialog({ parse: Hive.parseCode, play: function (code) { playCode(code, null); },
    error: 'That is not a hive code. Use B (Easy) or V (Classic) and a number, like B-01234.' });

  // ---- events ----
  combEl.addEventListener('click', function (e) { var t = e.target.closest('[data-l]'); if (t) add(t.dataset.l); });
  $('del').addEventListener('click', del);
  $('shuffle').addEventListener('click', shuffle);
  $('enter').addEventListener('click', enter);
  $('hints').addEventListener('click', openHints);
  $('reveal').addEventListener('click', reveal);
  $('first').addEventListener('click', firstLetter);
  function setKind(easy) {
    prefs.easy = easy; savePrefs(); render();
    if (!!P.easy !== easy) say('New and Daily now give ' + (easy ? 'Easy' : 'Classic') + ' hives.', 'on');
  }
  $('kind-easy').addEventListener('click', function () { setKind(true); });
  $('kind-classic').addEventListener('click', function () { setKind(false); });
  $('hint-close').addEventListener('click', function () { hide(hintOv); });
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () {
    if (!started() || S.done || window.confirm('Start a new hive? This one counts as not finished.')) newGame(Hive.randomCode(null, prefs.easy));
  });
  $('ov-new').addEventListener('click', function () { newGame(Hive.randomCode(null, prefs.easy)); });
  $('ov-keep').addEventListener('click', function () { hide(overlay); });
  $('ov-share').addEventListener('click', function () {
    K.share('Middle Letter ' + S.code, 'Middle Letter ' + S.code + ': ' + Hive.rank(P, pts()).name + ', ' + pts() + ' points, ' +
      S.found.length + ' of ' + P.answers.length + ' words' + (S.hints ? ', ' + S.hints + ' hints' : '') + '.', S.code);
  });
  $('share').addEventListener('click', function () { K.share('Middle Letter ' + S.code, 'Play Middle Letter ' + S.code + ' with me.', S.code); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(Hive.dailyCode(now, prefs.easy), Hive.dateKey(now)); });
  $('enter-code').addEventListener('click', dlg.open);

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (dlg.shown()) { if (e.key === 'Escape') dlg.close(); return; }
    if (hintOv.classList.contains('show')) { if (e.key === 'Escape') hide(hintOv); return; }
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hide(overlay); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, tag = e.target.tagName;
    if (tag === 'INPUT') return;
    if (S.paused) {
      if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    var handled = true;
    if (/^[a-zA-Z]$/.test(k)) {
      var l = k.toLowerCase();
      if (l === 'p' && P.letters.indexOf('p') < 0) pause();   // P pauses unless it is one of the letters
      else add(l);
    } else if (k === 'Backspace' || k === 'Delete') del();
    else if (k === 'Enter') { if (tag === 'BUTTON' && !typed) handled = false; else enter(); }
    else if (k === ' ') shuffle();
    else if (k === 'Escape') { if (typed) { typed = ''; renderEntry(); } else pause(); }
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  S = load();
  var linked = Hive.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) { build(); if (S.paused) save(); render(); clock.start(); }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newGame(Hive.randomCode(null, prefs.easy));
  } else if (!S) {
    newGame(Hive.randomCode(null, prefs.easy));
  }
})();
