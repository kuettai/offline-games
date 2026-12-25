// Pip Swap screens, part 5 of 5: the hint, the end panel (win, out of moves, Again, Next), and starting the page.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI;
  var E = ui.E, FX = ui.FX, $ = ui.$, vPlay = ui.vPlay, ov = ui.ov, sv = ui.sv, IT = ui.IT;
  function calm() { return ui.calm.apply(this, arguments); }
  function save() { return ui.save.apply(this, arguments); }
  function fmt() { return ui.fmt.apply(this, arguments); }
  function deco() { return ui.deco.apply(this, arguments); }
  function show() { return ui.show.apply(this, arguments); }
  function toMap() { return ui.toMap.apply(this, arguments); }
  function newSeed() { return ui.newSeed.apply(this, arguments); }
  function dailyDef() { return ui.dailyDef.apply(this, arguments); }
  function startLevel() { return ui.startLevel.apply(this, arguments); }
  function resume() { return ui.resume.apply(this, arguments); }
  function begin() { return ui.begin.apply(this, arguments); }
  function leftWords() { return ui.leftWords.apply(this, arguments); }
  function say() { return ui.say.apply(this, arguments); }
  function starTxt() { return ui.starTxt.apply(this, arguments); }
  function buildMap() { return ui.buildMap.apply(this, arguments); }
  function showWorlds() { return ui.showWorlds.apply(this, arguments); }
  function loop() { return ui.loop.apply(this, arguments); }
  function draw() { return ui.draw.apply(this, arguments); }
  // ---- hint ----
  function poke() { stopHint(); if (!ui.busy && ui.S && !ui.S.over) armHint(); }
  function armHint() { clearTimeout(ui.hintTimer); if (!sv.hint || !ui.S || ui.S.over || vPlay.hidden) return; ui.hintTimer = setTimeout(function () { if (ui.busy || ui.S.over || vPlay.hidden) return; ui.hintPair = E.hint(ui.S); draw(); loop(); }, 5000); }
  function stopHint() { clearTimeout(ui.hintTimer); if (ui.hintPair) { ui.hintPair = null; draw(); } }
  function sayHint() {
    if (!ui.S || ui.S.over || ui.busy) return;
    var h = E.hint(ui.S); if (!h) return;
    var a = E.rc(h[0]), b = E.rc(h[1]), dir = h[1] - h[0] === 1 ? 'right' : 'down', cb = E.special(ui.S.p[h[0]]) && E.special(ui.S.p[h[1]]);
    say((cb ? 'A combo is ready! ' : '') + 'Hint: swap the ' + E.pieceName(ui.S.p[h[0]]) + ' at row ' + (a[0] + 1) + ', column ' + (a[1] + 1) + ' ' + dir + ', with the ' + E.pieceName(ui.S.p[h[1]]) + ' at row ' + (b[0] + 1) + ', column ' + (b[1] + 1) + '.');
    ui.hintPair = h; draw(); loop();
  }

  // ---- the end ----
  function recordEnd() {
    var won = ui.S.over === 'won', daily = ui.S.id === 'daily';
    if (won) {
      var bag = daily ? sv.days : sv.best, k = daily ? ui.S.day : ui.S.id, was = bag[k];
      bag[k] = { st: Math.max(ui.S.stars, was ? was.st : 0), sc: Math.max(ui.S.score, was ? was.sc : 0), lf: Math.max(E.starLeft(ui.S), was && was.lf ? was.lf : 0) };
    }
    save();
    if (window.Stats) Stats.record('pipswap', { result: won ? 'win' : 'loss', level: 'chain', score: ui.S.chain, daily: daily && won,
      extra: won ? { stars: ui.S.stars, daily: daily ? 1 : 0, zips: ui.S.finish } : {} });
  }
  function endPanel() {
    if (!ui.S || !ui.S.over || vPlay.hidden) return;
    var won = ui.S.over === 'won', daily = ui.S.id === 'daily', boss = !daily && E.isBoss(ui.S.id), nx = daily ? 0 : E.after(sv, ui.S.id);
    // v1.198.0: a boss win has its own panel (tiers.css .ov-boss): a plum card, a gold ring, the world's bosses beaten
    ov.classList.toggle('ov-boss', boss && won);
    $('ov-title').textContent = won ? (daily ? 'Daily done' : boss ? '\u2605 Boss beaten! ' + ui.def.name : 'Level ' + E.label(ui.S.id) + ' done') : 'Out of moves';
    $('ov-stars').innerHTML = won ? '\u2605\u2605\u2605'.slice(0, ui.S.stars) + '<span class="off">' + '\u2605\u2605\u2605'.slice(ui.S.stars) + '</span>' : '';
    var use = won ? null : IT.panel();
    $('ov-text').innerHTML = won ? 'Goal met with <b>' + ui.S.left + '</b> ' + (ui.S.left === 1 ? 'move' : 'moves') + ' left: ' + ui.S.stars + (ui.S.stars === 1 ? ' star' : ' stars') + '. <b>' + fmt(ui.S.score) + '</b> points.' + (ui.S.bought ? ' Stars count ' + E.starLeft(ui.S) + ': added moves do not count.' : '') :
      (ui.S.why === 'bobbin' ? 'A bobbin ran out. ' : '') + ui.S.goals.filter(function (q) { return E.goalLeft(ui.S, q); }).map(function (q) { var l = E.goalLeft(ui.S, q); return q.t === 'score' ? fmt(l) + ' points to go' : leftWords(q, l) + ' left'; }).join(', ') + (use ? '.' : '. Again is free.');
    var b = daily ? sv.days[ui.S.day] : sv.best[ui.S.id];
    $('ov-sm').textContent = won ? starTxt(ui.S.ml) + '. Best score ' + fmt(b ? b.sc : ui.S.score) + '.' : starTxt(ui.S.ml) + '.' + (!use && !daily && ui.S.why !== 'bobbin' ? ' Get +3 Moves in Pip Farm (Trade).' : '');
    if (won && boss) { var W = E.WORLDS[E.worldOf(ui.S.id)]; $('ov-sm').textContent += ' World ' + (E.worldOf(ui.S.id) + 1) + ': ' + E.worldWon(sv, 0, W.boss) + ' of 2 bosses beaten.'; }
    if (won) IT.button.hidden = true;
    $('ov-next').hidden = !won || daily || !nx;
    $('ov-next').textContent = nx && E.isBoss(nx) ? E.label(nx) : 'Next';
    $('ov-next').dataset.lv = nx || '';
    $('ov-again').className = won || use ? 'btn' : 'btn primary';
    ov.classList.add('show');
    if (won && FX && !calm()) { FX.confetti(); FX.vibrate(30); }
    (use ? IT.button : $('ov-next').hidden ? $('ov-again') : $('ov-next')).focus({ preventScroll: true });
  }
  $('ov-map').addEventListener('click', function () { ov.classList.remove('show'); IT.settle(); ui.S = null; toMap(); });
  $('ov-again').addEventListener('click', function () { ov.classList.remove('show'); IT.settle(); if (ui.S.id === 'daily') { ui.def = dailyDef(ui.S.day); begin(E.start(ui.def, ui.def.seed + (sv.tries++ >>> 0) + 1)); } else { ui.def = E.level(ui.S.id); begin(E.start(ui.def, newSeed())); } });
  $('ov-next').addEventListener('click', function () { ov.classList.remove('show'); startLevel(+$('ov-next').dataset.lv); });
  ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ov.classList.remove('show'); IT.settle(); ui.S = null; toMap(); } });

  // ---- open ----
  if (FX && FX.bind) FX.bind();
  deco();
  buildMap(); showWorlds();
  IT.takeMail();
  // after js/app.js (loaded next) has set up OGBack, so a game that comes back gets its Back
  var go = function () { if (!ui.S) { if (sv.cur) resume(sv.cur); else { show('map'); showWorlds(); } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 0);
  window.__pipswap = { state: function () { return ui.S; }, busy: function () { return ui.busy; }, hint: function () { return ui.hintPair; }, cell: function () { return { cell: ui.cell, ox: ui.ox, oy: ui.oy }; }, save: function () { return sv; } };
  // shared with the other parts
  ui.poke = poke; ui.armHint = armHint; ui.stopHint = stopHint; ui.sayHint = sayHint; ui.recordEnd = recordEnd;
  ui.endPanel = endPanel;
})(window);
