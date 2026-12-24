// Pip Climb screens, part 12: pause, dragging a die, and every tap.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, ARMS_HINT = priv.ARMS_HINT, D = priv.D, DS = priv.DS, Mt = priv.Mt, PICK_KEY = priv.PICK_KEY,
      REC = priv.REC, addPasted = priv.addPasted, armsCur = priv.armsCur, armsGo = priv.armsGo,
      armsMissing = priv.armsMissing, artTap = priv.artTap, bagCount = priv.bagCount, buyNode = priv.buyNode,
      cardTip = priv.cardTip, closeArts = priv.closeArts, closeGear = priv.closeGear, closeLook = priv.closeLook,
      closePerks = priv.closePerks, closeStats = priv.closeStats, closeTreeSheet = priv.closeTreeSheet,
      clsPick = priv.clsPick, cur = priv.cur, cutNotch = priv.cutNotch, dd = priv.dd, endTurn = priv.endTurn,
      endTutorial = priv.endTutorial, enterRoom = priv.enterRoom, eventTap = priv.eventTap, face = priv.face,
      fdPlace = priv.fdPlace, fdTap = priv.fdTap, finish = priv.finish, foeTip = priv.foeTip, gearAt = priv.gearAt,
      handClear = priv.handClear, handDie = priv.handDie, handMode = priv.handMode, handPickV = priv.handPickV,
      handPlay = priv.handPlay, handReroll = priv.handReroll, handZone = priv.handZone, herbTap = priv.herbTap,
      iconsOn = priv.iconsOn, itemTap = priv.itemTap, kDragEnd = priv.kDragEnd, kDragMove = priv.kDragMove,
      kDragStart = priv.kDragStart, live = priv.live, lvPick = priv.lvPick, lvRead = priv.lvRead,
      lvWrite = priv.lvWrite, metaRead = priv.metaRead, metaWrite = priv.metaWrite, moveGear = priv.moveGear,
      notchBack = priv.notchBack, openArts = priv.openArts, openGear = priv.openGear, openLook = priv.openLook,
      openPaste = priv.openPaste, openPerks = priv.openPerks, openShop = priv.openShop, openStats = priv.openStats,
      openTree = priv.openTree, openTreeSheet = priv.openTreeSheet, overFd = priv.overFd,
      perkSwitch = priv.perkSwitch, place = priv.place, prismPick = priv.prismPick, recHook = priv.recHook,
      recSave = priv.recSave, render = priv.render, renderCover = priv.renderCover, renderFight = priv.renderFight,
      renderGear = priv.renderGear, renderGearSheet = priv.renderGearSheet, renderGift = priv.renderGift,
      renderHowto = priv.renderHowto, renderLevels = priv.renderLevels, renderMap = priv.renderMap,
      renderPauseExtras = priv.renderPauseExtras, renderPick = priv.renderPick, renderRec = priv.renderRec,
      renderStats = priv.renderStats, renderTray = priv.renderTray, renderTree = priv.renderTree,
      rerollTap = priv.rerollTap, respec = priv.respec, save = priv.save, say = priv.say, setIcons = priv.setIcons,
      setShort = priv.setShort, shake = priv.shake, share = priv.share, shopTap = priv.shopTap,
      shortOn = priv.shortOn, show = priv.show, shownTree = priv.shownTree, startRun = priv.startRun,
      startTutorial = priv.startTutorial, statsCopy = priv.statsCopy, statsImport = priv.statsImport,
      statsSaveFile = priv.statsSaveFile, switchPact = priv.switchPact, sxMsg = priv.sxMsg, take = priv.take,
      takeGift = priv.takeGift, tapAim = priv.tapAim, tapCard = priv.tapCard, tapDie = priv.tapDie,
      tapFlip = priv.tapFlip, tapSd = priv.tapSd, tapSly = priv.tapSly, temperBack = priv.temperBack,
      temperGo = priv.temperGo, tick = priv.tick, toCover = priv.toCover, toast = priv.toast, treeSub = priv.treeSub,
      treeSwitch = priv.treeSwitch, triCls = priv.triCls, useRefresh = priv.useRefresh, won = priv.won,
      wpPick = priv.wpPick;
  priv.renderRestart = renderRestart;
  // ---- pause ----
  function pause() {
    if (!ui.S || ui.T || !live() || ui.S.paused) return;
    tick();
    ui.S.paused = true;
    save();
    if (dd.dataset.screen && dd.dataset.screen !== 'cover') { show(dd.dataset.screen); $('resume').focus(); }
  }
  // Restart turn / battle (Pause menu). Each asks first, and is counted.
  function renderRestart() {
    var s = ui.S, inFight = !!(s && !ui.T && s.phase === 'fight');
    $('pz-restart').hidden = !inFight;
    $('pz-rnote').hidden = !inFight;
    if (!inFight) return;
    var t = D.cantRestart(s, 'turn'), b = D.cantRestart(s, 'fight');
    $('pz-turn').disabled = !!t; $('pz-turn').title = t;
    $('pz-fight').disabled = !!b; $('pz-fight').title = b;
    $('pz-rnote').textContent = 'Same dice come back. Restarts so far: ' + (s.restarts || 0) + ' (shown on your result).' + (t && b ? ' ' + t : '');
  }
  function restart(what) {
    var s = ui.S;
    if (D.cantRestart(s, what)) return;
    if (!window.confirm(what === 'turn' ? 'Go back to the start of this turn? It counts as a restart.' : 'Go back to the start of this fight? It counts as a restart.')) return;
    if (what === 'turn') D.restartTurn(s); else D.restartFight(s);
    recHook(function () { return DS.restarted(REC, s, what); });
    ui.sel = -1; ui.rr = null;
    s.paused = false;
    ui.lastTick = Date.now();
    save();
    render();
    say(what === 'turn' ? 'Back to the start of this turn. Same dice.' : 'Back to the start of this fight. Same dice.');
  }
  // v1.33.0 All to Well: every unused die that fits goes in the well (as one by one).
  function allToWell() {
    var s = cur();
    if (ui.T || !D.canAllWell(s)) return;
    var r = D.allToWell(s);
    if (!r.ok) return;
    ui.sel = -1;
    if (!ui.T) recHook(function () { return DS.played(REC, ui.S, D.wellCard(ui.S)); });
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    save();
    renderFight();
    var got = r.ev.filter(function (e) { return e.k === 'mana'; }).reduce(function (a, e) { return a + e.n; }, 0);
    say('All to Well: ' + r.n + (r.n === 1 ? ' die' : ' dice') + ', mana +' + got + '. You have ' + s.fight.mana + ' of ' + D.manaMax(s.fight) + '.');
  }
  // v1.33.0 Retry fight (run-over screen, after a lost fight): back to that fight's start. The loss's Pips go back
  // (you earn them again when the run ends); Stats keep the lost run. Counted as a restart.
  function retryFight() {
    var s = ui.S;
    if (!s || D.cantRetry(s)) return;
    if (!window.confirm('Go back to the start of this fight? It counts as a restart.')) return;
    if (s.recorded && (s.pipsGot || (s.achGot && s.achGot.length))) { var mst = metaRead(); mst.pips = Math.max(0, mst.pips - (s.pipsGot || 0)); mst.earned = Math.max(0, mst.earned - (s.pipsGot || 0)); Mt.achUndo(mst, s.achGot); metaWrite(mst); }
    D.retryFight(s);
    s.recorded = false; s.pipsGot = 0; s.achGot = null;
    ui.sel = -1; ui.rr = null; s.paused = false;
    ui.lastTick = Date.now();
    save();
    render();
    window.scrollTo(0, 0);
    say('Back to the start of this fight. Same dice. Restarts so far: ' + (s.restarts || 0) + '.');
  }
  function resume() {
    if (!ui.S || !ui.S.paused) return;
    ui.S.paused = false;
    ui.lastTick = Date.now();
    save();
    render();
  }

  // ---- drag a die (pointer) ----
  var drag = null, swallow = false; ui.drag0 = null;
  function overCard(x, y) {
    var el = document.elementFromPoint(x, y);
    var eq = el && el.closest && el.closest('.eq');
    return eq ? +eq.dataset.c : -1;
  }
  $('tray').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.die[data-d]');
    if (!b || e.button || ui.rr || b.classList.contains('stuck')) return;
    drag = { d: +b.dataset.d, x: e.clientX, y: e.clientY, el: b, on: false, id: e.pointerId };
    try { b.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
  });
  $('tray').addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && dx * dx + dy * dy < 64) return;
    var g = $('ghost');
    if (!drag.on) {
      drag.on = true;
      ui.sel = drag.d;
      renderGear();
      useRefresh(cur());   // v1.69.0: lit as drop spots
      var dx = cur().fight.dice[drag.d];
      g.innerHTML = '<span class="die' + triCls(cur(), dx) + '">' + face(dx.v, cur(), dx) + '</span>';
      g.hidden = false;
      drag.el.classList.add('drag');
      drag.el.classList.remove('lift');
    }
    g.style.transform = 'translate(' + (e.clientX - 26) + 'px,' + (e.clientY - 60) + 'px)';
    var c = overCard(e.clientX, e.clientY - 34), fj = overFd(e.clientX, e.clientY - 34);
    Array.prototype.forEach.call(document.querySelectorAll('.eq'), function (q) { q.classList.toggle('hover', +q.dataset.c === c); });
    Array.prototype.forEach.call(document.querySelectorAll('#fdice .fdie'), function (q) { q.classList.toggle('hover', +q.dataset.fd === fj); });
    e.preventDefault();
  });
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.on) return;
    swallow = true;
    setTimeout(function () { swallow = false; }, 0);
    $('ghost').hidden = true;
    var c = cancel ? -1 : overCard(e.clientX, e.clientY - 34);
    var ae = !cancel && document.elementFromPoint(e.clientX, e.clientY - 34);
    var fj = cancel ? -1 : overFd(e.clientX, e.clientY - 34);
    if (c < 0 && fj >= 0) { fdPlace(d.d, fj); return; }   // foe dice
    if (c < 0 && ae && ae.closest && ae.closest('[data-aim]')) { ui.sel = d.d; tapAim(); return; }
    if (c < 0 && ae && ae.closest && ae.closest('[data-sly]')) { ui.sel = d.d; tapSly(); return; }   // v1.41.0
    if (c < 0 && ae && ae.closest && ae.closest('[data-flip]')) { ui.sel = d.d; tapFlip(); return; }   // v1.63.0
    if (c >= 0) { ui.drag0 = { left: e.clientX - 26, top: e.clientY - 60, width: 52, height: 52 }; place(d.d, c); }
    else { ui.sel = -1; renderGear(); renderTray(); }
  }
  $('tray').addEventListener('pointerup', function (e) { endDrag(e, false); });
  $('tray').addEventListener('pointercancel', function (e) { endDrag(e, true); });

  // ---- taps ----
  $('tray').addEventListener('click', function (e) {
    if (swallow) { swallow = false; return; }
    if (e.target.closest('[data-aim]')) { tapAim(); return; }
    if (e.target.closest('[data-sly]')) { tapSly(); return; }   // v1.41.0
    if (e.target.closest('[data-sd]')) { tapSd(); return; }   // the Sentry Die
    var pb = e.target.closest('[data-pv]');
    if (pb) { prismPick(+pb.dataset.pv); return; }
    var b = e.target.closest('.die[data-d]');
    if (b) tapDie(+b.dataset.d);
  });
  var lp = null, lpFired = false;
  $('gear').addEventListener('click', function (e) {
    if (lpFired) { lpFired = false; return; }
    var ab = e.target.closest('[data-ap]');
    if (ab) { armsGo(+ab.dataset.ap, +ab.dataset.ad || 0); return; }   // v1.108.0 the Armsmaster's pages: Left / Right, a strip tab
    var b = e.target.closest('.eq');
    if (b) tapCard(+b.dataset.c);
  });
  $('gear').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.eq');
    if (!b) return;
    lpFired = false;
    if (lp) clearTimeout(lp.t);
    lp = { x: e.clientX, y: e.clientY, t: setTimeout(function () { lp = null; lpFired = true; cardTip(+b.dataset.c); }, 500) };
  });
  function lpStop(e) { if (lp && (e.type !== 'pointermove' || Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10)) { clearTimeout(lp.t); lp = null; } }
  ['pointerup', 'pointercancel', 'pointerleave', 'pointermove'].forEach(function (t) { $('gear').addEventListener(t, lpStop); });
  $('gear').addEventListener('contextmenu', function (e) { if (e.target.closest('.eq')) e.preventDefault(); });
  $('intent').addEventListener('click', function () { var t = $('intent').dataset.long; if (t) say(t); });   // v1.137.2 the icon line's long text
  $('foe-marks').addEventListener('click', function (e) { var b = e.target.closest('[data-tip]'); if (b) foeTip(b.dataset.tip); });
  $('end').addEventListener('click', endTurn);
  $('fdice').addEventListener('click', function (e) { var b = e.target.closest('[data-fd]'); if (b) fdTap(+b.dataset.fd); });
  $('hand').addEventListener('click', function (e) {
    if (ui.kDragged) return;
    var b = e.target.closest('button'), zn = e.target.closest('.kzone');
    if (!b && zn) { handZone(zn.dataset.z); return; }   // v1.82.0 a tap on a zone (not a die) picks it
    if (!b || b.disabled) return;
    if (b.dataset.kd != null) handDie(+b.dataset.kd);
    else if (b.dataset.sd != null) tapSd();
    else if (b.dataset.zpick) handZone(b.dataset.zpick);
    else if (b.dataset.zclr) handClear(b.dataset.zclr);
    else if (b.id === 'hand-look') openLook();
    else if (b.dataset.kv != null) handPickV(+b.dataset.kv);
    else if (b.id === 'hand-reroll') handReroll();
    else if (b.id === 'hand-magic') handMode('magic');
    else if (b.id === 'hand-sly') handMode('sly');
    else if (b.id === 'hand-flip') handMode('flip');
    else if (b.id === 'hand-play') handPlay();
    else if (b.id === 'hand-end') endTurn();
  });
  $('hand').addEventListener('pointerdown', kDragStart);
  document.addEventListener('pointermove', kDragMove);
  document.addEventListener('pointerup', kDragEnd);
  document.addEventListener('pointercancel', function () { if (ui.kDrag && ui.kDrag.ghost) { ui.kDrag.ghost.remove(); ui.kDrag.el.classList.remove('kgone'); } ui.kDrag = null; });
  $('hand-close').addEventListener('click', closeLook);
  $('hand-shade').addEventListener('click', closeLook);
  $('hand-sheet').addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLook(); } });
  $('reroll').addEventListener('click', rerollTap);
  // v1.35.0 the Herbs potion (fight and map)
  $('map-bag').addEventListener('click', function (e) { if (e.target.closest('[data-herb]')) herbTap(); });
  $('allwell').addEventListener('click', allToWell);
  $('ov-retry').addEventListener('click', retryFight);
  // v1.33.0 Resign run (issue #1): Pause, Resign run, then Yes ends the run as a loss (the same end screen as losing).
  $('pz-resign').addEventListener('click', function () { $('pz-rask').hidden = false; $('pz-resign').hidden = true; $('pz-ryes').focus(); });
  $('pz-rno').addEventListener('click', function () { $('pz-rask').hidden = true; $('pz-resign').hidden = false; $('pz-resign').focus(); });
  $('pz-ryes').addEventListener('click', function () {
    if (!ui.S || !D.resign(ui.S)) return;
    ui.S.paused = false;
    finish();
  });
  // A shut room says why (the boss door, or a locked chest).
  function shutTap(g) { var why = D.shut(ui.S, +g.dataset.n); if (why) toast(why); }
  $('fmap').addEventListener('click', function (e) {
    var sh = e.target.closest('.node.shut');
    if (sh) { shutTap(sh); return; }
    var g = e.target.closest('.node.can');
    if (!g) return;
    var n = +g.dataset.n;
    if (n === ui.mapSel) { enterRoom(n); return; }
    ui.mapSel = n;
    renderMap();
  });
  $('fmap').addEventListener('keydown', function (e) {
    var sh = e.target.closest && e.target.closest('.node.shut');
    if (sh && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); shutTap(sh); return; }
    var g = e.target.closest && e.target.closest('.node.can');
    if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    var n = +g.dataset.n;
    if (n === ui.mapSel) enterRoom(n);
    else { ui.mapSel = n; renderMap(); var ng = document.querySelector('.node[data-n="' + n + '"]'); if (ng) ng.focus(); }
  });
  $('go').addEventListener('click', function () { if (ui.mapSel >= 0) enterRoom(ui.mapSel); });
  $('ev-lines').addEventListener('click', function (e) { var b = e.target.closest('[data-ev]'); if (b) eventTap(+b.dataset.ev); });
  $('picks').addEventListener('click', function (e) {
    var b = e.target.closest('.pick');
    if (!b) return;
    if (ui.S.phase === 'temper') {   // v1.94.0
      if (D.temperCan(ui.S).indexOf(+b.dataset.i) < 0) { toast('That form is ++ already.'); shake(b); return; }
      ui.pickSel = +b.dataset.i; renderPick(); return;
    }
    if (ui.S.phase === 'notch') {   // v1.62.0
      var nn = D.notchAny(ui.S, ui.S.nOffer.list[+b.dataset.i]);
      if (nn) { toast(nn); shake(b); return; }
      ui.pickSel = +b.dataset.i;
      if (ui.dropSel >= 0 && D.notchWhy(ui.S, ui.dropSel, ui.S.nOffer.list[ui.pickSel])) ui.dropSel = -1;
      renderPick();
      return;
    }
    var no = ui.S.phase === 'path' ? '' : D.cantTake(ui.S, +b.dataset.i);
    if (no) { toast(no); shake(b); return; }
    ui.pickSel = +b.dataset.i;
    ui.dropSel = -1;
    renderPick();
  });
  $('drop-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-drop]');
    if (!b) return;
    if (ui.S.phase === 'notch') { var nw = D.notchWhy(ui.S, +b.dataset.drop, ui.S.nOffer.list[ui.pickSel]); if (nw) { toast(nw); shake(b); return; } }   // v1.62.0
    ui.dropSel = +b.dataset.drop;
    renderPick();
  });
  $('take').addEventListener('click', function () { if (ui.S && ui.S.phase === 'notch') cutNotch(); else if (ui.S && ui.S.phase === 'temper') temperGo(); else if (ui.pickSel >= 0) take(ui.pickSel); });
  $('gifts-pick').addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (!b) return; ui.giftSel = +b.dataset.g; renderGift(); var nb = document.querySelector('#gifts-pick [data-g="' + ui.giftSel + '"]'); if (nb) nb.focus(); });
  $('gf-take').addEventListener('click', takeGift);
  $('map-gear').addEventListener('click', openGear);
  $('pk-gear').addEventListener('click', openGear);
  $('gs-done').addEventListener('click', closeGear);
  $('gorder').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mv]');
    if (!b || b.disabled) return;
    var p = +b.dataset.mv;
    moveGear(p, b.dataset.dir === 'up' ? p - 1 : p + 1, b.dataset.dir);
  });
  // Drag by the dots: the card moves one place at a time under the finger (the list re-draws).
  $('gorder').addEventListener('pointerdown', function (e) {
    var g = e.target.closest('[data-grip]');
    if (!g || ui.gearDrag) return;
    e.preventDefault();
    ui.gearDrag = { p: +g.dataset.grip, id: e.pointerId };
    renderGearSheet();
  });
  document.addEventListener('pointermove', function (e) {
    if (!ui.gearDrag || e.pointerId !== ui.gearDrag.id) return;
    var to = gearAt(e.clientX, e.clientY);
    if (to === 0 && D.locked(ui.S, 0)) to = 1;   // v1.25.0: nothing goes above the locked weapon
    if (to >= 0 && to !== ui.gearDrag.p) moveGear(ui.gearDrag.p, to);
  });
  function gearDrop(e) {
    if (!ui.gearDrag || e.pointerId !== ui.gearDrag.id) return;
    ui.gearDrag = null;
    renderGearSheet();
  }
  document.addEventListener('pointerup', gearDrop);
  document.addEventListener('pointercancel', gearDrop);
  $('pass').addEventListener('click', function () { if (ui.S && ui.S.phase === 'notch') notchBack(); else if (ui.S && ui.S.phase === 'temper') temperBack(); else take(-1); });

  // v1.26.0: new runs play rules 3 (Warrior and Archer codes get the N).
  $('new').addEventListener('click', function () { startRun(D.randomCode(null, lvPick(), wpPick(), D.RULES_NOW)); });
  $('daily').addEventListener('click', function () { startRun(D.dailyCode(undefined, lvPick(), wpPick(), D.RULES_NOW)); });
  $('classes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cls]');
    if (!b || b.disabled) return;
    var lv = lvRead();
    lv.cls = b.dataset.cls;
    lvWrite(lv);
    renderCover();
  });
  $('weapons').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wp]');
    if (b && b.dataset.secret) { var mw = armsMissing(); toast(ARMS_HINT + '. Still to win with (' + mw.length + '): ' + mw.join(', ') + '.'); shake(b); return; }   // v1.94.0
    if (!b || b.disabled) return;
    var lv = lvRead();
    var wc = D.weapon(b.dataset.wp).cls;
    lv[PICK_KEY[wc] || 'wpn'] = b.dataset.wp;
    lvWrite(lv);
    renderCover();
  });
  $('levels').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lv]');
    if (!b || b.disabled) return;
    var lv = lvRead();
    lv.pick = +b.dataset.lv;
    lvWrite(lv);
    renderCover();
  });
  // v1.29.0 hero tree and threats.
  $('treebtn').addEventListener('click', openTree);
  $('shopbtn').addEventListener('click', openShop);   // v1.85.0
  $('sh-list').addEventListener('click', shopTap);
  $('sh-done').addEventListener('click', toCover);
  $('tr-done').addEventListener('click', toCover);
  $('tr-respec').addEventListener('click', function () { respec(shownTree()); });
  $('tr-reset').addEventListener('click', function () { respec(null); });   // v1.69.0
  $('tr-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; ui.treeTab = b.dataset.tab === 'classes' ? ui.treeCls || clsPick() : b.dataset.tab; renderTree(); });
  $('tr-cls').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; ui.treeTab = b.dataset.tab; renderTree(); });   // v1.58.0
  $('tr-sub').addEventListener('click', function (e) { var b = e.target.closest('[data-sub]'); if (!b) return; treeSub[ui.treeTab] = b.dataset.sub; renderTree(); });   // v1.32.0
  $('tr-grid').addEventListener('click', function (e) { var b = e.target.closest('[data-node]'); if (b) openTreeSheet(b.dataset.node, b); });   // v1.34.0: the sheet, not a buy
  $('tsh-close').addEventListener('click', closeTreeSheet);
  $('tsh-back').addEventListener('click', closeTreeSheet);
  $('tsh-buy').addEventListener('click', function () { if (ui.treeOpenId) buyNode(ui.treeOpenId); });
  $('tsh-sw').addEventListener('click', function () { if (ui.treeOpenId) switchPact(ui.treeOpenId); });   // v1.88.2
  $('psh-list').addEventListener('click', function (e) { var b = e.target.closest('[data-psw]'); if (b && !b.disabled) perkSwitch(b.dataset.psw); var t = e.target.closest('[data-tsw]'); if (t) treeSwitch(t.dataset.tsw); });
  $('ash-close').addEventListener('click', closeArts);
  $('ash-back').addEventListener('click', closeArts);
  $('psh-back').addEventListener('click', closePerks);
  $('psh-close').addEventListener('click', closePerks);
  $('perks-btn').addEventListener('click', function () { openPerks(this); });
  $('pz-perks').addEventListener('click', function () { openPerks(this); });
  $('pz-short').addEventListener('click', function () { setShort(!shortOn()); dd.classList.toggle('short', shortOn()); render(); renderPauseExtras(); $('pz-short').focus(); });   // v1.35.0 (#6): at once
  $('pz-icons').addEventListener('click', function () { setIcons(!iconsOn()); render(); renderPauseExtras(); $('pz-icons').focus(); });   // v1.137.0 Icon text
  $('st-short').addEventListener('click', function () { setShort(!shortOn()); dd.classList.toggle('short', shortOn()); render(); $('st-short').focus(); toast('Short text: ' + (shortOn() ? 'on' : 'off')); });   // v1.69.0
  document.addEventListener('keydown', function (e) {
    var sh = !$('tsheet').hidden ? 'tsheet' : !$('asheet').hidden ? 'asheet' : !$('psheet').hidden ? 'psheet' : '';
    if (!sh) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (sh === 'tsheet') closeTreeSheet(); else if (sh === 'psheet') closePerks(); else closeArts(); return; }
    if (e.key === 'Tab') {   // keep focus in the sheet
      var f = [].slice.call($(sh).querySelectorAll('button:not([disabled])')), i = f.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    }
  }, true);
  $('threats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-thr]');
    if (!b || b.disabled) return;
    var st = metaRead(), x = Mt.threat(b.dataset.thr), r = (st.threats[x.id] || 0) + (+b.dataset.d);
    st.threats[x.id] = Math.max(0, Math.min(x.ranks, r));
    st.threats = Mt.cleanThreats(st.threats);
    metaWrite(st);
    renderLevels();
    var nb = document.querySelector('#threats [data-thr="' + x.id + '"][data-d="' + b.dataset.d + '"]');
    if (nb && !nb.disabled) nb.focus();
  });
  $('map-arts').addEventListener('click', artTap);
  $('map-gifts').addEventListener('click', artTap);
  // v1.75.0 the kit row: the bag opens the sheet (every artifact and gift); the Sly Die and Flip Coin work a lifted die.
  $('me-bag').addEventListener('click', function (e) {
    var s = cur(); if (!s || ui.T) return;
    if (bagCount(s)) openArts(null, e.currentTarget); else say('Your bag is empty. Artifacts and gifts you find go here.');
  });
  $('me-use').addEventListener('click', function (e) {
    if (swallow) { swallow = false; return; }
    if (e.target.closest('[data-sly]')) { tapSly(); return; }
    // v1.69.0: a lifted die + the Flip Coin: flip it; else the sheet, at the coin.
    var fb = e.target.closest('[data-flip]');
    if (fb && ui.sel >= 0 && ui.S && ui.S.phase === 'fight' && !ui.T) { tapFlip(); return; }
    artTap(e);
  });
  $('me-kbelt').addEventListener('click', function (e) { var it = e.target.closest('[data-item]'); if (it) { itemTap(it.dataset.item); return; } if (e.target.closest('[data-herb]')) herbTap(); });
  $('continue').addEventListener('click', function () { if (live()) { ui.S.paused = false; ui.lastTick = Date.now(); save(); render(); } });
  $('codeform').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = D.parseCode($('code-in').value);
    $('code-err').textContent = c ? '' : 'That is not a run code. A code looks like R-48213.';
    if (c) startRun(c.code);
  });
  $('howto-other').addEventListener('click', function () { ui.howtoAll = !ui.howtoAll; renderHowto(dd.dataset.screen); });
  $('practice').addEventListener('click', function () { $('howto').open = false; startTutorial(null); });
  $('skip').addEventListener('click', endTutorial);
  $('tut-go').addEventListener('click', endTutorial);
  $('pause').addEventListener('click', pause);
  $('resume').addEventListener('click', resume);
  $('pz-cover').addEventListener('click', toCover);
  $('pz-turn').addEventListener('click', function () { restart('turn'); });
  $('pz-fight').addEventListener('click', function () { restart('fight'); });
  $('share').addEventListener('click', share);
  $('paste').addEventListener('click', openPaste);
  $('paste-x').addEventListener('click', function () { $('pastebox').hidden = true; });
  $('pastebox').addEventListener('submit', function (e) { e.preventDefault(); addPasted($('paste-in').value); });
  $('again').addEventListener('click', function () { var c = ui.S.code; ui.S = null; startRun(c); });
  $('tocover').addEventListener('click', toCover);
  $('ov-next').addEventListener('click', function () { var n = ui.S.lvUp; ui.S = null; startRun(D.randomCode(null, n, wpPick(), D.RULES_NOW)); });   // v1.153.0
  // v1.27.0 Record stats and the Stats page.
  $('rec-toggle').addEventListener('click', function () {
    if (!REC) return;
    DS.setOn(REC, !REC.on);
    recSave();
    renderRec();
    toast(REC.on ? 'Record stats is on. It starts with your next new run.' : 'Record stats is off. Runs kept so far stay in Stats.');
    if (ui.statsOpen) renderStats();
  });
  $('stats-open').addEventListener('click', openStats);
  $('prog-open').addEventListener('click', function () { openStats(); var h = $('prog-h'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } });   // v1.154.0
  $('sx-back').addEventListener('click', closeStats);
  $('sx-player').addEventListener('change', function () {
    REC.player = this.value.trim().slice(0, 40);
    if (REC.cur) REC.cur.player = REC.player;
    recSave();
    renderStats();
  });
  $('sx-who').addEventListener('change', function () { ui.statsWho = this.value; renderStats(); });
  $('sx-save').addEventListener('click', statsSaveFile);
  $('sx-copy').addEventListener('click', statsCopy);
  $('sx-add').addEventListener('click', function () { statsImport($('sx-in').value); });
  $('sx-file').addEventListener('change', function () {
    var f = this.files && this.files[0], inp = this;
    if (!f) return;
    if (f.size > 5e6) { sxMsg('That file is too big for Pip Climb stats.'); inp.value = ''; return; }
    var rd = new FileReader();
    rd.onload = function () { statsImport(String(rd.result || '')); inp.value = ''; };
    rd.onerror = function () { sxMsg('Could not read that file.'); inp.value = ''; };
    rd.readAsText(f);
  });
  $('sx-clear').addEventListener('click', function () {
    if (!REC.runs.length || !window.confirm('Clear all ' + REC.runs.length + ' recorded runs on this phone? This cannot be undone. Save a file first to keep them.')) return;
    REC.runs = [];
    recSave();
    renderStats();
    sxMsg('Stats cleared.');
  });

  document.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'p' || e.key === 'P') { if (ui.S && ui.S.paused) resume(); else pause(); return; }
    // v1.82.1 Escape on Pause: closes the Resign ask if it is open, else resumes (a sheet on top takes it first).
    if (e.key === 'Escape' && !e.defaultPrevented && !$('pause-ov').hidden) { e.preventDefault(); if (!$('pz-rask').hidden) $('pz-rno').click(); else resume(); return; }
    if (ui.gearOpen && e.key === 'Escape') { closeGear(); return; }
    var s = cur();
    if (!s || s.phase !== 'fight' || (ui.S && ui.S.paused && !ui.T)) return;
    if (e.key === 'Escape' && ui.rr) { rerollTap(); return; }
    if (e.key === 'Escape' && ui.sel >= 0) { ui.sel = -1; renderGear(); renderTray(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && D.isArms(s) && !ui.T && !e.altKey && !e.ctrlKey && !e.metaKey && !ui.libOpen) { e.preventDefault(); armsCur(s); armsGo(ui.armsPage + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1); return; }   // v1.108.0
    if (/^[1-9]$/.test(e.key)) {
      var free = [];
      s.fight.dice.forEach(function (x, i) { if (x.on < 0) free.push(i); });
      var d = free[+e.key - 1];
      if (d != null) tapDie(d);
    }
  });

  // Hidden page, Exit, leaving: save and pause, as every game does.
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else ui.lastTick = Date.now(); });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });

})();
