// Pip Climb screens, part 6: drawing the fight: foe, gear cards, the dice tray, aim, Sly and Flip.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, INTENT_IC = priv.INTENT_IC, b3Chips = priv.b3Chips, bH = priv.bH, brief = priv.brief,
      cur = priv.cur, esc = priv.esc, face = priv.face, fdList = priv.fdList, fightBg = priv.fightBg,
      fitFight = priv.fitFight, foeMarks = priv.foeMarks, fxOn = priv.fxOn, ic = priv.ic, iconsOn = priv.iconsOn,
      lH = priv.lH, lb = priv.lb, pips = priv.pips, renderFd = priv.renderFd, renderMe = priv.renderMe,
      renderStatus = priv.renderStatus, save = priv.save, say = priv.say, shake = priv.shake, shortOn = priv.shortOn,
      still = priv.still, triCls = priv.triCls, triFace = priv.triFace, tyMark = priv.tyMark, tyStrip = priv.tyStrip,
      useRow = priv.useRow, wH = priv.wH;
  function firstDie() { return priv.firstDie.apply(this, arguments); }   // in a later part
  function renderHand() { return priv.renderHand.apply(this, arguments); }   // in a later part
  function trackFoe() { return priv.trackFoe.apply(this, arguments); }   // in a later part
  priv.armsAuto = armsAuto; priv.armsCur = armsCur; priv.armsGo = armsGo; priv.notchChip = notchChip;
  priv.renderFight = renderFight; priv.renderGear = renderGear; priv.renderTray = renderTray; priv.sdHtml = sdHtml;
  priv.tapAim = tapAim; priv.tapFlip = tapFlip; priv.tapSd = tapSd; priv.tapSly = tapSly;
  priv.useRefresh = useRefresh;
  function renderFight() {
    var s = cur(), f = s.fight, foe = D.FOES[f.foe];
    var art = $('foe-art');
    PF.apply();
    if (art.dataset.foe !== f.foe) { art.dataset.foe = f.foe; art.setAttribute('aria-label', foe.name); if (window.DiceArt) DiceArt.foe(art, f.foe); }
    fightBg(s, foe);
    $('foe-name').textContent = foe.name;
    $('foe-marks').innerHTML = foeMarks(f);
    $('foe-where').innerHTML = ui.T ? 'Practice' : foe.boss ? 'Boss' : f.elite ? '<span class="tag">Elite</span> Floor ' + s.floor : 'Floor ' + s.floor;
    art.classList.toggle('elite', !!f.elite);
    $('foe-hpbar').style.width = (100 * f.hp / f.max) + '%';
    $('foe-lag').style.width = (100 * f.hp / f.max) + '%';
    var cut = $('foe-cut'), dealt = f.turnHp - f.hp;
    cut.hidden = dealt <= 0;
    cut.style.left = (100 * f.hp / f.max) + '%';
    cut.style.width = (100 * Math.max(0, dealt) / f.max) + '%';
    $('foe-hp').innerHTML = '<b>' + f.hp + '</b> / ' + f.max + (dealt > 0 ? ' <span class="minus">\u2212' + dealt + '</span>' : '');
    // v1.75.0: the foe's block now (its Guard) is drawn on its bar with a shield + number by its health (the Guard
    // chip is gone; the shield mark by its name is the Guard trait: block back each turn).
    var fb = $('foe-blk'), fk = $('foe-bk');
    fb.hidden = fk.hidden = !(f.block > 0);
    if (f.block > 0) {
      fb.style.width = (100 * Math.min(f.block, f.hp) / f.max) + '%';
      fk.innerHTML = ic('shield') + f.block;
      fk.setAttribute('aria-label', 'Guard ' + f.block + ': your hits break it first');
      fk.title = 'Guard ' + f.block + ': your hits break it first';
    }
    trackFoe(s, f);
    $('foe-fx').innerHTML = (f.burn ? '<span' + lb('s:Burn') + ' class="fx-chip burn">Burn ' + f.burn + '</span>' : '') +
      (f.corrode ? '<span' + lb('s:Corrode') + ' class="fx-chip corrode" title="Corrode: +' + f.corrode + ' on every hit it takes, drops ' + D.CORRODE_FADE + ' a turn" aria-label="Corrode ' + f.corrode + ': each hit it takes deals ' + f.corrode + ' more">' + ic('corrode') + 'Corrode ' + f.corrode + '</span>' : '') +
      (f.fweak ? '<span' + lb('s:Dazed') + ' class="fx-chip fweak" title="Dazed ' + f.fweak + ': its hits deal ' + D.FOE_WEAK + '% less for ' + f.fweak + (f.fweak === 1 ? ' move' : ' moves') + '" aria-label="Foe Dazed ' + f.fweak + ': its hits deal ' + D.FOE_WEAK + '% less for ' + f.fweak + (f.fweak === 1 ? ' move' : ' moves') + '">' + ic('weak') + 'Dazed ' + f.fweak + ' <small>\u2212' + D.FOE_WEAK + '%</small></span>' : '') +   // v1.92.0 foe Weak: 30% a hit
      (f.drk ? (function () { var k = D.drinkSplit(f.drk.x); return '<span' + lb('s:drink') + ' class="fx-chip drink" title="Drink: your damage this turn splits" aria-label="Drink: ' + f.drk.x + ' damage so far splits: ' + k.back + ' back at you, it heals ' + k.heal + ', blocks ' + k.guard + ', ' + k.through + ' gets through. Each third ' + D.FDT.drinkCap + ' at most.">' + ic('heart') + 'Drink ' + f.drk.x + ' \u2192 ' + k.back + '/' + k.heal + '/' + k.guard + (k.through ? ' +' + k.through : '') + '</span>'; })() : '') +   // foe dice round 2
      (f.pin ? '<span' + lb('s:burr') + ' class="fx-chip fweak" title="Burr: its next attack hits once fewer" aria-label="Burr Arrow: its next attack hits once fewer">Burr</span>' : '') +
      (f.taunt ? '<span' + lb('s:Taunted') + ' class="fx-chip taunt" aria-label="Taunted: its next move is an attack">' + ic('taunt') + 'Taunted</span>' : '') +
      b3Chips(s, f) +
      (f.chill ? '<span' + lb('s:Chill') + ' class="fx-chip chill" title="Chill: each attack uses 1: a hit fewer, or 2 less" aria-label="Chill ' + f.chill + ' of ' + D.chillMax(s) + ': each of its attacks uses 1 and hits once fewer, or a single hit deals 2 less">' + ic('chill') + 'Chill ' + f.chill + '</span>' : '');
    var it = D.intent(f), iel = $('intent');
    iel.classList.toggle('calm', !!it.stun || it.k === 'guard');
    $('intent-ic').setAttribute('href', '#i-' + (it.stun ? 'net' : INTENT_IC[it.k]));
    var dg = f.dodge && it.k === 'hit' && !it.stun, nt = 'Next: ' + D.intentText(f) + (dg ? ' (you dodge it)' : ''), ns = D.intentShort(f);
    var nh = ns && lH('Next: ' + ns + (dg ? ' ({dodge})' : ''), nt);   // v1.137.2 icon line ('Next: 3 {fist} ×2'); a tap says it long
    if (nh) $('intent-t').innerHTML = nh; else $('intent-t').textContent = nt;
    iel.dataset.long = nh ? nt : '';
    var spy = !ui.T && D.has(s, 'spyglass');
    $('intent-then').hidden = !spy;
    if (spy) $('intent-then').textContent = 'Spyglass, then: ' + D.intentAfterText(f);
    renderMe('fight');
    var tk = $('tut-key');   // v1.153.0 the icon key, in the practice fight only
    tk.hidden = !ui.T || !iconsOn() || !window.DiceIcons;
    if (!tk.hidden && !tk.firstChild) tk.innerHTML = '<b>Card icons:</b> ' + [['v', 'your die'], ['fist', 'damage'], ['shield', 'block'], ['heart', 'health']].map(function (x) { return '<span class="tk">' + DiceIcons.html('{' + x[0] + '}') + ' ' + x[1] + '</span>'; }).join(' ');
    var kh = !!f.hands;   // v1.70.0 the Magician: the hand, not gear and a tray
    $('gear').hidden = kh; $('trayrow').hidden = kh; $('hand').hidden = !kh;
    // v1.153.0 the hint sits in the sticky dice row; the Magician has no dice row, so it goes above the hand.
    var mg = $('msg'), mh = kh ? $('hand') : $('trayrow');
    if (kh ? mg.nextElementSibling !== mh : mg.parentNode !== mh) { if (kh) mh.parentNode.insertBefore(mg, mh); else mh.insertBefore(mg, $('tray')); }
    if (kh) renderHand(); else { renderGear(); renderTray(); }
    renderFd();
    renderStatus(s);
    fitFight();
  }
  // The re-roll button and, in re-roll mode, End turn as "Roll N".
  function renderReroll() {
    var s = cur(), f = s.fight, b = $('reroll'), end = $('end'), step = ui.T ? ui.TUT[ui.tutStep] : null;
    if (!f) return;
    // v1.33.0 All to Well (the Mage): shown while the well can take a die.
    $('allwell').hidden = !!ui.T || s.cls !== 'mage' || !!ui.rr || !D.canAllWell(s);
    if ((ui.T && !ui.tutRolled) || D.isArms(s)) { b.hidden = true; return; }   // v1.94.0 the Armsmaster: no re-roll
    b.hidden = false;
    b.classList.toggle('tut-on', !!(step && step.need === 'reroll' && !ui.rr));
    if (ui.rr) {
      b.innerHTML = 'Cancel';
      b.disabled = false;
      end.textContent = ui.rr.length ? 'Roll ' + ui.rr.length : 'Pick dice';
      end.disabled = !ui.rr.length;
      end.classList.toggle('tut-on', !!(step && step.need === 'reroll' && ui.rr.length === 2));
    } else {
      var rn = f.rrLeft + (f.trr || 0);   // v1.29.0: + the tree's Lucky Roll
      b.innerHTML = ic('reroll') + 'Re-roll <b>' + rn + '</b>';
      b.disabled = !D.canReroll(s);
      b.setAttribute('aria-label', 'Re-roll dice, ' + rn + ' left this fight');
      end.disabled = false;
      if (!ui.T) end.classList.toggle('tut-on', !D.canAct(s));   // v1.30.1: nothing else to do: End turn is lit
    }
  }

  // v1.108.0 the Armsmaster's paged board: one page a box (Swords, Bows, Shields, Spells), its 4 forms 2 x 2. A big Left and
  // Right (wrap) and a strip of 4 tabs (tap to jump) change the page; it only changes what you see. A new turn stays on the
  // page; a placed value goes on to the next page that still has a move (armsNext). Reduced motion: the page changes at once.
  var ARMS_PG = ['Swords', 'Bows', 'Shields', 'Spells'];
  ui.armsPage = 0; var armsPageF = null, armsSlide = 0;
  function armsCur(s) { if (armsPageF !== s.fight) { armsPageF = s.fight; ui.armsPage = 0; } return ui.armsPage; }
  // A page with a move this turn: its box has no value yet and a value left fits one of its forms.
  function armsLive(s, bx) {
    if (D.armsBoxUsed(s, bx)) return false;
    return D.armsForms(s, bx).some(function (c) { return s.fight.dice.some(function (x, i) { return x.on < 0 && !D.why(s, i, c); }); });
  }
  function armsNext(s) {
    for (var k = 1; k < 4; k++) { var bx = (ui.armsPage + k) % 4; if (armsLive(s, bx)) return bx; }
    return ui.armsPage;
  }
  function armsGo(bx, dir) {
    var s = cur(); if (!s || !s.fight) return;
    armsCur(s);
    bx = (bx + 4) % 4;
    if (bx === ui.armsPage) return;
    armsSlide = still() ? 0 : dir || (bx > ui.armsPage ? 1 : -1);
    ui.armsPage = bx;
    renderGear();
    armsSlide = 0;
    var lv = $('apage-live'); if (lv) lv.textContent = armsTitle(s, bx);
  }
  function armsAuto(s) {
    var nx = armsNext(s), f = s.fight, at = ui.armsPage;
    if (nx === at) return;
    if (still()) { armsGo(nx, 1); return; }
    setTimeout(function () { if (ui.S === s && s.fight === f && s.phase === 'fight' && ui.armsPage === at) armsGo(nx, 1); }, Math.round(420 * PF.k()));
  }
  function armsTitle(s, bx) { return ARMS_PG[bx] + ', page ' + (bx + 1) + ' of 4, ' + (4 - D.armsLeft(s, bx)) + ' of 4 used'; }
  // The bar (big Left, the page name, big Right) and the strip (each page: the value placed there this turn, its cycle dots).
  function armsHead(s) {
    var f = s.fight, pg = ui.armsPage, l = (pg + 3) % 4, r = (pg + 1) % 4, k = D.cardCls(s.gear[D.armsForms(s, pg)[0]].id);
    var bic = function (bx) { var g = s.gear[D.armsForms(s, bx)[0]]; return ic(D.card(g).icon, D.cardCls(g.id)); };
    var h = '<div class="apbar"><button type="button" class="abig l" data-ap="' + l + '" data-ad="-1" aria-label="' + esc('Left: the ' + ARMS_PG[l] + ' page') + '"><span class="ar" aria-hidden="true">\u2039</span>' + D.ARMS_BOXN[l] + '</button>' +
      '<div class="aptitle k-' + k + '"><b>' + bic(pg) + ARMS_PG[pg] + '</b><small>Page ' + (pg + 1) + '/4 \u00b7 ' + (4 - D.armsLeft(s, pg)) + ' of 4 used</small></div>' +
      '<button type="button" class="abig r" data-ap="' + r + '" data-ad="1" aria-label="' + esc('Right: the ' + ARMS_PG[r] + ' page') + '">' + D.ARMS_BOXN[r] + '<span class="ar" aria-hidden="true">\u203a</span></button></div><div class="astrip">';
    for (var bx = 0; bx < 4; bx++) {
      var fs = D.armsForms(s, bx), on = null;
      f.dice.forEach(function (x) { if (x.on >= 0 && fs.indexOf(x.on) >= 0) on = x; });
      var pips = fs.map(function (c) { return '<i' + (D.armsUsed(s, c) ? ' class="used"' : '') + '></i>'; }).join(''), nu = 4 - D.armsLeft(s, bx);
      h += '<button type="button" class="atab' + (bx === pg ? ' on' : '') + (on ? ' full' : '') + '" data-ap="' + bx + '"' + (bx === pg ? ' aria-current="page"' : '') +
        ' aria-label="' + esc(ARMS_PG[bx] + ' page: ' + (on ? 'a ' + on.v + ' placed this turn' : 'no value this turn') + ', ' + nu + ' of 4 used this cycle') + '">' +
        '<span class="tn">' + bic(bx) + D.ARMS_BOXN[bx] + '</span><span class="tv">' + (on ? '<span class="die' + triCls(s, on) + '">' + face(on.v, s, on) + '</span>' : '<i class="empty"></i>') + '</span>' +
        '<span class="apips" aria-hidden="true">' + pips + '</span></button>';
    }
    return h + '</div>';
  }
  function renderGear() {
    if (cur().fight && cur().fight.hands) return;   // v1.70.0 the Magician has no gear
    var s = cur(), f = s.fight, h = '', am = D.isArms(s);
    var step = ui.T ? ui.TUT[ui.tutStep] : null;
    if (am) h = armsHead(s) + '<div class="apage' + (armsSlide ? ' sl' + (armsSlide > 0 ? 'r' : 'l') : '') + '">';
    (am ? D.armsForms(s, armsCur(s)) : D.gearOrder(s)).forEach(function (c) {
      var g = s.gear[c], cd = D.card(g, s), uses = f.uses[c] || 0, rest = D.coolLeft(f, c), spent = (cd.once && f.spent[c]) || uses >= cd.per || rest > 0;
      var on = null, ons = [];
      f.dice.forEach(function (x) { if (x.on === c) { on = x; ons.push(x); } });
      // v1.26.0: a thrown Long Sword is back in a few turns (back); the turn it is thrown it says what it did.
      var frozen = f.frozen === c, back = D.thrownLeft(f, c), thrown = back > 0, justThrown = thrown && back >= D.throwBack(s, c);
      var aUsed = am && !on && D.armsUsed(s, c), aBox = am && !on && !aUsed && D.armsBoxUsed(s, g.box);   // v1.94.0: used this cycle / the box has a value this turn (v1.108.0: not the form holding it)
      if (am) { spent = aUsed || aBox; cd = Object.assign({}, cd, { name: D.armsName(g), text: g.t && D.ARMS_UP[g.id] ? D.ARMS_UP[g.id][g.t - 1] : (D.ARMS_TEXT[g.id] || cd.text) + (g.t ? ' \u00b7 ' + D.temperLine(g.id, g.t) : '') }); }   // v1.134.0: a tempered form's own text
      var cls = 'eq k-' + cd.kind + ' ty-' + cd.types.join(' ty-') + (spent ? ' spent' : '') + (frozen ? ' frozen' : '') + (thrown ? ' thrown' : '') + (aUsed ? ' aused' : '');
      if (cd.name.length >= 11) cls += ' mk-r';   // v1.25.0: a long name puts its type mark under the need box
      // v1.26.0 Mage: a spell is cast with a tap (grey with the reason when you cannot).
      var noCast = cd.spell ? D.cantCast(s, c) : '';
      if (cd.spell) { cls += ' spell' + (noCast ? ' nomana' : ''); spent = false; }
      if (cd.well) cls += ' well';
      // v1.58.0 Druid: the Grove card (pips, its rest, the Owl) and the cards that hold a boost.
      var grv = cd.grove && f.grove != null, rl = grv ? D.restLeft(f) : 0, bo = f.boost && f.boost[c] > 0;
      if (grv) cls += ' grove' + (rl ? ' resting spent' : '') + (f.owl ? ' owlon spent' : '');
      if (bo) cls += ' boosted';
      // v1.153.0 a screen reader hears what the eye sees: fits / does not fit the lifted die (review rank 11)
      var nofit = ui.sel >= 0 && D.why(s, ui.sel, c), fitT = ui.sel >= 0 ? (nofit ? ', does not fit the ' + f.dice[ui.sel].v + ': ' + String(nofit).replace(/\.$/, '') : ', fits the ' + f.dice[ui.sel].v) : '';
      if (ui.sel >= 0) cls += nofit ? ' nofit' : ' target';
      var pv = ui.sel >= 0 && !ui.T ? D.preview(s, ui.sel, c) : cd.spell && !noCast && ui.sel < 0 ? D.castPreview(s, c) : '';
      // v1.75.0 Shift Step: say which of its two it does now.
      if (g.id === 'shiftstep' && ui.sel >= 0 && !ui.T && f.grove != null && !D.why(s, ui.sel, c)) pv = D.restLeft(f) ? 'Ends the rest: the Grove opens now' : 'Grove +' + (4 + cd.add);
      if (cd.spell && pv === cd.text) pv = '';   // only when it says more than the card (Weak, Blood Price, a kill...)
      if (step && step.card === g.id && ui.tutRolled) cls += ' tut-on';
      var slot;
      if (g.id === 'cleaver' || g.id === 'split') {
        var kids = f.dice.filter(function (x) { return x.from != null && on && f.dice[x.from] === on; });
        slot = '<div class="slot two">' + (kids.length ? kids.map(function (x) { return '<span class="v">' + x.v + '</span>'; }).join('') : '<span>?</span><span>?</span>') + '</div>';
      } else if (cd.many) {
        // Long Bow (v1.24.0; v1.25.0: up to cd.per dice) make one shot; one empty box for the next while there is room.
        slot = '<div class="slot two many">' + ons.map(function (x) { return '<span class="v">' + x.v + '</span>'; }).join('') + (ons.length < cd.per ? '<span>' + (ons.length ? '+?' : '?') + '</span>' : '') + '</div>';
        if (ons.length) on = ons[0];
      } else if (cd.two) {
        // Volley: 2 dice.
        slot = '<div class="slot two">' + [0, 1].map(function (k) { return ons[k] ? '<span class="v">' + ons[k].v + '</span>' : '<span>' + (k ? '+?' : '?') + '</span>'; }).join('') + '</div>';
        if (ons.length) on = ons[0];
      } else if (cd.well) {
        // The well (v1.30.0: the Mage's card 1): the mana you have now.
        slot = '<div class="slot mana"><span class="mana-n">' + ic('mana') + '<b>' + f.mana + '</b><small>/' + D.manaMax(f) + '</small></span></div>';
      } else if (grv) {
        // v1.58.0 the Grove: the dice in it this turn, then its pips (out of the need) or its rest / the Owl.
        var gn = D.groveNeed(s), gp = Math.min(gn, f.grove), gfl = ui.groveFull && ui.groveFull.c === c ? ui.groveFull : null;
        slot = '<div class="slot grove-s"><span class="gdice">' + [0, 1].concat(cd.per > 2 ? [2] : []).map(function (k) { return ons[k] ? '<span class="v">' + ons[k].v + '</span>' : '<span>?</span>'; }).join('') + '</span>' +
          '<span class="gbar" role="img" aria-label="' + esc(gfl ? 'Full: ' + gfl.n + ' of ' + gfl.need + ' pips' : f.owl ? 'You are the Owl' : rl ? 'Resting' : gp + ' of ' + gn + ' pips') + '"><i style="width:' + Math.round(100 * (gfl || f.owl ? 1 : gp / gn)) + '%"></i></span>' +
          '<span class="gnum">' + (gfl ? '<b>' + gfl.n + '</b>/' + gfl.need : f.owl ? 'Owl' : rl ? 'Rests ' + rl : '<b>' + f.grove + '</b>/' + gn) + '</span></div>';
        if (ons.length) on = ons[0];
      } else if (cd.spell) slot = '';
      else if (cd.duo) {
        // v1.33.0 two-dice cards: the 1st die waits in the left box (tap the card to take it back), the 2nd box waits for its partner.
        var wd = D.waiting(f, c);
        slot = '<div class="slot two duo">' + (wd >= 0 ? '<span class="v wait">' + f.dice[wd].v + '</span><span>+?</span>' : uses ? '<span>\u2713</span><span>\u2713</span>' : '<span>?</span><span>?</span>') + '</div>';
        if (wd >= 0) cls += ' waiting';
        on = null;
      }
      else slot = on ? '<div class="slot full"><span class="die' + triCls(s, on) + '" aria-hidden="true">' + face(on.v, s, on) + '</span></div>' : '<div class="slot"></div>';
      // v1.32.1 Quick Return: the throw turn is a leap (a quarter of each hit, block does not help).
      var text = justThrown ? bH(f.leap ? 'Thrown. Leap: each hit this turn deals \u00bc (round up), block does not help.' : 'Thrown. You dodge every hit this turn.') : wH(cd.text, on && !cd.well ? on.v : null) || esc(brief(cd.text)).replace(/\{v\}/g, on && !cd.well ? '<b>' + on.v + '</b>' : 'X');   // v1.137.0 Icon text
      var body = '<p>' + text + '</p>';
      // v1.33.0 split cards: two short lines; the line the lifted (or placed) die picks is lit.
      if (cd.lines) {
        var lv0 = ui.sel >= 0 && f.dice[ui.sel] ? f.dice[ui.sel].v : on ? on.v : 0, pick = lv0 ? D.splitLine(g.id, lv0) : -1;
        // v1.35.0 (#6): Short text: only one line (the lit one, or the first).
        var one = shortOn() ? (pick >= 0 ? pick : 0) : -1;
        body = '<ul class="mq split' + (one >= 0 ? ' one' : '') + '" aria-hidden="true">' + cd.lines.map(function (t, i) { if (one >= 0 && i !== one) return ''; return '<li' + (i === pick ? ' class="on"' : '') + '><span>' + (wH(t, lv0 && i === pick ? lv0 : null) || esc(t).replace(/\{v\}/g, lv0 && i === pick ? '<b>' + lv0 + '</b>' : 'X')) + '</span></li>'; }).join('') + '</ul>';
      }
      if (g.id === 'magic') body = magicRows(cd, ui.sel >= 0 && f.dice[ui.sel] ? f.dice[ui.sel].v : on ? on.v : 0);
      if (g.id === 'shiftstep' && f.grove != null && !spent) body = shiftRows(f, cd);
      body += qLine(s, g);   // v1.39.0 quest line, weapon mod
      if (am && !aUsed && !aBox && D.armsLeft(s, g.box) === 1) body += '<span class="afin">Finale +' + D.ARMS.finale + '</span>';   // v1.108.0 the last form of the cycle
      // v1.75.0 Ripe Grove / Early Owl: a small tag on the Grove card, the die x2 ready or used this fight.
      var x2 = grv && D.groveX2(s);
      if (x2) { var x2u = !!f.ripeUsed || (x2 === 'first' && f.gdAll > 0); body += '<span class="qline x2' + (x2u ? ' used' : '') + '" aria-label="' + (x2 === 'ripe' ? 'Ripe Grove' : 'First Grove die') + ' counts double: ' + (x2u ? 'used this fight' : 'ready') + '">\u00d72 ' + (x2u ? 'used' : 'ready') + '</span>'; }
      // v1.166.0 (F8) a bow's hidden extras for its next shot ('+4 this shot': Opening Shot +2, Nock +2), while no die is lifted.
      var bx = ui.sel < 0 && !ui.T && !spent ? D.bowParts(s, c) : null;
      if (bx && bx.add) { var bxw = bx.parts.map(function (p) { return p[0] + ' ' + (p[1] < 0 ? '\u2212' : '+') + Math.abs(p[1]); }).join(', '), bxo = bx.parts.some(function (p) { return p[2]; });
        body += '<span class="qline bowx" title="' + esc(bxw) + '" aria-label="Next shot ' + (bx.add < 0 ? '\u2212' : '+') + Math.abs(bx.add) + ': ' + esc(bxw) + '">' + (bx.add < 0 ? '\u2212' : '+') + Math.abs(bx.add) + (shortOn() ? '' : bxo ? ' this shot' : ' each shot') + '</span>'; }
      if (bo) body += '<span class="bline">' + ic(D.CARDS[s.weapon].icon, 'druid') + esc(D.weapon(s.weapon).name + ' boost' + (f.boost[c] > 1 ? ' \u00d7' + f.boost[c] : '')) + '</span>';
      var noFire = g.id === 'fan' && !(f.burn > 0);   // v1.39.0 Ember Fan: only while the foe burns
      if (noFire) cls += ' nofire';
      if (shortOn()) cls += ' srow';   // v1.39.0: Short text: a compact row (die slot + need badge left, name + text right)
      var usesT = cd.well || g.id === 'fan' ? (uses ? uses + (uses === 1 ? ' die' : ' dice') + ' this turn' : 'takes any number of dice') : cd.spell ? (noCast ? '' : cd.per === 1 ? 'tap to cast, once a turn' : cd.per < 99 ? uses + ' of ' + cd.per + ' this turn' : 'tap to cast') : cd.cool ? (rest ? '' : cd.duo && D.waiting(f, c) >= 0 ? 'tap to take back' : (cd.duo ? '2 dice, then rests ' : 'then rests ') + cd.rest + (cd.rest === 1 ? ' turn' : ' turns')) : cd.once ? (f.spent[c] ? 'used this fight' : 'once a fight') : cd.many ? (uses ? uses + (uses === 1 ? ' die' : ' dice') + ' in this shot' : 'takes 1 to ' + cd.per + ' dice') : cd.two ? uses + ' of 2 dice this turn' : cd.duo ? (D.waiting(f, c) >= 0 ? 'tap to take back' : '2 dice, once a turn') : cd.per > 1 ? uses + ' of ' + cd.per + ' this turn' : '';
      if (am) usesT = aUsed && !on ? '\u2713 used this cycle' : aBox && !on ? 'box used this turn' : '';
      var tagT = noFire ? '<span class="tagline nocast">Needs burn</span>' : cd.spell && noCast ? '<span class="tagline nocast">' + esc(noCast.replace(cd.name + ' ', '').replace(/^is /, '')) + '</span>' : thrown ? '<span class="tagline">' + (am ? 'Thrown: back on reset' : back > D.THROW_BACK ? 'Thrown: gone this fight' : 'Back in ' + back) + '</span>' : rest ? '<span class="tagline rest">Ready in ' + rest + '</span>' : frozen ? '<span class="tagline">' + ic('freeze') + 'Frozen this turn</span>' : '';
      var need = D.needOf(s, c), box = cd.spell ? D.costBox(s, c) : cd.duo ? D.duoText(cd.duo) : D.needText(need);
      var takes = cd.spell ? ', a spell, costs ' + box + (noCast ? ' (' + noCast + ')' : ', tap to cast') : cd.duo ? ', takes 2 dice: ' + D.duoWords(cd.duo) + (D.waiting(f, c) >= 0 ? ', a ' + f.dice[D.waiting(f, c)].v + ' waits, tap to take it back' : '') : ', takes ' + D.needText(need) + (cd.well ? ', mana ' + f.mana + ' of ' + D.manaMax(f) : '');
      h += '<button type="button" class="' + cls + '" data-c="' + c + '" aria-label="' + esc(cd.name + fitT + ' (' + D.typesText(g) + ')' + takes + ': ' + (g.id === 'magic' ? cd.text + ': ' + D.MAGIC.map(function (x) { return x.lo + ' to ' + x.hi + ' ' + x.name + ', ' + x.text.toLowerCase() + (cd.add ? ' +' + cd.add : ''); }).join('; ') : cd.text.replace(/\{v\}/g, 'the die') + D.cardExtra(s, g)) + (rest ? ', ready in ' + rest + (rest === 1 ? ' turn' : ' turns') : spent ? ', used' : '') + (frozen ? ', frozen this turn' : '') + (thrown ? ', thrown' + (back > D.THROW_BACK ? '' : ', back in ' + back + (back === 1 ? ' turn' : ' turns')) : '') + (pv ? ', ' + pv : '')) + '">' +
        (shortOn() ? shortCard(cd, g, box, slot, body + (pv ? '<span class="pv">' + esc(pv) + '</span>' : '') + tagT) :
        tyStrip(cd.types) + '<span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + esc(cd.name) + tyMark(cd.types) + '</b><span class="eq-r"><span class="need' + (cd.spell ? ' cost' : '') + '">' + box + '</span>' + tyMark(cd.types).replace('class="tym"', 'class="tym tym-r"') + '</span></span>' +
        slot + body + (pv ? '<span class="pv">' + esc(pv) + '</span>' : '') + tagT + (usesT ? '<span class="uses">' + usesT + '</span>' : '')) + '</button>';
    });
    if (am) h += '</div>';
    if (am) h += '<div class="eq k-def ty-def aguard" role="note" aria-label="' + esc('Tower Guard: every turn, block ' + D.ARMS.guard + ' and Thorns +' + D.ARMS.guardThorns + '. It takes no value.') + '">' +
      tyStrip(['def']) + '<span class="eq-h">' + ic('tower', 'guardian') + '<b>Tower Guard</b></span><p>Every turn: block ' + D.ARMS.guard + ', Thorns +' + D.ARMS.guardThorns + '</p><span class="uses">always on</span></div>';
    $('gear').innerHTML = h;
  }

  // v1.39.0 Short text: a fight card as a row. Left: the die slot with the need badge inside it (two-dice, Volley,
  // Cleaver and Long Bow slots: their boxes stacked on a slant, the badge over them; a placed die hides the badge;
  // the well keeps its mana box, a spell shows its cost badge alone). Right: icon + name, then the short text.
  function shortCard(cd, g, box, slot, rest) {
    var stack = slot.indexOf('slot two') >= 0, die = slot.indexOf('slot full') >= 0 || slot.indexOf('class="v') >= 0;
    // A two-dice card's badge keeps its first word ('7+ total' -> '7+'): it sits over the small stacked slots.
    var badge = cd.well ? '' : '<span class="sbadge"><span class="need' + (cd.spell ? ' cost' : '') + '">' + (cd.duo ? String(box).split(' ')[0] : box) + '</span></span>';
    return tyStrip(cd.types) + '<span class="s-left' + (stack ? ' stack' : '') + (die ? ' has-die' : '') + (slot ? '' : ' noslot') + '">' + slot + badge + '</span>' +
      '<span class="s-right"><span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + esc(cd.name) + tyMark(cd.types) + '</b></span>' + rest + '</span>';
  }
  // v1.39.0: a fight card's quest line (open: 'Quest 3/8', the goal in its long-press text and Pause; failed: greyed
  // 'Quest failed') and the weapon's mods ('Lit').
  function qLine(s, g) {
    var q = D.questOfGear(s, g.id), out = '';
    if (q) out += '<span class="qline' + (q.state === 'failed' ? ' failed' : '') + '"' + (q.state === 'open' ? ' data-q="' + q.q.id + '" data-n="' + q.n + '"' : '') + '>' + ic('quest') + esc(q.state === 'open' ? 'Quest ' + q.n + '/' + q.of : D.questLine(q)) + '</span>';
    if (g === s.gear[0] && D.locked(s, 0)) (s.wmod || []).forEach(function (m) { var w = D.WMODS[m]; if (w) out += '<span class="qline wmod">' + ic(w.icon) + esc(w.name) + '</span>'; });
    out += notchChip(g);
    return out;
  }
  // v1.62.0: a notched card's chip (its long-press text and the card text say what it does).
  function notchChip(g) {
    var n = g.n && D.NOTCHES[g.n];
    return n ? '<span class="qline notch' + (n.tw ? ' tw' : '') + '">' + ic(n.tw ? 'notch2' : 'notch') + esc(n.name) + '</span>' : '';
  }
  // v1.75.0 Shift Step does one of two things: its two lines, the one the Grove picks now lit (resting: end the rest;
  // open: add pips). Short text: the short lines.
  function shiftRows(f, cd) {
    var n = 4 + cd.add, pick = f.owl ? -1 : D.restLeft(f) ? 0 : 1;
    var ll = ['Grove resting: end the rest now', 'Grove open: add ' + n + ' to it'], ls = shortOn() ? ['Rest: end it', 'Open: +' + n] : ll;
    return '<ul class="mq split" aria-hidden="true">' + ls.map(function (t, i) { return '<li' + (i === pick ? ' class="on"' : '') + '><span>' + (wH(ll[i]) || esc(t)) + '</span></li>'; }).join('') + '</ul>';   // v1.137.1 icon line
  }
  // Magic Quiver (v1.23.0): one short row per arrow; the row the lifted (or placed) die picks is lit.
  function magicRows(cd, v) {
    var hit = v ? D.magicRow(v) : -1;
    return '<ul class="mq" aria-hidden="true">' + D.MAGIC.map(function (a, i) {
      var n = a.dmg == null ? 'half +' + ((a.plus || 0) + cd.add) : String(a.dmg + cd.add);
      var t = a.lo === 1 ? n + ', past Guard' : a.burn ? n + ', burn ' + a.burn : n + ', Corrode +' + a.corrode;
      return '<li' + (i === hit ? ' class="on"' : '') + '><span class="r">' + a.lo + '\u2013' + a.hi + '</span><span><b>' + esc(a.name.split(' ')[0]) + '</b>' + (wH(t) || esc(t)) + '</span></li>';   // v1.137.1 icon line
    }).join('') + '</ul>';
  }
  function renderTray(rolled) {
    if (cur().fight && cur().fight.hands) { renderHand(rolled); return; }   // v1.70.0
    var s = cur(), f = s.fight, items = [], tray = $('tray');
    var step = ui.T ? ui.TUT[ui.tutStep] : null, endBtn = $('end');
    if (ui.T && !ui.tutRolled) {
      for (var g = 0; g < f.dice.length; g++) items.push('<span class="die-gap"></span>');
      tray.innerHTML = items.join('');
      endBtn.textContent = 'Roll';
      endBtn.classList.add('tut-on');
      renderReroll();
      return;
    }
    endBtn.textContent = 'End turn';
    endBtn.classList.toggle('tut-on', !!(step && step.need === 'end'));
    var gaps = [];
    f.dice.forEach(function (x, d) {
      if (x.on >= 0) { if (x.from == null) gaps.push(items.length); items.push('gap'); return; }
      var tut = step && (step.die === x.v && firstDie(f, step.die) === d || (ui.rr && step.need === 'reroll' && x.v === 1));
      var marked = ui.rr && ui.rr.indexOf(d) >= 0;
      var pc = D.prismChoices(s, d);
      var db = '<button type="button" class="die' + triCls(s, x) + (d === ui.sel ? ' lift' : '') + (marked ? ' mark' : '') + (tut ? ' tut-on' : '') + (x.aim ? ' aimed' : '') + (pc.length ? ' prism' : '') + (x.stuck ? ' stuck' : '') + (x.sly ? ' sly' : '') + (x.flip ? ' flip' : '') + '" data-d="' + d + '" aria-pressed="' + (d === ui.sel || !!marked) + '" aria-label="' + (D.dieSides(s, x) === 4 && D.sides(s) !== 4 ? 'd4 ' : '') + 'Die ' + x.v + (x.sly ? ', set by the Sly Die' : '') + (x.flip ? ', turned over by the Flip Coin' : '') + (x.stuck ? ', ' + D.STUCK[x.stuck] + ' this turn' : '') + (x.aim ? ', aimed last turn: use it this turn' : '') + (pc.length ? '. Prism Quiver: lift it to make it ' + pc.join(', ') : '') + (marked ? ', to re-roll' : '') + (x.frost ? ', Hoarfrost: ' + x.frost + ' less' : '') + '">' + face(x.v, s, x) + (x.frost ? '<span class="fminus" aria-hidden="true">\u2212' + x.frost + '</span>' : '') + '</button>';
      // v1.25.0 Prism Quiver: a lifted aimed die opens 3 small numbers above it (1 down, its own, 1 up).
      if (pc.length && d === ui.sel && !ui.rr) db = '<span class="prism-wrap">' + db + '<span class="prism-pick" role="group" aria-label="Prism Quiver: pick its number">' +
        pc.map(function (v) { return '<button type="button" class="pv-b' + (v === x.v ? ' on' : '') + '" data-pv="' + v + '" aria-pressed="' + (v === x.v) + '" aria-label="Make it a ' + v + '">' + v + '</button>'; }).join('') + '</span></span>';
      items.push(db);
    });
    // Keep a gap for each used rolled die while the row has room; drop the rest.
    var max = Math.max(4, s.dice), out = [];
    var extra = items.length - max;
    items.forEach(function (it) {
      if (it === 'gap') { if (extra > 0) { extra--; return; } out.push('<span class="die-gap" aria-hidden="true"></span>'); }
      else out.push(it);
    });
    tray.innerHTML = aimSlot(s) + out.join('') + sdHtml(s);
    useRefresh(s);   // v1.69.0 / v1.75.0: the Sly Die and Flip Coin light up for a lifted die
    // Prism Quiver: keep the 3 numbers on screen (a die at the row's edge shifts them in).
    var pk = tray.querySelector('.prism-pick');
    if (pk) { var pr = pk.getBoundingClientRect(), vw = document.documentElement.clientWidth, sh = pr.left < 6 ? 6 - pr.left : pr.right > vw - 6 ? vw - 6 - pr.right : 0; if (sh) pk.style.setProperty('--px', Math.round(sh) + 'px'); }
    tray.classList.toggle('rolled', !!rolled && fxOn());
    tray.classList.toggle('rr', !!ui.rr);
    renderReroll();
  }
  // Foe dice round 2: the Sentry Die, last in the row (a d4, hatched, a shield badge); foe dice only. Tap it, then a foe die.
  function sdHtml(s) {
    var f = s.fight, x = f && f.sd;
    if (ui.T || !x) return '';
    if (x.on >= 0) return '<span class="die-gap" aria-hidden="true"></span>';
    var none = !fdList(s).length;
    if (none && ui.sdSel) ui.sdSel = false;
    return '<button type="button" class="die tri sentry' + (ui.sdSel ? ' lift' : '') + (none ? ' dim' : '') + '" data-sd="1" aria-pressed="' + ui.sdSel + '" aria-label="' +
      esc('Sentry Die ' + x.v + ', a d4: it only goes on foe dice.' + (none ? ' No foe dice now.' : ' Tap it, then a foe die.')) + '">' + triFace(x.v) +
      '<svg class="sbadge" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-shield"/></svg>' + (none ? '<span class="stag" aria-hidden="true">no foe dice</span>' : '') + '</button>';
  }
  function tapSd() {
    var s = cur(), f = s && s.fight;
    if (!f || !f.sd || ui.rr) return;
    if (!fdList(s).length) { say('The Sentry Die only goes on foe dice. None are on you now.'); return; }
    ui.sdSel = !ui.sdSel; ui.sel = -1; ui.fdTipJ = -1;
    if (ui.sdSel) say('Sentry Die ' + f.sd.v + ': tap a foe die to clear it.');
    renderGear(); renderTray(); renderFd();
  }
  // The Archer's Aim slot (v1.23.0): first in the tray. Holds the die kept for next turn.
  function aimSlot(s) {
    if (ui.T || !D.cls(s.cls).aim) return '';
    var f = s.fight, can = ui.sel >= 0 && !D.cantAim(s, ui.sel), held = f.aimed && f.aimV != null;
    return '<button type="button" class="aimslot' + (held ? ' held' : '') + (can ? ' target' : ui.sel >= 0 ? ' nofit' : '') + '" data-aim="1" aria-label="' +
      esc(held ? 'Aim: a ' + f.aimV + ' kept for next turn. Tap to take it back.' : 'Aim: keep one die for next turn. ' + (f.aimed ? 'Used this turn.' : 'Lift a die, then tap here.')) + '">' +
      (held ? '<span class="die sm" aria-hidden="true">' + pips(f.aimV) + '</span>' : ic('aim')) + '<small>' + (held ? 'next turn' : 'Aim') + '</small></button>';
  }
  // v1.75.0: redraw the kit row's middle (Sly Die, Flip Coin; v1.41.0 the Sly Die was a slot in the tray). Focus
  // on one of its buttons stays on it.
  function useRefresh(s) {
    var u = $('me-use'); if (!u || ui.T) return;
    var ae = document.activeElement, k = ae && u.contains(ae) ? (ae.dataset.sly ? '[data-sly]' : '[data-flip]') : '';
    u.innerHTML = useRow(s);
    if (k) { var nb = u.querySelector(k); if (nb) nb.focus(); }
  }
  // v1.63.0 Flip Coin (Trail Gift): lift a die and tap the coin's tag by your bag (v1.69.0; was a slot in the tray).
  function tapFlip() {
    var s = cur();
    if (ui.rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (ui.sel < 0) { say(D.cantFlip(s, 0) && /rests|used/.test(D.cantFlip(s, 0)) ? D.cantFlip(s, 0) : 'Flip Coin: lift a die, then tap the coin. It turns over: a 2 becomes a 5. Then the coin rests 1 turn.'); return; }
    var was = s.fight.dice[ui.sel].v, why = D.cantFlip(s, ui.sel);
    if (why) { say(why, 'spot'); shake(document.querySelector('#me-use .flipslot')); return; }
    D.flip(s, ui.sel);
    save();
    renderGear(); renderTray();
    var v = s.fight.dice[ui.sel].v, fit = s.gear.filter(function (g, c) { return !D.why(s, ui.sel, c); }).length;
    say('Flip Coin: the ' + was + ' is now a ' + v + '. ' + (fit ? 'Tap a card that fits: it lights up.' : 'No card takes a ' + v + ' now.'));
  }
  function tapSly() {
    var s = cur();
    if (ui.rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (ui.sel < 0) { say(s.fight.slyUsed ? 'Sly Die: used this fight.' : 'Sly Die: lift a die, then tap Sly. It turns to its top face. Once a fight.'); return; }
    var why = D.cantSly(s, ui.sel);
    if (why) { say(why, 'spot'); shake(document.querySelector('.slyslot')); return; }
    D.sly(s, ui.sel);
    save();
    renderGear(); renderTray();
    var v = s.fight.dice[ui.sel].v, fit = s.gear.filter(function (g, c) { return !D.why(s, ui.sel, c); }).length;
    say('Sly Die: now a ' + v + '. ' + (fit ? 'Tap a card that fits: it lights up.' : 'No card takes a ' + v + ' now.'));
  }
  function tapAim() {
    var s = cur();
    if (ui.rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (ui.sel >= 0) {
      var why = D.cantAim(s, ui.sel);
      if (why) { say(why, 'spot'); shake(document.querySelector('.aimslot')); return; }
      var v = s.fight.dice[ui.sel].v;
      D.aim(s, ui.sel);
      ui.sel = -1;
      save();
      renderGear(); renderTray();
      say('Aimed: the ' + v + ' waits for next turn. Use it then, or it is lost.');
      return;
    }
    if (s.fight.aimed && D.unaim(s)) { save(); renderGear(); renderTray(); say('Aim taken back. The die is in your tray.'); return; }
    say(s.fight.aimed ? 'You aimed a die this turn already.' : 'Aim: lift a die, then tap Aim. It comes back next turn with the same number. Once a turn.');
  }
})();
