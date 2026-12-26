// Sea Battle screens, part 5 of 5: stats, game over, the cover, pause and privacy, and the start.
(function () {
  'use strict';
  var priv = window.SeaBattleUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var sb = priv.st;
  var $ = priv.$, HOLD_MS = priv.HOLD_MS, P = priv.P, SB = priv.SB, applyStyle = priv.applyStyle, cover = priv.cover,
      coverLine = priv.coverLine, esc = priv.esc, flipDir = priv.flipDir, load = priv.load, mk = priv.mk,
      named = priv.named, newGame = priv.newGame, paint = priv.paint, pauseBtn = priv.pauseBtn,
      pickWeapon = priv.pickWeapon, readSet = priv.readSet, revealBtn = priv.revealBtn, rotate = priv.rotate,
      rvLabel = priv.rvLabel, save = priv.save, sea = priv.sea, setBand = priv.setBand, showBattle = priv.showBattle,
      showChooser = priv.showChooser, showSetup = priv.showSetup, special = priv.special, stage = priv.stage,
      toastEl = priv.toastEl;
  priv.finish = finish; priv.hideCover = hideCover; priv.revealBoth = revealBoth; priv.showCover = showCover;
  priv.showOver = showOver;
  // =================== stats ===================
  function finish() {
    if (sb.rec || sb.st.phase !== 'over') return;
    sb.rec = true;
    var w = sb.st.winner, acc = SB.accuracy(sb.st, w), sank = sb.st.reason === 'sunk';
    var r = { result: 'end', level: sb.st.cfg.fleet, extra: { p1: w === 0 ? 1 : 0, p2: w === 1 ? 1 : 0,
      sinkWins: sank ? 1 : 0, winShots: sank ? sb.st.shots[w].length : 0, resigns: sank ? 0 : 1,
      special: sb.st.cfg.mode === 'special' ? 1 : 0, tiny: sb.st.cfg.fleet === 'tiny' ? 1 : 0, salvo: sb.st.cfg.salvo ? 1 : 0, again: sb.st.cfg.again ? 1 : 0, pity: sb.st.cfg.pity ? 1 : 0 } };
    // Weapon uses this game, both players together (Special mode only).
    if (sb.st.cfg.mode === 'special') SB.WEAPONS.forEach(function (d) { if (d.uses) r.extra[d.id] = (sb.st.used[0][d.id] || 0) + (sb.st.used[1][d.id] || 0); });
    // Defenses this game, both players together: games with them, times one went off, whole attacks
    // it stopped (nullified), and defenses destroyed by fire.
    if (sb.st.cfg.defenses) {
      var all = sb.st.defs[0].concat(sb.st.defs[1]);
      r.extra.defenses = 1;
      r.extra.defTrig = all.filter(function (d) { return d.end === 'stop' || d.end === 'null'; }).length;
      r.extra.defNull = all.filter(function (d) { return d.end === 'null'; }).length;
      r.extra.defShot = all.filter(function (d) { return d.end === 'shot'; }).length;
    }
    // Best accuracy compares single shots only, so Special games do not set it.
    if (acc != null && sank && sb.st.cfg.mode !== 'special') r.score = acc;
    if (window.Stats) Stats.record('seabattle', r);
    save();
  }

  // =================== over ===================
  function showOver(fresh) {
    sb.screen = 'over'; sb.targetSea = sb.ownSea = null;
    var w = sb.st.winner, l = 1 - w;
    setBand(w, 'Game over');
    var how = sb.st.reason === 'sunk'
      ? 'Sank the whole fleet in ' + sb.st.shots[w].length + (special() ? ' squares fired at, ' : ' shots, ') + SB.accuracy(sb.st, w) + '% on target.'
      : P(l) + ' resigned.';
    var used = '';
    if (special()) {
      used = [0, 1].map(function (p) {
        var u = SB.WEAPONS.filter(function (d) { return sb.st.used[p][d.id]; }).map(function (d) { return d.name + ' ' + sb.st.used[p][d.id]; });
        return P(p) + ': ' + (u.length ? u.join(', ') : 'no weapons') + '.';
      }).join(' ');
      used = '<p class="used">Weapons used. ' + esc(used) + '</p>';
    }
    stage.innerHTML = '<div class="win p' + w + '" id="win">' + mk(w, 'mk-big') + '<h2>' + P(w) + ' wins</h2><p>' + esc(how) + '</p>' + used + '</div>' +
      '<div class="act"><button id="show-both" class="btn primary" type="button">Reveal both boards</button>' +
      '<button id="new" class="btn" type="button">New game</button></div>' +
      '<div class="both" id="both" hidden></div>' + record();
    $('show-both').addEventListener('click', revealBoth);
    $('new').addEventListener('click', newGame);
    if (fresh && window.FX) {
      FX.confetti();
      FX.vibrate(30);
      FX.pop($('win').querySelector('.mk'), 0.2);
    }
    $('show-both').focus({ preventScroll: true });
  }
  function revealBoth() {
    var box = $('both');
    box.hidden = false;
    box.innerHTML = '';
    [0, 1].forEach(function (p) {
      var o = 1 - p, f = document.createElement('figure');
      f.className = 'both-sea p' + p;
      var a = SB.accuracy(sb.st, o);
      f.innerHTML = '<figcaption>' + mk(p) + '<b>' + P(p) + '\u2019s fleet</b><span class="muted">' +
        (sb.st.shots[o].length ? P(o) + ' fired ' + sb.st.shots[o].length + ', hit ' + SB.hits(sb.st, o) + ' (' + a + '%)' : 'Not fired at') + '</span></figcaption>';
      var s = sea('view', '');
      f.appendChild(s);
      box.appendChild(f);
      var sunk = named(SB.sunkShips(sb.st, p));
      paint(s, { kind: 'view', ships: named(sb.st.fleets[p]), sunk: sunk, shots: sb.st.shots[o], fleet: sb.st.fleets[p], defs: sb.st.defs[p] });
      s.querySelector('.grid').setAttribute('aria-label', P(p) + '\u2019s fleet, ' + SB.hits(sb.st, o) + ' of ' +
        sb.st.fleets[p].reduce(function (t, x) { return t + x.len; }, 0) + ' ship squares hit');
    });
    $('show-both').hidden = true;
    $('new').classList.add('primary');
    box.scrollIntoView({ block: 'nearest', behavior: window.FX && FX.reduced() ? 'auto' : 'smooth' });
  }
  function record() {
    if (!window.Stats) return '';
    var s = Stats.summary('seabattle'), sm = s.sums || {}, best = null;
    // 5 x 5 Classic keeps its own best (level 'tiny'): a small sea is easier to hit.
    for (var k in s.best) if (k !== 'tiny' && s.best[k].score != null && (best == null || s.best[k].score > best)) best = s.best[k].score;
    var tb = s.best.tiny && s.best.tiny.score != null ? s.best.tiny.score : null;
    var avg = sm.sinkWins ? Math.round(sm.winShots / sm.sinkWins) : null;
    return '<dl class="record"><div><dt>Games</dt><dd>' + s.played + '</dd></div>' +
      '<div><dt>' + mk(0) + 'Player 1 wins</dt><dd>' + (sm.p1 || 0) + '</dd></div>' +
      '<div><dt>' + mk(1) + 'Player 2 wins</dt><dd>' + (sm.p2 || 0) + '</dd></div>' +
      '<div><dt>Average shots to win</dt><dd>' + (avg == null ? '–' : avg) + '</dd></div>' +
      '<div><dt>Best accuracy</dt><dd>' + (best == null ? '–' : best + '%') + '</dd></div>' +
      '<div><dt>Special weapons games</dt><dd>' + (sm.special || 0) + '</dd></div>' +
      '<div><dt>5 × 5 games</dt><dd>' + (sm.tiny || 0) + '</dd></div>' +
      '<div><dt>Best accuracy 5 × 5</dt><dd>' + (tb == null ? '–' : tb + '%') + '</dd></div></dl>';
  }

  // =================== cover ===================
  // kind: 'pass' (hand the phone over) or 'pause'. The cover is for player p; revealing goes to their setup or turn.
  function showCover(p, kind, text) {
    clearTimeout(sb.passTimer);
    if (sb.passing) { sb.passing = false; kind = 'pass'; text = coverLine(sb.st.last); }
    sb.picks = [];
    sb.screen = 'cover';
    sb.cv = { p: p, kind: kind };
    stage.innerHTML = '';                 // no board in the page while covered
    sb.targetSea = sb.ownSea = sb.setupSea = null;
    sb.ghost = null; sb.drag = null; sb.aim = -1;
    toastEl.textContent = '';
    if (window.FX) document.querySelectorAll('.fx-badge').forEach(function (b) { b.remove(); });
    cover.className = 'cover p' + p;
    cover.dataset.p = String(p);
    cover.querySelector('.mk-big').outerHTML = mk(p, 'mk-big');
    var setup = sb.st.phase === 'setup';
    $('cv-title').textContent = kind === 'pause' ? 'Paused' : 'Pass the phone to ' + P(p);
    $('cv-text').textContent = (text || (setup ? P(p) + ' is placing ships.' : P(p) + '\u2019s turn.') + ' The boards are hidden.') +
      (sb.st.phase === 'battle' && sb.st.cfg.pity && SB.movesLeft(sb.st) === 2 && sb.st.turn === p ? ' Pity: ' + P(p) + ' gets 2 shots this turn.' : '');
    rvLabel.textContent = 'I\'m ' + P(p) + ', show my board';
    revealBtn.classList.remove('armed', 'holding');
    $('cv-hint').textContent = 'Press and hold, or tap twice.';
    document.body.classList.add('covered');
    cover.hidden = false;
    sb.shown = true;
    save();
    revealBtn.focus({ preventScroll: true });
  }
  function hideCover() {
    cover.hidden = true;
    document.body.classList.remove('covered');
    sb.shown = false;
    sb.cv = null;
  }
  function reveal() {
    if (!sb.cv) return;
    var p = sb.cv.p;
    hideCover();
    sb.guardUntil = Date.now() + 300;       // the lifting finger must not tap a square
    if (sb.st.phase === 'setup') showSetup(p);
    else if (sb.st.phase === 'battle') showBattle(p);
    else showOver(false);
    window.scrollTo(0, 0);
  }
  // Hold to reveal (a fill runs across the button), or two taps within 2.5 s (keyboard too).
  var holdT = 0, armT = 0;
  revealBtn.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    revealBtn.classList.add('holding');
    clearTimeout(holdT);
    holdT = setTimeout(function () { revealBtn.classList.remove('holding'); reveal(); }, HOLD_MS);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
    revealBtn.addEventListener(t, function () { clearTimeout(holdT); revealBtn.classList.remove('holding'); });
  });
  revealBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  revealBtn.addEventListener('click', function () {
    if (!sb.shown) return;
    if (revealBtn.classList.contains('armed')) { clearTimeout(armT); reveal(); return; }
    revealBtn.classList.add('armed');
    $('cv-hint').textContent = 'Tap again to show ' + P(sb.cv.p) + '\u2019s board.';
    clearTimeout(armT);
    armT = setTimeout(function () {
      revealBtn.classList.remove('armed');
      if (sb.shown) $('cv-hint').textContent = 'Press and hold, or tap twice.';
    }, 2500);
  });

  // ---- pause and privacy ----
  function pause() {
    if (sb.screen === 'setup' || sb.screen === 'battle') showCover(sb.passing ? sb.st.turn : sb.viewer, 'pause');
  }
  pauseBtn.addEventListener('click', pause);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (sb.screen === 'cover') return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (e.key === 'Escape' && document.activeElement && document.activeElement.closest('details[open]')) return;
      e.preventDefault(); pause(); return;
    }
    if ((e.key === 'r' || e.key === 'R') && sb.screen === 'setup') { e.preventDefault(); rotate(); }
    if (sb.screen === 'battle' && special() && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) {
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); flipDir(); return; }
      var ws = SB.armsOf(sb.st, sb.viewer), k = +e.key;
      if (k >= 1 && k <= ws.length) { e.preventDefault(); pickWeapon(ws[k - 1].id); }
    }
  });
  // Hidden (another app, the lock screen, a tab switch, back/forward): cover right away,
  // before the system takes its thumbnail.
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', pause);
  window.addEventListener('pageshow', function (e) { if (e.persisted) pause(); });

  // ---- start ----
  applyStyle();
  if (!load()) sb.st = SB.create(readSet());
  if (sb.st.phase === 'over') { if (!sb.rec) finish(); showOver(false); }
  else if (sb.st.phase === 'setup' && sb.st.turn === 0 && !sb.draft.length) showChooser();
  else showCover(sb.st.turn, 'pause');
})();
