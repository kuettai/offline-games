// Pip Climb screens, part 5: the fight's foe dice strip, its tips, the fight background and fit.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, blockMe = priv.blockMe, cur = priv.cur, dd = priv.dd, esc = priv.esc,
      floatText = priv.floatText, hitMe = priv.hitMe, lH = priv.lH, save = priv.save, say = priv.say,
      shake = priv.shake, wordsOf = priv.wordsOf;
  function renderFight() { return priv.renderFight.apply(this, arguments); }   // in a later part
  function renderHand() { return priv.renderHand.apply(this, arguments); }   // in a later part
  priv.fdList = fdList; priv.fdName = fdName; priv.fdPlace = fdPlace; priv.fdTap = fdTap; priv.fdWords = fdWords;
  priv.fightBg = fightBg; priv.fitFight = fitFight; priv.fitSet = fitSet; priv.overFd = overFd;
  priv.renderFd = renderFd;
  // ---- fight ----
  var INTENT_IC = { hit: 'bite', guard: 'guard', rage: 'up', heal: 'heart', hex: 'hex', call: 'up', fester: 'hex' };
  // ---- foe dice (curse and summon dice): the "On you" strip, its tip, clearing (tap or drop a die on one) ----
  ui.fdTipJ = -1; var kFdJ = -1; ui.sdSel = false;   // sdSel: the Sentry Die is lifted
  var FD_IC = {
    ves: '<path d="M6 1.5 C3 5 2.5 7 2.5 8 a3.5 3.5 0 0 0 7 0 C9.5 7 9 5 6 1.5 Z"/>',
    frost: '<path d="M6 1 V11 M1.7 3.5 L10.3 8.5 M1.7 8.5 L10.3 3.5"/>',
    rust: '<path d="M2 4 L5 2 L7 5 L10 3 M2 9 L5 7 L7 10 L10 8"/>',
    web: '<path d="M6 1 V11 M1 6 H11 M2.5 2.5 L9.5 9.5 M9.5 2.5 L2.5 9.5"/><circle cx="6" cy="6" r="2.6"/>',
    ooze: '<path d="M2 9 C2 5 4 3 6 3 C8 3 10 5 10 9 Z"/>',
    weight: '<path d="M3.5 4 H8.5 L10.5 10.5 H1.5 Z M5 4 a1 1 0 0 1 2 0"/>',
    splint: '<path d="M2.5 9.5 L9.5 2.5 M1.5 8.5 a1.2 1.2 0 1 0 2 2 M8.5 1.5 a1.2 1.2 0 1 1 2 2"/>',
    bomb: '<circle cx="5.5" cy="7.2" r="3.6"/><path d="M8 4.4 L9.6 2.6 M9.6 2.6 l1.2 .3 M9.6 2.6 l.2 -1.2"/>',
    face: '<circle cx="4" cy="5" r=".9" fill="currentColor"/><circle cx="8" cy="5" r=".9" fill="currentColor"/><path d="M3.8 8.3 q2.2 1.4 4.4 0"/>'
  };
  function fdList(s) { return (s && s.fight && s.fight.fd) || []; }
  function fdName(id) { return D.FDICE[id].name; }
  function fdEl(j) { return document.querySelector('#fdice [data-fd="' + j + '"]'); }
  function overFd(x, y) { var el = document.elementFromPoint(x, y), b = el && el.closest && el.closest('[data-fd]'); return b ? +b.dataset.fd : -1; }
  // Where a foe die came from (the move of this fight's foe that brings it), for the tip.
  function fdFrom(f, id) {
    var mv = D.FD_MOVES[f.foe], foe = D.FOES[f.foe];
    if (id === 'mote') return 'Waste Not: a die you left unused.';
    if (id === 'bomb') return 'Planted by the ' + foe.name + '.';
    for (var i in mv) if (mv[i].id === id) return 'From the ' + foe.name + '\u2019s ' + foe.moves[i].name + '.';
    return D.FDICE[id].k === 'summon' ? 'Called by the Goblin Bugler.' : 'From the Foe Dice threat.';
  }
  function fdTipHtml(s, o) {
    var x = D.FDICE[o.id], f = s.fight, mg = !!f.hands;
    var how = o.id === 'weight' ? (o.hit ? 'One more die: die \u2265 its number clears it. Lower: it drops by your die.' : 'The first die only chips it (by your die, 1 at least). A 2nd die can clear it.')
      : o.id === 'splint' ? 'Any one die clears it, but you roll 1 die fewer next turn.'
      : o.id === 'bomb' ? (o.damp ? 'A Damp Bomb: it never blows. Leave it, or clear it with a 1 to free its slot.' : 'Needs a die of exactly ' + o.v + '. It blows in ' + o.t + (o.t === 1 ? ' turn' : ' turns') + ' (end of your turn): ' + D.FDT.bombX * o.v + ', past your block.')
      : (x.k === 'summon' ? 'Kill it: drop a die \u2265 its number. Lower dice chip it down.' : 'Drop a die on it. Die \u2265 its number: gone. Lower: it drops by your die.');
    // v1.137.2 icon lines for what it does and how it clears (the long text for a screen reader and in the title)
    var hw = o.id === 'weight' ? (o.hit ? 'One more die: \u2265 its number clears it \u00b7 lower: it drops by your die' : 'First die only chips it (by your die, min 1) \u00b7 a 2nd die can clear it')
      : o.id === 'splint' ? 'Any die clears it \u00b7 next turn: roll 1 die fewer'
      : o.id === 'bomb' ? (o.damp ? 'Damp: never blows \u00b7 a 1 clears it (frees its slot)' : 'Only exactly ' + o.v + ' clears it \u00b7 blows in ' + o.t + ' {turns}: ' + D.FDT.bombX * o.v + ' {fist} past {shield}')
      : (x.k === 'summon' ? 'A die \u2265 its number kills it \u00b7 lower chips it' : 'A die \u2265 its number: gone \u00b7 lower: it drops by your die');
    return '<h3>' + esc(x.name) + ' ' + o.v + ' <small class="' + (x.k === 'summon' ? 's' : '') + '">' + (x.k === 'curse' ? 'Curse die' : x.k === 'bomb' ? 'Foe die' : 'Summon die') + ' \u00b7 d' + x.sz + '</small></h3>' +
      '<p class="fd-from">' + esc(fdFrom(f, o.id)) + '</p><p>' + (lH(wordsOf(x.text), x.text, { any: 1 }) || esc(x.text)) + '</p><p>' + (lH(hw, how) || esc(how)) + (mg ? ' The Magician: mark one zone to clear it before Play (its top die counts; that zone plays at half).' + (o.id === 'web' ? ' Cobweb locks one of your 10 dice instead.' : o.id === 'bomb' ? ' A Time Bomb: a die of exactly its number in that zone.' : o.id === 'splint' ? ' Bone Splinter locks a die next turn instead.' : '') : '') + '</p>' +
      '<p class="fd-from">It never re-rolls. ' + (x.k === 'summon' ? 'It falls with the foe.' : x.k === 'bomb' ? 'Gone at the end of the fight; it stays when a level 3 boss gets up.' : 'Gone at the end of the fight.') + (D.has(s, 'lancet') ? ' Lancet: your first die on a foe die each turn counts 2 more.' : '') + '</p>';
  }
  function renderFd() {
    var s = cur(), f = s && s.fight, list = fdList(s), w = $('fdwrap'), tip = $('fd-tip');
    if (!w) return;
    w.hidden = !list.length || !f;
    // v1.78.0: in the sticky dice row (above your dice, always in view); the Magician: above the hand.
    var home = f && f.hands ? $('hand') : $('trayrow');
    if (f && f.hands) { if (w.nextElementSibling !== home) home.parentNode.insertBefore(w, home); } else if (home.firstElementChild !== w) home.insertBefore(w, home.firstChild);
    $('trayrow').classList.toggle('has-fd', !w.hidden && !(f && f.hands));
    if (w.hidden) { tip.hidden = true; ui.fdTipJ = -1; kFdJ = -1; return; }
    if (ui.fdTipJ >= list.length) ui.fdTipJ = -1;
    var lift = !f.hands && ui.sel >= 0 ? ui.sel : -1;
    $('fdice').innerHTML = '<small>On you</small>' + list.map(function (o, j) {
      var x = D.FDICE[o.id], lf = ui.sdSel ? D.SD : lift, can = lf !== -2 && (ui.sdSel || lift >= 0) && !D.cantFd(s, lf, j), kt = f.hands && f.kt && f.ktj === j && f.hn < 2;
      return '<button type="button" class="fdie ' + x.k + (o.damp ? ' damp' : '') + (ui.fdTipJ === j || kFdJ === j || kt ? ' target' : '') + (can ? ' can' : '') + '" data-fd="' + j + '" aria-pressed="' + (ui.fdTipJ === j || kFdJ === j || !!kt) + '" aria-label="' +
        esc(x.name + ' ' + o.v + ', ' + (x.k === 'curse' ? 'a curse die' : x.k === 'bomb' ? (o.damp ? 'a Damp Bomb, it never blows' : 'blows in ' + o.t) : 'a summon die') + '. ' + x.text + (can ? ' Tap to drop your ' + (ui.sdSel ? s.fight.sd.v : s.fight.dice[lift].v) + ' on it.' : '')) + '">' +
        '<span class="ic" aria-hidden="true"><svg viewBox="0 0 12 12">' + FD_IC[x.k === 'summon' ? 'face' : o.id] + '</svg></span><b>' + o.v + '</b><span class="sz" aria-hidden="true">d' + x.sz + '</span>' +
        (o.id === 'bomb' ? '<span class="bt" aria-hidden="true">' + (o.damp ? '\u2013' : o.t) + '</span>' : '') + '</button>';
    }).join('');
    tip.hidden = ui.fdTipJ < 0;
    if (ui.fdTipJ >= 0) tip.innerHTML = fdTipHtml(s, list[ui.fdTipJ]);
  }
  // A tap on foe die j: with a die lifted, drop it there; the Magician picks it, then a hand die; else its tip.
  function fdTap(j) {
    var s = cur(), f = s && s.fight;
    if (!f || ui.T || PF.busy()) return;
    var o = f.fd && f.fd[j];
    if (!o) return;
    if (ui.rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (ui.sdSel) { fdPlace(D.SD, j); return; }   // the Sentry Die
    if (f.hands) {   // v1.82.0: with a zone marked to clear, a tap aims it at this foe die; else its tip
      if (f.kt && f.hn < 2 && f.ktj !== j) { D.kTrade(s, f.kt, j); save(); renderHand(); renderFd(); say('Zone ' + f.kt + ' clears the ' + fdName(o.id) + ' ' + o.v + ' now.'); return; }
      ui.fdTipJ = ui.fdTipJ === j ? -1 : j; renderFd();
      if (ui.fdTipJ >= 0 && f.hn < 2 && !f.kt) say(fdName(o.id) + ' ' + o.v + ': tap Clear a foe die on a zone to go for it. That zone plays at half.');
      return;
    }
    if (ui.sel >= 0) { fdPlace(ui.sel, j); return; }
    ui.fdTipJ = ui.fdTipJ === j ? -1 : j;
    renderFd();
    if (ui.fdTipJ >= 0) say(fdName(o.id) + ' ' + o.v + ': lift a die, then tap the foe die to clear it.');
  }
  // Die d onto foe die j.
  function fdPlace(d, j) {
    var s = cur(), f = s.fight, o = f.fd && f.fd[j], tile = fdEl(j);
    if (!o) return;
    var rect = tile && tile.getBoundingClientRect(), html = tile && tile.outerHTML, dv = d === D.SD ? f.sd && f.sd.v : f.dice[d] && f.dice[d].v;
    var r = D.fdHit(s, d, j);
    if (!r.ok) { say(r.msg, 'spot'); shake(tile); return; }
    ui.sel = -1; ui.sdSel = false; ui.kMode = null; kFdJ = -1; ui.fdTipJ = -1;
    var words = [], last = r.ev[r.ev.length - 1];
    r.ev.forEach(function (e) {
      if (e.k === 'lancet') words.push('Lancet: your ' + dv + ' counts ' + (dv + e.n) + '.');
      else if (e.k === 'fdclear') words.push((e.sd ? 'Sentry Die: ' : '') + fdName(e.id) + ' is gone.' + (e.id === 'bomb' ? ' Defused.' : '') + (e.id === 'frost' ? ' Your die is back up.' : e.id === 'splint' ? ' You roll 1 die fewer next turn.' : ''));
      else if (e.k === 'fdblock') words.push('Clean Hands: ' + (s.fight.aura != null ? 'Aura +' : 'block +') + e.n + '.');
      else if (e.k === 'fdchip') words.push(fdName(e.id) + ' ' + e.from + ', your ' + e.n + ': it drops to ' + e.to + '.' + (e.id === 'weight' && e.from <= e.n ? ' One more die clears it.' : ''));
    });
    save();
    renderFight();
    if (last.k === 'fdclear') PF.fdGone(rect, html);
    else PF.fdTick(fdEl(j), e2t(last), 'fdtag', 0);
    if (s.fight && s.fight.hands) renderHand();
    var left = !s.fight.hands && s.fight.dice.some(function (x, i) { return x.on < 0 && (s.gear.some(function (g, k) { return !D.why(s, i, k); }) || (fdList(s).length && !D.cantFd(s, i, 0))); });
    say(words.join(' ') + (s.fight.hands || left ? '' : ' Nothing else fits: End turn.'));
  }
  function e2t(e) { return e.from + ' \u2192 ' + e.to; }
  // The foe turn's foe dice events: words, and a step each for the fight effects (dice-fx.js).
  function fdWords(e, foe, words, fx) {
    var nm = D.FDICE[e.id] ? fdName(e.id) : '';
    var at = function (fn) { fx.push(fn); };
    if (e.k === 'fdnew' && e.id === 'bomb') { words.push(e.damp ? 'A Damp Bomb (1) is on you: it never blows.' : 'A Time Bomb ' + e.n + ' is on you: it blows in ' + e.t + ' turns. Clear it with an exact ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), 'New', 'fdtag', 0); }); }
    else if (e.k === 'fdnew') { words.push((D.FDICE[e.id].k === 'summon' ? 'A ' + nm + ' ' + e.n + ' joins the fight.' : 'A ' + nm + ' ' + e.n + ' is on you.')); at(function () { PF.fdTick(fdEl(e.j), 'New', 'fdtag', 0); }); }
    else if (e.k === 'fdup') words.push('No room for the ' + fdName(e.from) + ': your ' + nm + ' goes up to ' + e.n + '.');
    else if (e.k === 'fdfull') words.push('No room for the ' + nm + '.');
    else if (e.k === 'fdstop') words.push((e.by === 'clean' ? 'Clean Hands' : 'Catch Knot') + ': no ' + nm + '.');
    else if (e.k === 'fdtick' && e.id === 'ves') { words.push('Vesicle: \u2212' + e.n + ' health.'); at(function () { if (window.WFX) WFX.run('poison', { at: 'me' }); PF.fdTick(fdEl(e.j), '\u22121', 'hurt small', 0); hitMe(e.n, 120); }); }
    else if (e.k === 'fdtick' && e.id === 'leech') { words.push('Leech: ' + foe + ' heals ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), '+' + e.n, 'heal small', 0); if (e.n) floatText($('foe-art'), '+' + e.n, 'heal', 120); }); }
    else if (e.k === 'fdtick' && e.id === 'imp') { words.push('Gravel Imp: ' + foe + ' Guard +' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), '+' + e.n + ' guard', 'fdtag', 0); }); }
    else if (e.k === 'fdsplit') { words.push('The Ooze splits: two ' + e.n + 's.'); at(function () { PF.fdTick(fdEl(e.j), 'Split', 'fdtag', 0); }); }
    else if (e.k === 'fdgrow') { words.push('Skull Pup grows to ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), '+1', 'fdtag', 0); }); }
    else if (e.k === 'fdbite') {
      words.push(e.dodged ? nm + ' misses.' : nm + ' bites ' + (e.n + e.blocked) + ': ' + (e.blocked ? 'you block ' + e.blocked + (e.n ? ', you lose ' + e.n + '.' : '.') : 'you lose ' + e.n + '.'));
      var hs = function () { if (e.blocked) blockMe(e.blocked, 0); if (e.n) hitMe(e.n, e.blocked ? 300 : 0); };
      if (!e.dodged) at(hs);
    }
    else if (e.k === 'fdcall') words.push('The Goblin Bugler calls a ' + fdName(e.call) + '.');
    else if (e.k === 'fdfester') words.push(e.dice ? 'Fester: your curse dice +' + e.n + '.' : 'Fester: no curse die to grow.');
    else if (e.k === 'fdnorev') words.push('Nothing to bring back.');
    else if (e.k === 'fdcount') at(function () { PF.fdTick(fdEl(e.j), e.t + ' left', 'fdtag', 0); });
    else if (e.k === 'fdboom') { words.push('The Time Bomb ' + e.v + ' blows: \u2212' + e.n + ' health.'); at(function () { if (window.WFX) WFX.run('bomb', { at: 'me' }); hitMe(e.n, 200); }); }   // v1.345.0 its bomb lobs at you (ui/wfx.js), the hit at its boom
    else if (e.k === 'fdbombfull') words.push('No room for a 3rd bomb: ' + foe + ' Guard +' + e.n + '.');
    else if (e.k === 'fdtick' && e.id === 'mote') { words.push('Mote: ' + foe + ' Guard +' + e.n + (e.heal ? ', heals ' + e.heal : '') + '.'); at(function () { PF.fdTick(fdEl(e.j), '+1', 'fdtag', 0); }); }
    else if (e.k === 'fdrevive') { words.push(foe + ' brings back the ' + nm + ' ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), 'Back', 'fdtag', 0); }); }
  }


  // v1.166.0 the fight backdrop (fight-bg.js): the floor's place behind the foe row; built again only when the floor,
  // the boss look or the row's size changes (PCBack.paint keeps a key).
  function fightBg(s, foe) {
    if (!window.PCBack) return;
    var row = document.querySelector('#fight .foe');
    if (row && !row.clientWidth) { requestAnimationFrame(function () { if (row.clientWidth && cur() && cur().fight) fightBg(cur(), D.FOES[cur().fight.foe]); }); return; }   // drawn before the screen shows
    PCBack.paint(document.querySelector('#fight .foe'), ui.T ? 1 : Math.max(1, Math.min(4, s.floor || 1)), { boss: !ui.T && !!foe.boss, seed: s.floor || 1 });
  }
  // v1.168.2 fight fit (offline-apps-design/pip-layout): the fight never scrolls the page. Too tall: 1 tighter cards,
  // 2 card rows (the slot left, the name and words right; CSS only, the same card), 3 a tighter head (You and your bar on one line, smaller hint). Only steps up within a fight; a resize or leaving the fight starts at 0.
  var fitLv = 0;
  function fitSet(n) {
    if (n === fitLv) return;
    fitLv = n;
    for (var k = 1; k <= 3; k++) dd.classList.toggle('fit' + k, n >= k);
  }
  function fitTall() { return document.documentElement.scrollHeight > window.innerHeight + 1; }
  function fitFight() {
    if (dd.dataset.screen !== 'fight' || dd.classList.contains('paused')) return;
    while (fitLv < 3 && fitTall()) fitSet(fitLv + 1);
  }
  // A hint or a card line that grows after a render (a long tip, a quest line) is caught here too.
  if (window.ResizeObserver) { var fitRO = new ResizeObserver(function () { fitFight(); }); fitRO.observe($('fight')); fitRO.observe($('trayrow')); }
  window.addEventListener('resize', function () { var s = cur(); if (s && s.fight && $('fight').classList.contains('on')) { fightBg(s, D.FOES[s.fight.foe]); fitSet(0); fitFight(); } });

  priv.INTENT_IC = INTENT_IC;
})();
