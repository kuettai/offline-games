// Pip Climb screens, the parts not moved yet (a step of the split; see CODE-STRUCTURE.md).
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, ARMS_HINT = priv.ARMS_HINT, D = priv.D, DS = priv.DS, Mt = priv.Mt, PICK_KEY = priv.PICK_KEY,
      R = priv.R, REC = priv.REC, achToast = priv.achToast, armsCur = priv.armsCur, armsGo = priv.armsGo,
      armsMissing = priv.armsMissing, artTap = priv.artTap, bH = priv.bH, bag = priv.bag, bagCount = priv.bagCount,
      brief = priv.brief, cardTip = priv.cardTip, closeArts = priv.closeArts, closeLook = priv.closeLook,
      closePerks = priv.closePerks, clsOpen = priv.clsOpen, clsPick = priv.clsPick, codeLabel = priv.codeLabel,
      cur = priv.cur, dd = priv.dd, endTurn = priv.endTurn, enterRoom = priv.enterRoom, esc = priv.esc,
      face = priv.face, fdPlace = priv.fdPlace, fdTap = priv.fdTap, foeName = priv.foeName, foeTip = priv.foeTip,
      handClear = priv.handClear, handDie = priv.handDie, handMode = priv.handMode, handPickV = priv.handPickV,
      handPlay = priv.handPlay, handReroll = priv.handReroll, handZone = priv.handZone, herbTap = priv.herbTap,
      ic = priv.ic, iconsOn = priv.iconsOn, itemTap = priv.itemTap, kDragEnd = priv.kDragEnd,
      kDragMove = priv.kDragMove, kDragStart = priv.kDragStart, lH = priv.lH, live = priv.live, load = priv.load,
      lvPick = priv.lvPick, lvRead = priv.lvRead, lvWrite = priv.lvWrite, metaRead = priv.metaRead,
      metaWrite = priv.metaWrite, notchChip = priv.notchChip, openArts = priv.openArts, openLook = priv.openLook,
      openPerks = priv.openPerks, overFd = priv.overFd, perkSwitch = priv.perkSwitch, place = priv.place,
      prismPick = priv.prismPick, qToast = priv.qToast, recHook = priv.recHook, recSave = priv.recSave,
      recSync = priv.recSync, render = priv.render, renderCover = priv.renderCover, renderFight = priv.renderFight,
      renderGear = priv.renderGear, renderHowto = priv.renderHowto, renderLevels = priv.renderLevels,
      renderMap = priv.renderMap, renderPauseExtras = priv.renderPauseExtras, renderTray = priv.renderTray,
      rerollTap = priv.rerollTap, save = priv.save, say = priv.say, setIcons = priv.setIcons,
      setShort = priv.setShort, setTutDone = priv.setTutDone, shake = priv.shake, shortOn = priv.shortOn,
      show = priv.show, startClock = priv.startClock, startRun = priv.startRun, tapAim = priv.tapAim,
      tapCard = priv.tapCard, tapDie = priv.tapDie, tapFlip = priv.tapFlip, tapSd = priv.tapSd, tapSly = priv.tapSly,
      theName = priv.theName, tick = priv.tick, toCover = priv.toCover, toast = priv.toast, toffLong = priv.toffLong,
      toffTag = priv.toffTag, treeSwitch = priv.treeSwitch, triCls = priv.triCls, turnHello = priv.turnHello,
      tyMark = priv.tyMark, tyStrip = priv.tyStrip, useRefresh = priv.useRefresh, wH = priv.wH, won = priv.won,
      wordsOf = priv.wordsOf, wpOpen = priv.wpOpen, wpPick = priv.wpPick;
  priv.closeLib = closeLib; priv.closeStats = closeStats; priv.finish = finish; priv.kitWords = kitWords;
  priv.renderEvent = renderEvent; priv.renderGearSheet = renderGearSheet; priv.renderGift = renderGift;
  priv.renderLib = renderLib; priv.renderOver = renderOver; priv.renderPick = renderPick; priv.renderRec = renderRec;
  priv.renderRestart = renderRestart; priv.renderStair = renderStair; priv.renderStats = renderStats;
  priv.seenSync = seenSync; priv.startTutorial = startTutorial; priv.treeName = treeName; priv.tutHint = tutHint;
  // ---- pick (reward, chest, rest) ----
  // v1.62.0 the notch screen (phase 'notch'): the notches (pickSel), then the card (dropSel); Cut, or Back to the picks.
  function renderNotch() {
    var s = ui.S, no = s.nOffer;
    $('pk-banner').innerHTML = 'Cut a notch<small>One lasting change to one card. ' + D.notchLeft(s) + ' of ' + D.NOTCH_MAX + ' left this run' + (no.cost ? '. Costs ' + no.cost + ' gold; you have ' + s.gold : '') + (no.hp ? '. Costs ' + no.hp + ' health (Cold Forge)' : '') + '.</small>';
    $('pk-h').textContent = 'Pick a notch';
    $('pk-sub').textContent = 'then a card';
    $('picks').innerHTML = no.list.map(function (id, i) {
      var n = D.NOTCHES[id], none = D.notchAny(s, id);
      return '<button type="button" class="pick notchpick' + (none ? ' poor' : '') + (n.tw ? ' tw' : '') + '" data-i="' + i + '" aria-pressed="' + (i === ui.pickSel) + '"' + (none ? ' aria-disabled="true"' : '') + '>' +
        '<span class="kind">' + (n.tw ? 'Twisted' : 'Notch') + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + (n.tw ? 'notch2' : 'notch') + '"/></svg>' +
        '<span><b>' + esc(n.name) + '</b><span>' + esc(none || n.text) + '</span></span></button>';
    }).join('');
    $('drop').hidden = ui.pickSel < 0;
    $('drop-h').innerHTML = 'Pick a card <small>one notch a card</small>';
    if (ui.pickSel >= 0) {
      $('drop-list').innerHTML = D.gearOrder(s).map(function (i) {
        var g = s.gear[i], c = D.card(g, s), why = D.notchWhy(s, i, no.list[ui.pickSel]), on = i === ui.dropSel, full = D.cardText(g, null, s);
        return '<button type="button" class="eq gcard ty-' + c.types.join(' ty-') + (why ? ' nofit' : '') + '" data-drop="' + i + '" aria-pressed="' + on + '"' + (why ? ' aria-disabled="true"' : '') +
          ' aria-label="' + esc(c.name + ': ' + (why || full)) + '">' + cardHead(s, i) + '<p>' + (why ? esc(why) : on ? esc(full) : bH(full)) + '</p>' + notchChip(g) + '</button>';
      }).join('');
    }
    $('pk-note').textContent = 'A notch stays on its card for the run. Drop the card and the notch goes with it.';
    $('pk-bag').innerHTML = bag(s);
    var take = $('take'), ok = ui.pickSel >= 0 && ui.dropSel >= 0 && !D.cantNotch(s, ui.pickSel, ui.dropSel);
    take.hidden = false;
    take.disabled = !ok;
    take.innerHTML = ui.pickSel < 0 ? 'Pick a notch' : !ok ? 'Pick a card' : 'Cut ' + esc(D.NOTCHES[no.list[ui.pickSel]].name) + ' into ' + esc(D.card(s.gear[ui.dropSel], s).name) + (no.cost ? ' <span class="sub">' + no.cost + ' gold</span>' : '');
    $('pk-gear').hidden = true;
    $('pass').textContent = 'Back';
    $('pass').classList.remove('primary');
    $('pass').classList.add('ghost');
  }
  // v1.76.0 hints on a card offer (reward, chest, camp, event): its type in words, a die strip (green: faces only this
  // card takes, grey: your gear takes them too, blank: not taken; D.faceCover) and the class hook it gets (the Druid
  // beast's boost, D.boostable; the Warrior's Fury on an attack card). h.html for the card, h.say for its label.
  function faceList(a) {
    var out = [], i = 0;
    while (i < a.length) { var j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; out.push(j > i ? a[i] + '\u2013' + a[j] : String(a[i])); i = j + 1; }
    return out.join(', ');
  }
  function hookOf(s, cd) {
    var atk = cd.types.indexOf('atk') >= 0, def = cd.types.indexOf('def') >= 0;
    if (s.cls === 'druid' && D.BOOST[s.weapon] && D.boostable(cd)) {
      var b = D.boostOf(s) || {};   // the Owl boosts the dice, not cards: no tag
      if (s.weapon !== 'owl' && ((atk && (b.atk || b.x2 || b.burn)) || (def && (b.blk || b.miss)))) {
        var nm = D.weapon(s.weapon).name;
        return { html: '<span class="hk">' + ic(D.CARDS[s.weapon].icon, 'druid') + esc(nm) + ' boost</span>', say: 'Your ' + nm + ' boosts it when you transform.' };
      }
    }
    if (atk && D.hasFury(s)) return { html: '<span class="hk">' + ic('up') + 'Fury</span>', say: 'Your Fury powers it.' };
    return null;
  }
  function heldAt(s, id) { for (var i = 0; i < s.gear.length; i++) if (s.gear[i].id === id) return i; return -1; }
  function hints(s, g, skip) {
    var cd = D.card(g, s), cov = D.faceCover(s, g, skip), hk = hookOf(s, cd), h = '', say = [];
    h += '<span class="hty">' + cd.types.map(function (t) { return '<i class="ty-' + t + '">' + D.TYPES[t].name + '</i>'; }).join('') + '</span>';
    if (cov) {
      var me = cov.faces.filter(function (x) { return x.me; }).map(function (x) { return x.v; });
      h += '<span class="hdice">' + (cov.duo ? '<em>2 dice</em>' : '') + cov.faces.map(function (x) {
        return '<i class="' + (!x.me ? 'no' : x.gear ? 'have' : 'new') + '">' + x.v + '</i>';
      }).join('') + (cov.fills.length ? '<em class="fills">fills ' + faceList(cov.fills) + '</em>' : '') + '</span>';
      var tw = cd.types.map(function (t) { return D.TYPES[t].name; }).join(' or ');
      say.push((cov.duo ? 'Two dice. ' : '') + (!me.length ? 'Your dice never fit it.' : me.length === cov.n ? 'Takes any die.' : 'Takes ' + faceList(me) + '.') +
        (cov.fills.length ? ' None of your other ' + tw + ' cards take ' + faceList(cov.fills) + '.' : me.length ? ' Your other ' + tw + ' cards take these too.' : ''));
    }
    if (hk) { h += hk.html; say.push(hk.say); }
    return { html: '<span class="hints">' + h + '</span>', say: say.join(' ') };
  }
  // v1.94.0 the Temper screen (phase 'temper', the Armsmaster): the 16 forms, each with what one step (a rare pick:
  // two) gives; Temper, or Back to the picks.
  function renderTemper() {
    var s = ui.S, to = s.tOffer, can = D.temperCan(s);
    $('pk-banner').innerHTML = 'Temper a form<small>Each step grows the form\u2019s own thing (its line says what). Two steps at most: + then ++.' + (to.cost ? ' Costs ' + to.cost + ' gold; you have ' + s.gold + '.' : '') + '</small>';
    $('pk-h').textContent = 'Pick a form';
    $('pk-sub').textContent = to.n === 2 ? 'it gets two steps' : 'it gets one step';
    $('picks').classList.remove('paths');
    $('picks').innerHTML = D.gearOrder(s).map(function (i) {
      var g = s.gear[i], cd = D.card(g, s), ok = can.indexOf(i) >= 0, tt = D.temperText(s, i, to.n);
      return '<button type="button" class="pick temperpick' + (ok ? '' : ' poor') + '" data-i="' + i + '" aria-pressed="' + (i === ui.pickSel) + '"' + (ok ? '' : ' aria-disabled="true"') +
        ' aria-label="' + esc(D.ARMS_BOXN[g.box] + ' box: ' + (ok ? tt.now + '. Tempered: ' + tt.name + ', ' + tt.next : D.armsName(g) + ' is ++ already')) + '">' +
        '<span class="kind">' + esc(D.ARMS_BOXN[g.box]) + '</span><svg viewBox="0 0 24 24" aria-hidden="true" data-tint="' + D.cardCls(g.id) + '"><use href="#i-' + cd.icon + '"/></svg>' +
        '<span><b>' + esc(ok ? D.armsName(g) + ' \u2192 ' + tt.name : D.armsName(g)) + '</b><span>' + esc(ok ? tt.next : 'Already ++.') + '</span></span></button>';
    }).join('');
    $('drop').hidden = true;
    $('pk-note').textContent = 'A Temper stays on its form for the run.';
    $('pk-bag').innerHTML = bag(s);
    var take = $('take'), ok = ui.pickSel >= 0 && can.indexOf(ui.pickSel) >= 0;
    take.hidden = false;
    take.disabled = !ok;
    take.innerHTML = !ok ? 'Pick a form' : 'Temper ' + esc(D.armsName(s.gear[ui.pickSel])) + (to.cost ? ' <span class="sub">' + to.cost + ' gold</span>' : '');
    $('pk-gear').hidden = true;
    $('pass').textContent = 'Back';
    $('pass').classList.remove('primary');
    $('pass').classList.add('ghost');
  }
  function temperGo() {
    if (ui.pickSel < 0 || !D.temperForm(ui.S, ui.pickSel)) return;
    ui.pickSel = -1; ui.dropSel = -1; ui.mapSel = -1;
    save(); render(); window.scrollTo(0, 0);
  }
  function temperBack() { if (!D.temperBack(ui.S)) return; ui.pickSel = -1; ui.dropSel = -1; save(); render(); window.scrollTo(0, 0); }
  function renderPick() {
    if (ui.S.phase === 'notch') { renderNotch(); return; }
    if (ui.S.phase === 'temper') { renderTemper(); return; }
    $('drop-h').innerHTML = 'Drop one card <small>you carry up to ' + D.maxGear(s) + '</small>';
    var s = ui.S, b = $('pk-banner'), locked = s.phase === 'chest' && s.locked;
    if (s.phase === 'path' && s.pathTo && s.xpUp) {   // v1.86.0 a ? event's XP made the weapon +: pick its path, then the map
      var xu = s.xpUp;
      b.innerHTML = 'Your weapon grows<small>+' + D.XP_EV + ' XP from the event</small><span class="wup" id="pk-wup">' + ic(D.CARDS[xu.id].icon, D.cardCls(xu.id)) + esc(xu.to) + ' !<span class="sr-only"> Your ' + esc(xu.from) + ' is now ' + esc(xu.to) + '.</span></span>';
    } else if ((s.phase === 'reward' || s.phase === 'path') && s.won) {
      var w = s.won, got = ['+' + w.points + ' points', '+' + w.gold + ' gold'];
      if (w.xp) got.push('+' + w.xp + ' XP');   // v1.86.0
      if (w.key) got.push('+1 key');
      got.push('+' + w.hp + ' max health');
      if (w.heal) got.push('heal ' + w.heal);   // v1.35.0: an elite or a boss won heals
      if (w.quests) got.push('Quest done');   // v1.39.0
      if (w.art) got.push('+' + esc(D.ARTS[w.art].name) + ' (Bold Detour)');   // v1.63.0
      if (w.quests && !w.qShown) { w.qShown = true; toast(w.quests.map(function (q) { return q.msg; }).join(' '), qToast(w.quests)); }
      b.innerHTML = (w.kind === 'elite' ? 'Elite ' : '') + esc(foeName(w.foe)) + ' beaten<small>' + w.turns + (w.turns === 1 ? ' turn' : ' turns') + '</small>' +
        '<span class="loot">' + got.map(function (g) { return '<span>' + g + '</span>'; }).join('') + '</span>' +
        // v1.25.0: the boss made your starting weapon + (floor 1) or ++ (floor 2).
        (w.wup ? '<span class="wup" id="pk-wup">' + ic(D.CARDS[w.wup.id].icon, D.cardCls(w.wup.id)) + esc(w.wup.to) + (w.wup.pathName ? ' \u00b7 ' + esc(w.wup.pathName) : '') + ' !<span class="sr-only"> Your ' + esc(w.wup.from) + ' is now ' + esc(w.wup.to) + ': ' + esc(D.cardText(w.wup.g || { id: w.wup.id, up: w.wup.to.slice(-2) === '++' ? 2 : true })) + '.</span></span>' : '');
    } else if (locked) b.innerHTML = 'A locked chest<small>You need a key. Some foes carry one (the key mark on the map).</small>';
    else if (s.phase === 'chest') b.innerHTML = 'A chest<small>You used a key. Pick one thing from it.</small>';
    else if (s.gc) { var gp = Math.floor(Mt.goldWon(s) / Mt.GOLD_PIP); b.innerHTML = 'Gold Camp<small>Buy as many as your gold pays for. No sleep here.</small><span class="loot"><span id="gc-left">Gold left: ' + s.gold + ' \u2192 ' + gp + (gp === 1 ? ' Pip' : ' Pips') + ' at the end</span></span>'; }   // floor 4
    else b.innerHTML = 'A quiet camp<small>Pick one only. An upgrade costs ' + D.upCost(s) + ' gold. You have ' + s.gold + ' gold.</small>';
    if (s.phase === 'path') { renderPaths(s); return; }
    $('picks').classList.remove('paths');
    $('pk-note').hidden = false; $('pk-bag').hidden = false; $('pass').hidden = false;
    $('pk-h').textContent = locked ? 'Nothing to take' : s.gc ? 'Buy' : 'Pick one';
    $('pk-sub').textContent = locked ? 'walk on' : s.gc ? (s.offer.length ? 'each buy stays open' : 'nothing left to buy') : 'the rest are gone';
    $('picks').innerHTML = s.offer.map(function (o, i) {
      var t = D.offerText(o, s), no = D.cantTake(s, i), card = o.t === 'gear' || o.t === 'up' ? { id: o.id, up: o.t === 'up' || !!o.up } : null;
      var hn = card ? hints(s, card, o.t === 'up' ? heldAt(s, o.id) : -1) : null;   // v1.76.0
      // v1.77.0 a belt item (Shift Step, Sudden Grove): no type or die strip (it takes no die); a belt tag instead.
      var bt = o.t === 'item' || o.t === 'itemup';
      if (bt) hn = { html: '<span class="hints"><span class="hk">' + ic('leaf') + 'Belt: no slot, no die</span></span>', say: '' };
      return '<button type="button" class="pick' + (no ? ' poor' : '') + (o.t === 'art' ? ' art' : '') + (card ? ' typed' : '') + '" data-i="' + i + '" aria-pressed="' + (i === ui.pickSel) + '"' + (no ? ' aria-disabled="true"' : '') +
        (card ? ' aria-label="' + esc(t.kind + ': ' + t.name + ' (' + D.typesText(card) + '). ' + (no || t.text) + (hn.say ? ' ' + hn.say : '')) + '"' : '') + '>' + (card ? tyStrip(D.cardTypes(card)) : '') + '<span class="kind">' + esc(t.kind) + '</span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"' + ((o.t === 'gear' || o.t === 'up' || bt) && D.cardCls(o.id) ? ' data-tint="' + D.cardCls(o.id) + '"' : '') + '><use href="#i-' + (o.t === 'up' ? D.CARDS[o.id].icon : t.icon) + '"/></svg>' +
        '<span><b>' + esc(t.name) + (card ? tyMark(D.cardTypes(card)) : '') + '</b><span>' + (no ? esc(no) : i === ui.pickSel ? esc(t.text) : bH(t.text)) + '</span>' + (hn ? hn.html : '') + '</span></button>';
    }).join('');
    var needDrop = ui.pickSel >= 0 && D.needsDrop(s, ui.pickSel);
    $('drop').hidden = !needDrop;
    if (needDrop) {
      // v1.34.0 (#2): your gear as the fight shows it (2 a row, the same order), each card with what it does.
      $('drop-list').innerHTML = D.gearOrder(s).map(function (i) {
        var g = s.gear[i], c = D.card(g, s), full = D.cardText(g, null, s), on = i === ui.dropSel;
        // v1.25.0: the starting weapon cannot be dropped.
        if (D.locked(s, i)) return '<button type="button" class="eq gcard locked ty-' + c.types.join(' ty-') + '" disabled aria-label="' + esc(c.name + ': ' + full) + ', your starting weapon: locked">' + cardHead(s, i) + '<p>' + bH(full) + '</p><span class="tagline">' + ic('lock') + 'Locked</span></button>';
        return '<button type="button" class="eq gcard ty-' + c.types.join(' ty-') + '" data-drop="' + i + '" aria-pressed="' + on + '" aria-label="' + esc('Drop ' + c.name + ': ' + full) + '">' + cardHead(s, i) + '<p>' + (on ? esc(full) : bH(full)) + '</p></button>';
      }).join('');
    }
    $('pk-note').textContent = 'You carry ' + s.gear.length + ' of ' + D.maxGear(s) + ' cards.' + (s.gear.length >= D.maxGear(s) ? ' New gear means you drop one.' : '');
    $('pk-bag').innerHTML = bag(s);
    var take = $('take'), boss = D.atBoss(s);
    var where = s.gc ? 'and stay' : boss ? 'on to floor ' + (s.floor + 1) : 'back to the map';
    take.hidden = locked;
    if (ui.pickSel < 0) { take.disabled = true; take.innerHTML = 'Pick one'; }
    else {
      take.disabled = needDrop && ui.dropSel < 0;
      take.innerHTML = (needDrop && ui.dropSel < 0 ? 'Pick a card to drop' : 'Take ' + esc(D.offerText(s.offer[ui.pickSel], s).name)) + ' <span class="sub">' + where + '</span>';
    }
    $('pk-gear').hidden = s.phase !== 'rest';   // at a camp
    $('pass').textContent = locked || s.gc ? 'Walk on' : D.passGold(s) ? 'Take ' + D.PASS_GOLD + ' gold instead' : 'Take nothing';   // v1.39.0 (#11)
    $('pass').classList.toggle('primary', locked || (s.gc && !s.offer.length));
    $('pass').classList.toggle('ghost', !(locked || (s.gc && !s.offer.length)));
  }
  // v1.56.0 the path pick: two cards side by side (Path A, Path B), then Take.
  function renderPaths(s) {
    var g = s.gear[0], cn = D.card(g).name, ch = D.pathChoices(s);
    // v1.72.0: each card shows its ++ too; it comes with the next boss, none after the last floor's.
    var nf = s.xpN < D.XP_AT.length ? '++ at ' + D.XP_AT[s.xpN] + ' XP:' : '';   // v1.86.0 XP (was: after the next floor's boss)
    $('pk-h').textContent = 'Pick a path';
    $('pk-sub').textContent = 'for the run';
    $('picks').classList.add('paths');
    $('picks').innerHTML = ch.map(function (x, i) {
      var full = D.cardText(x.card, null, s), t = full.slice(x.name.length + 2), br = Mt && Mt.branchName ? Mt.branchName(g.id, x.k) : '';
      t = t.charAt(0).toUpperCase() + t.slice(1);
      var t2 = nf ? plusPlus(t, D.cardText({ id: g.id, up: 2, path: x.k }, null, s).slice(x.name.length + 2)) : '';
      return '<button type="button" class="pick path" data-i="' + i + '" data-path="' + x.k + '" aria-pressed="' + (i === ui.pickSel) + '" aria-label="' + esc('Path ' + x.k + (br ? ', ' + br : '') + ': ' + x.name + '. ' + cn + ': ' + t + '.' + (t2 ? ' ' + nf + ' ' + t2 + '.' : '')) + '">' +
        '<span class="kind">Path ' + x.k + (br ? ' \u00b7 ' + esc(br) : '') + '</span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" data-tint="' + D.cardCls(g.id) + '"><use href="#i-' + D.CARDS[g.id].icon + '"/></svg>' +
        '<span><b>' + esc(x.name) + '</b><span>' + esc(t) + '.</span>' +
        (t2 ? '<span class="pp"><i>' + esc(nf) + '</i> ' + esc(t2) + '.</span>' : '') + '</span></button>';
    }).join('');
    $('drop').hidden = true; $('pk-gear').hidden = true; $('pass').hidden = true;
    $('pk-note').hidden = true; $('pk-bag').hidden = true;
    var take = $('take');
    take.hidden = false;
    if (ui.pickSel < 0) { take.disabled = true; take.innerHTML = 'Pick a path'; }
    else { take.disabled = false; take.innerHTML = 'Take ' + esc(ch[ui.pickSel].name) + ' <span class="sub">' + esc(cn) + '</span>'; }
  }
  // A path's ++ text without the sentences it shares with the + text ('Deal X. A 6 deals 4 more' -> 'A 6 deals 4 more').
  function plusPlus(t1, t2) {
    t2 = t2.charAt(0).toUpperCase() + t2.slice(1);
    var a = t1.split('. '), b = t2.split('. '), i = 0;
    while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
    return b.slice(i).join('. ');
  }
  // v1.62.0 notches
  function cutNotch() {
    var k = ui.pickSel, c = ui.dropSel, no = ui.S.nOffer;
    if (!no || k < 0 || c < 0) return;
    var id = no.list[k], nm = D.card(ui.S.gear[c], ui.S).name;
    if (!D.cutNotch(ui.S, k, c)) { toast(D.cantNotch(ui.S, k, c)); return; }
    ui.pickSel = -1; ui.dropSel = -1; ui.mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
    toast(D.NOTCHES[id].name + ' is cut into your ' + nm + '.');
  }
  function notchBack() {
    if (!D.notchBack(ui.S)) return;
    ui.pickSel = -1; ui.dropSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
  }
  // ---- Trail Gifts (v1.63.0): the pick at the start of floors 2 and 3 ----
  var giftSel = -1;
  function renderGift() {
    var s = ui.S, o = s.giftOffer || [];
    if (giftSel >= o.length) giftSel = -1;
    $('gf-banner').innerHTML = 'Floor ' + s.floor + ': Trail Gifts<small>A gift on the trail. Pick one; it lasts the run.</small>';
    $('gifts-pick').innerHTML = o.map(function (id, i) {
      var g = D.GIFTS[id], up = D.giftUp(s, id), on = i === giftSel;
      return '<button type="button" class="gcard k-' + g.kind + '" data-g="' + i + '" aria-pressed="' + on + '" aria-label="' + esc(g.name + ' (' + GIFT_KIND[g.kind] + '). ' + up + (g.down ? ' But: ' + g.down : '')) + '">' +
        '<span class="gtag" aria-hidden="true">' + ic(g.icon) + '<i class="gtag-bow">' + ic('gift') + '</i></span>' +
        '<span class="gc-t"><span class="kind" aria-hidden="true">' + GIFT_KIND[g.kind] + '</span><b>' + esc(g.name) + '</b><span class="gup">' + (on ? esc(up) : bH(up)) + '</span>' +
        (g.down ? '<span class="gdown">But: ' + (on ? esc(g.down) : bH(g.down)) + '</span>' : '') + '</span></button>';
    }).join('');
    $('gf-held').innerHTML = (s.gifts || []).length ? 'Your gifts: ' + D.giftList(s).map(function (x) { return esc(x.g.name); }).join(', ') : '';
    var b = $('gf-take');
    b.disabled = giftSel < 0;
    b.innerHTML = giftSel < 0 ? 'Pick a gift' : 'Take ' + esc(D.GIFTS[o[giftSel]].name) + ' <span class="sub">on to the map</span>';
  }
  var GIFT_KIND = { safe: 'Safe', strong: 'Strong', odd: 'Odd' };
  function takeGift() {
    if (!ui.S || giftSel < 0) return;
    var id = ui.S.giftOffer[giftSel];
    if (!D.takeGift(ui.S, giftSel)) return;
    giftSel = -1; ui.mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
    toast(D.GIFTS[id].name + ': yours for the run.');
  }
  // ---- event room (v1.47.0): the scene, then one button a choice (a card step: one a card, then Back) ----
  function renderEvent() {
    var s = ui.S, e = D.eventOf(s);
    $('ev-h').textContent = e.name;
    evArt(s.ev.id);
    $('ev-scene').textContent = D.eventAsk(s);
    $('ev-lines').innerHTML = D.eventLines(s).map(function (l, i) {
      var g = l.card != null ? s.gear[l.card] : null, c = g ? D.card(g, s) : null, hn = g ? hints(s, g, l.card) : null;   // v1.76.0 hints
      return '<button type="button" class="pick' + (l.why ? ' poor' : '') + (g ? ' typed' : '') + '" data-ev="' + i + '"' + (l.why ? ' aria-disabled="true"' : '') +
        ' aria-label="' + esc(l.say + (l.why ? '. ' + l.why : l.sub ? ': ' + l.sub : '') + (hn && hn.say ? '. ' + hn.say : '')) + '">' + (g ? tyStrip(c.types) : '') +
        (g ? '<svg viewBox="0 0 24 24" aria-hidden="true"' + (D.cardCls(g.id) ? ' data-tint="' + D.cardCls(g.id) + '"' : '') + '><use href="#i-' + c.icon + '"/></svg>' : '') +
        '<span><b>' + esc(l.say) + '</b><span>' + (l.why ? esc(l.why) : g ? bH(D.cardText(g, null, s)) : esc(l.sub)) + '</span>' + (hn ? hn.html : '') + '</span></button>';
    }).join('');
    $('ev-bag').innerHTML = bag(s);
  }
  // v1.171.0 the event's picture (event-art.js) at the top of the card, on the floor's colours.
  function evArt(id) {
    var ok = window.PCEvent && PCEvent.draw($('ev-art'), id, ui.S.floor || 1);
    $('ev-artbox').hidden = !ok;
  }
  // Foe dice round 2: 'A dark stair' after the floor 3 boss (level 3 with a threat), on the event screen.
  function renderStair() {
    $('ev-h').textContent = 'A dark stair';
    evArt('stair');
    $('ev-scene').textContent = 'The ' + foeName('king') + ' is beaten: the run is won. Behind its throne, steps go down into the dark. Go down?';
    var lines = [{ say: 'Go down', sub: 'Floor 4 \u00b7 Secret: a Gold Camp, a camp, then the ' + foeName(D.deepBoss(cur().seed)) + '. Win: +' + D.DEEP_PIPS + ' Pips and a Deep mark. Lose: still won.' }, { say: 'End the run', sub: 'Keep the win as it is.' }];
    $('ev-lines').innerHTML = lines.map(function (l, i) { return '<button type="button" class="pick" data-ev="' + i + '" aria-label="' + esc(l.say + ': ' + l.sub) + '"><span><b>' + esc(l.say) + '</b><span>' + esc(l.sub) + '</span></span></button>'; }).join('');
    $('ev-bag').innerHTML = bag(ui.S);
  }
  function eventTap(i) {
    if (ui.S && ui.S.phase === 'stair') { if (!D.stair(ui.S, i === 0)) return; ui.mapSel = -1; save(); if (ui.S.phase === 'over') { finish(); return; } render(); window.scrollTo(0, 0); return; }
    if (!ui.S || ui.S.phase !== 'event') return;
    var l = D.eventLines(ui.S)[i], b = document.querySelector('#ev-lines [data-ev="' + i + '"]');
    if (l && l.why) { toast(l.why); shake(b); return; }
    var out = D.eventPick(ui.S, i);
    if (out === false) return;
    ui.mapSel = -1;
    save();
    if (ui.S.phase === 'over') { finish(); return; }
    render();
    if (out) { if (ui.S.phase === 'fight') say(out); else toast(out); }
    if (ui.S.phase === 'fight') turnHello(true);
    window.scrollTo(0, 0);
  }
  function take(i) {
    if (ui.S && ui.S.phase === 'path') {
      if (i < 0 || !D.pickPath(ui.S, i ? 'B' : 'A')) return;
      ui.pickSel = -1; save(); render(); window.scrollTo(0, 0);
      return;
    }
    if (!ui.S || !D.take(ui.S, i, ui.dropSel)) return;
    recHook(function () { return DS.picked(REC, i); });
    ui.pickSel = -1; ui.dropSel = -1; ui.mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
  }

  // ---- gear order (v1.24.0): a list of your cards; drag by the dots, or the up / down buttons ----
  function openGear() { if (!ui.S || D.cantMoveGear(ui.S)) return; ui.gearOpen = true; render(); window.scrollTo(0, 0); $('gs-done').focus(); }
  function closeGear() {
    var back = ui.S && ui.S.phase === 'map' ? 'map-gear' : 'pk-gear';
    ui.gearOpen = false; ui.gearDrag = null; render();
    if ($(back) && !$(back).hidden) $(back).focus();
  }
  function renderGearSheet() {
    var s = ui.S, o = D.gearOrder(s), n = o.length;
    // v1.34.0 (#2): 2 a row, the order and look of the fight (1 2 / 3 4 / 5 6); arrows move a card earlier or later.
    $('gorder').innerHTML = o.map(function (c, p) {
      var g = s.gear[c], cd = D.card(g), nm = esc(cd.name), lock = D.locked(s, c), top = D.locked(s, 0) ? 1 : 0;
      var head = '<span class="gi-main"><span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + nm + tyMark(cd.types) + '</b><span class="need">' + (cd.spell ? D.costText(g) : D.needText(D.needOf(s, c))) + '</span></span>' +
        '<span class="gi-t"><span class="sr-only">' + (p + 1) + ' of ' + n + ', ' + esc(D.typesText(g)) + (lock ? ', your starting weapon, locked first' : '') + '. </span>' + bH(D.cardText(g, null, s)) + '</span></span>';
      // v1.25.0: the starting weapon is locked first: a lock instead of the dots, no move buttons.
      if (lock) return '<li class="gitem locked" data-p="' + p + '" data-id="' + g.id + '">' + tyStrip(cd.types) +
        '<span class="gi-lock" aria-hidden="true">' + ic('lock') + '</span>' + head + '<span class="gi-mv"><span class="gi-lockt">Locked</span></span></li>';
      return '<li class="gitem' + (ui.gearDrag && ui.gearDrag.p === p ? ' dragging' : '') + '" data-p="' + p + '" data-id="' + g.id + '">' + tyStrip(cd.types) +
        '<span class="grip" data-grip="' + p + '" aria-hidden="true">' + ic('grip') + '</span>' + head +
        '<span class="gi-mv">' +
        '<button type="button" class="btn mv" data-mv="' + p + '" data-dir="up"' + (p <= top ? ' disabled' : '') + ' aria-label="Move ' + nm + ' earlier">' + ic('left') + '</button>' +
        '<button type="button" class="btn mv" data-mv="' + p + '" data-dir="down"' + (p === n - 1 ? ' disabled' : '') + ' aria-label="Move ' + nm + ' later">' + ic('right') + '</button>' +
        '</span></li>';
    }).join('');
  }
  // Move the card at place `from` to `to`; dir: the button used (focus stays on it, or its pair at an end).
  function moveGear(from, to, dir) {
    if (!D.moveGear(ui.S, from, to)) return false;
    save();
    if (ui.gearDrag) ui.gearDrag.p = to;
    renderGearSheet();
    var c = D.gearOrder(ui.S)[to];
    $('gorder-live').textContent = D.card(ui.S.gear[c]).name + ': ' + (to + 1) + ' of ' + ui.S.gear.length + '.';
    if (dir) {
      var b = document.querySelector('#gorder [data-mv="' + to + '"][data-dir="' + dir + '"]');
      if (!b || b.disabled) b = document.querySelector('#gorder [data-mv="' + to + '"][data-dir="' + (dir === 'up' ? 'down' : 'up') + '"]');
      if (b) b.focus();
    }
    return true;
  }
  // The place in the grid under a screen point (a drag): the card whose middle is nearest (v1.34.0: 2 a row).
  function gearAt(x, y) {
    var items = document.querySelectorAll('#gorder .gitem'), at = -1, best = Infinity;
    Array.prototype.forEach.call(items, function (li, p) { var r = li.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)); if (d < best) { best = d; at = p; } });
    return at;
  }
  // A card's head as the fight draws it: type strip, icon, name, type mark, the need box.
  function cardHead(s, c) {
    var g = s.gear[c], cd = D.card(g, s), box = cd.spell ? D.costText(g) : D.needText(D.needOf(s, c));
    return tyStrip(cd.types) + '<span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + esc(cd.name) + tyMark(cd.types) + '</b><span class="eq-r"><span class="need' + (cd.spell ? ' cost' : '') + '">' + esc(box) + '</span></span></span>';
  }
  // Card names on How to play (v1.24.0): the type tags in front, from the card data.
  // Danger levels on How to play (v1.25.0): each level's own rule and everything in effect, from D.LEVELS.
  function howtoLevels() {
    var tb = $('howto-levels');
    if (!tb) return;
    tb.innerHTML = D.LEVELS.map(function (l) {
      return '<tr><td>' + esc(l.zen ? 'Zen' : String(l.n)) + '</td><td>' + esc(l.rule) + '</td><td>' + esc(D.levelSum(l.n).join(', ')) + '</td><td>' + (l.zen ? 'no score' : '\u00d7' + l.mult) + '</td></tr>';
    }).join('');
  }
  // Foe traits on How to play (v1.31.0): by floor, from D.TRAITS.
  function howtoTraits() {
    var tb = $('howto-traits');
    if (!tb) return;
    tb.innerHTML = D.TRAIT_IDS.map(function (id) {
      var x = D.TRAITS[id];
      var own = Object.keys(D.FOES).filter(function (k) { return D.FOES[k].tr && D.FOES[k].tr.indexOf(id) >= 0; }).map(function (k) { return D.FOES[k].name; });   // v1.93.0 bosses-3
      var fl = x.stage === 9 ? (own.length ? own.join(', ') : 'new bosses') : (x.stages || [x.stage]).join(', ') + (x.boss ? ' (boss' + (x.lv ? ', level ' + x.lv + '+' : '') + ')' : '');
      var el = Object.keys(D.ELITE_TR).filter(function (k) { return D.ELITE_TR[k].indexOf(id) >= 0; });
      if (el.length) fl += '; elites floor ' + el.join(', ') + ' (level 2+)';
      return '<tr><th>' + esc(x.name) + '</th><td>' + esc(fl) + '</td><td>' + esc(x.text) + '</td></tr>';
    }).join('');
  }
  // v1.33.0: weapon − and pacts on How to play, from the card and pact data.
  function howtoV133() {
    var mt = $('howto-minus-t'), pt = $('howto-pacts-t'), sg = $('howto-sig-t');
    if (sg) sg.innerHTML = Mt.SIGS.map(function (x) { return '<tr><th>' + esc(x.name) + ' <small>' + esc(D.cls(x.cls).name) + '</small></th><td>' + esc(x.up) + '</td><td>' + esc(x.down) + '</td><td>' + esc(x.task) + '</td></tr>'; }).join('');   // v1.87.0
    if (mt) mt.innerHTML = D.WEAPONS.concat(D.BOWS, D.STAFFS, D.SHIELDS).map(function (w) { return '<tr><th>' + esc(w.name + '-') + '</th><td>' + esc(D.minusText(w.id)) + '</td></tr>'; }).join('');
    if (pt) pt.innerHTML = Mt.PACTS.map(function (p) { var f = Mt.pactFor(p); return '<tr><th>' + esc(p.name) + '</th><td>' + esc(p.up) + (f ? ' <small>' + esc(f) + '</small>' : '') + '</td><td>' + esc(p.down) + '</td><td>' + esc(Mt.ach(p.id).text) + '</td></tr>'; }).join('');   // v1.38.0 challenge
  }
  function howtoTypes() {
    Array.prototype.forEach.call(document.querySelectorAll('#howto th[data-card]'), function (th) {
      if (th.querySelector('.tym') || !D.CARDS[th.dataset.card]) return;
      th.insertAdjacentHTML('beforeend', tyMark(D.cardTypes(th.dataset.card)));
      th.insertAdjacentHTML('beforeend', '<span class="sr-only"> (' + esc(D.typesText(th.dataset.card)) + ')</span>');
    });
  }

  // ---- v1.85.0 the Pip shop (user): buy one-run items with Pips; the next run carries them on its belt ----
  function kitWords(st) { return Object.keys(st.kit || {}).map(function (id) { return D.SHOP[id].name + ' \u00d7' + st.kit[id]; }).join(', '); }
  function openShop() { ui.T = null; ui.sel = -1; renderShop(); show('shop'); window.scrollTo(0, 0); }
  function renderShop() {
    var st = metaRead(), open = Mt.treeOpen(lvRead()), kt = Mt.kitTypes(st), k = st.kit || {};
    $('sh-pips').textContent = st.pips + ' Pips';
    $('sh-note').textContent = !open ? 'Win a run (any level) to open the shop. Every run earns Pips, win or lose.'
      : 'Items for your next run: ' + kt + ' kinds at most' + (kt > Mt.KIT_TYPES ? ' (Packrat)' : '') + ', up to ' + D.SHOP_MAX_N + ' of each. In a fight, tap one on your belt to use it up. What the run does not use is gone at its end.';
    $('sh-bag').textContent = open ? 'Your bag: ' + (Mt.kitN(st) ? kitWords(st) : 'empty') + ' (' + Mt.kitN(st) + ' of ' + kt + ' kinds)' : '';
    $('sh-list').innerHTML = open ? D.SHOP_IDS.map(function (id) {
      var x = D.SHOP[id], n = k[id] || 0, why = Mt.cantShop(st, id);
      return '<li class="shitem' + (n ? ' have' : '') + '"><span class="shic" aria-hidden="true">' + ic(x.icon) + '</span><div class="shtx"><b>' + esc(x.name) + '</b> <span class="shcost">' + x.cost + ' Pips</span><small>' + bH(x.text) + '</small></div>' +
        '<div class="shqty"><button type="button" class="btn shminus" data-back="' + id + '"' + (n ? '' : ' disabled') + ' aria-label="' + esc('Take back one ' + x.name + ' (' + x.cost + ' Pips back)') + '">\u2212</button>' +
        '<span class="shn" aria-label="' + esc(n + ' in your bag') + '">\u00d7' + n + '</span>' +
        '<button type="button" class="btn shplus" data-buy="' + id + '"' + (why ? ' aria-disabled="true"' : '') + ' aria-label="' + esc('Buy one ' + x.name + ' for ' + x.cost + ' Pips' + (why ? '. ' + why : '')) + '">+</button></div></li>';
    }).join('') : '';
  }
  function shopTap(e) {
    var b = e.target.closest('[data-buy],[data-back]'); if (!b) return;
    var st = metaRead(), id = b.dataset.buy || b.dataset.back, x = D.SHOP[id], ok;
    if (b.dataset.buy) { var why = Mt.cantShop(st, id); if (why) { toast(why); shake(b); return; } ok = Mt.shopBuy(st, id); }
    else ok = Mt.shopBack(st, id);
    if (!ok) return;
    metaWrite(st);
    renderShop();
    $('sh-live').textContent = (b.dataset.buy ? x.name + ' bought. ' : x.name + ' back. ') + st.pips + ' Pips left. ' + x.name + ' \u00d7' + ((st.kit && st.kit[id]) || 0) + '.';
    var nb = document.querySelector('#sh-list [data-' + (b.dataset.buy ? 'buy' : 'back') + '="' + id + '"]');
    if (nb && !nb.disabled) nb.focus(); else { nb = document.querySelector('#sh-list [data-buy="' + id + '"]'); if (nb) nb.focus(); }
  }

  // ---- hero tree (v1.29.0) ----
  // v1.32.0: a class tab has a subtab row: its class tree and its 4 weapon trees (treeSub[class]: 'class' or a weapon id).
  // v1.34.0: the tree is a node map (the approved mock): tap a node for the buy sheet; buy only from the sheet.
  var treeTab = 'common', treeSub = {}; ui.treeOpenId = null; var treeFrom = null, treeCls = '';   // treeCls: the class last shown (v1.58.0)
  function openTree() { ui.T = null; ui.sel = -1; ui.treeOpenId = null; renderTree(); show('tree'); window.scrollTo(0, 0); }
  // The tree shown now: 'common', a class id or a weapon id.
  function shownTree() { var sub = treeSub[treeTab]; return treeTab !== 'common' && sub && sub !== 'class' ? sub : treeTab; }
  // 'owned' | 'taken' | 'can' | 'locked' (locked: any cantBuy reason but Taken).
  function nodeState(st, lv, n) { return Mt.owns(st, n.id) ? 'owned' : Mt.takenBy(st, n.id) ? 'taken' : Mt.cantBuy(st, lv, n.id) ? 'locked' : 'can'; }
  function treeCount(st, lv, trees) {
    var o = 0, all = 0, can = false;
    trees.forEach(function (t) { if (!Mt.tabOpen(st, lv, t)) return; Mt.treeNodes(t).forEach(function (n) { all++; if (Mt.owns(st, n.id)) o++; else if (!Mt.cantBuy(st, lv, n.id)) can = true; }); });
    return { o: o, all: all, can: can };
  }
  function treeName(t) { return t === 'common' ? 'Common' : t === 'pact' ? 'Pacts' : Mt.isWeaponTree(t) ? D.weapon(t).name : D.cls(t).name; }
  // The trees a top tab counts: a class tab its class tree + its weapon trees.
  // v1.94.0: the secret Armsmaster's tree shows once it is open.
  function wTrees(id) { return Mt.weaponTrees(id).filter(function (w) { return !D.weapon(w).secret || Mt.armsCheck(metaRead()); }); }
  function tabTrees(id) { return id === 'common' || id === 'pact' ? [id] : [id].concat(wTrees(id)); }
  // Pacts (v1.33.0): no lines, 3 a row in list order.
  function pactLay(nodes) { var pos = {}; nodes.forEach(function (n, i) { pos[n.id] = [[0.17, 0.5, 0.83][i % 3], Math.floor(i / 3)]; }); return { pos: pos, rows: Math.ceil(nodes.length / 3), lane: 0.3 }; }
  // Layout: x = a share of the field, y = a row (84 px apart); 34 px nodes.
  var TR_RH = 84, TR_ND = 34;
  // v1.85.0 a branch: boxes by row (dice-meta.js n.row), 2 a row at most in 2 lanes; a lone box sits in the middle, or in
  // its lane (n.col 0 / 1) to keep its line straight. Each pick pair gets its 'or' bar.
  var TR_X = [0.23, 0.77];
  function layBranch(nodes) {
    var pos = {}, rows = 0, picks = {}, cap = null;
    nodes.forEach(function (n) {
      var same = nodes.filter(function (x) { return x.row === n.row; }), k = same.indexOf(n);
      pos[n.id] = [same.length > 1 ? TR_X[k] : n.col != null ? TR_X[n.col] : 0.5, n.row];
      rows = Math.max(rows, n.row + 1);
      if (n.pick) (picks[n.pick] = picks[n.pick] || []).push(n.id);
      if (n.tier === 3) cap = n.id;
    });
    return { pos: pos, rows: rows, lane: 0.44, picks: Object.keys(picks).map(function (k) { return picks[k]; }), cap: cap };
  }
  // The Common tree (no branches): hand-placed, 3 lanes, 8 rows. shortcut: a new Common node needs a spot here.
  var TR_COMMON = { trail: [0.5, 0], tough1: [0.17, 0], tough2: [0.17, 1], tough3: [0.17, 2], tough4: [0.17, 3], up: [0.17, 4], up2: [0.17, 5],
    fire: [0.5, 1], fire2: [0.5, 2], guard: [0.5, 3], guard2: [0.5, 4], honed: [0.5, 5],
    purse: [0.83, 0], purse2: [0.83, 1], haggle: [0.83, 2], roll: [0.83, 3], roll2: [0.83, 4], look: [0.83, 5],
    clean: [0.17, 6], clean2: [0.17, 7], knife: [0.5, 6], clean3: [0.5, 7] };
  function treeField(st, lv, nodes, L) {
    var h = (L.rows - 1) * TR_RH + TR_ND + 34, lines = '', html = '';
    var stOf = {};
    nodes.forEach(function (n) { stOf[n.id] = nodeState(st, lv, n); });
    nodes.forEach(function (n) {
      var p = L.pos[n.id];
      n.req.concat(n.any || []).forEach(function (r) {
        var q = L.pos[r]; if (!q) return;
        var on = stOf[r] === 'owned' && stOf[n.id] === 'owned', off = stOf[n.id] === 'taken' || stOf[r] === 'taken';
        lines += '<line class="' + (on ? 'on' : off ? 'off' : '') + '" x1="' + q[0] * 100 + '%" y1="' + (q[1] * TR_RH + TR_ND / 2) + '" x2="' + p[0] * 100 + '%" y2="' + (p[1] * TR_RH + TR_ND / 2) + '"/>';
      });
    });
    (L.picks || []).forEach(function (pk) {
      var a = L.pos[pk[0]], b = L.pos[pk[1]], y = a[1] * TR_RH + TR_ND / 2;
      lines += '<line class="orbar" x1="' + a[0] * 100 + '%" y1="' + y + '" x2="' + b[0] * 100 + '%" y2="' + y + '"/>';
      html += '<span class="tor" style="left:' + (a[0] + b[0]) * 50 + '%;top:' + y + 'px" aria-hidden="true">or</span>';
    });
    nodes.forEach(function (n) {
      var p = L.pos[n.id], s = stOf[n.id], tk = s === 'taken' ? Mt.takenBy(st, n.id) : null;
      var shut = n.sig && s !== 'owned' && !Mt.achDone(st, n.id);   // v1.87.0 a signature box still behind its task
      var pon = n.tree === 'pact' && s === 'owned' ? (Mt.pactOn(st, n.id) ? ' pon' : ' poff') : '';   // v1.88.2 the pact switch
      var say = n.name + '. ' + (pon ? (pon === ' pon' ? 'Held, on' : 'Held, off') : s === 'owned' ? 'Owned' : s === 'taken' ? 'Taken: ' + tk.name : shut ? 'Locked: ' + Mt.ach(n.id).text : s === 'can' ? n.cost + ' Pips, can buy' : n.cost + ' Pips, locked') + '.';
      html += '<button type="button" class="tnode ' + s + pon + (n.id === L.cap ? ' cap' : '') + (n.sig ? ' sig' : '') + '" data-node="' + n.id + '" style="left:' + p[0] * 100 + '%;top:' + p[1] * TR_RH + 'px" aria-haspopup="dialog" aria-expanded="' + (ui.treeOpenId === n.id) + '" aria-label="' + esc(say) + '">' +
        '<span class="tnd ' + s + '" aria-hidden="true">' + (shut ? ic('lock') : s === 'can' || s === 'locked' ? n.cost : pon === ' poff' ? 'Off' : '') + '</span><span class="tnm" aria-hidden="true">' + esc(n.name) + '</span></button>';
    });
    return '<div class="tfield' + (L.narrow ? ' narrow' : '') + '" style="height:' + h + 'px;--lane:' + L.lane * 100 + '%"><svg class="tedges" aria-hidden="true">' + lines + '</svg>' + html + '</div>';
  }
  // v1.87.0 the class's signature box (dice-meta.js M.SIGS): a full-width panel under the two branches, its task in words.
  function sigPanel(st, lv, nodes) {
    var n = nodes.filter(function (x) { return x.sig; })[0];
    if (!n) return '';
    var own = Mt.owns(st, n.id), done = Mt.achDone(st, n.id);
    var line = own ? 'Yours. Every ' + D.cls(n.tree).name + ' run gets it.' : done ? 'Task done \u2713 Buy it for ' + n.cost + ' Pips.' : 'Locked. To open: ' + Mt.ach(n.id).text;
    return '<div class="trbr trsig"><h3 class="trbr-h">' + esc(Mt.branchName(n.tree, 'S')) + ' <small>' + (own ? 1 : 0) + '/1</small></h3>' +
      treeField(st, lv, [n], { pos: (function () { var o = {}; o[n.id] = [0.5, 0]; return o; })(), rows: 1, lane: 0.44 }) +
      '<p class="trsig-task' + (done ? ' ok' : '') + '">' + (done ? '' : ic('lock')) + esc(line) + '</p></div>';
  }
  function tabBtn(attr, id, name, ok, c, on) {
    return '<button type="button" role="tab" ' + attr + '="' + id + '" aria-selected="' + on + '" aria-label="' + esc(name + (ok ? ', ' + c.o + ' of ' + c.all + ' owned' + (c.can ? ', can buy' : '') : ', locked')) + '">' +
      '<span>' + esc(name) + '</span><span class="tab-n">' + (ok ? c.o + '/' + c.all : ic('lock')) + (c.can ? '<i class="tab-dot"></i>' : '') + '</span></button>';
  }
  function renderTree() {
    var st = metaRead(), lv = lvRead(), open = Mt.treeOpen(lv);
    if (Mt.TREES.indexOf(treeTab) < 0) treeTab = 'common';
    var tree = shownTree(), wtree = Mt.isWeaponTree(tree);
    $('tr-pips').textContent = st.pips + ' Pips';
    $('tr-note').textContent = !open ? 'Win a run (any level) to open the hero tree. Every run earns Pips, win or lose: you have ' + st.pips + '.'
      : !Mt.tabOpen(st, lv, treeTab) ? 'Play a run as the ' + D.cls(treeTab).name + ' to open this tree.'
      : wtree && !Mt.tabOpen(st, lv, tree) ? 'Use the ' + D.weapon(tree).name + ' in a run to open its tree.'
      : wtree ? D.weapon(tree).name + ' runs only. Tap a box to see it.'
      : tree === 'pact' ? 'Pacts: strong, each with a downside. Do its challenge to open it, then buy it. ' + Mt.PACT_MAX + ' on at a time: tap one you hold to switch it on or off, free.'
      : 'Tap a box to see it. Every new run gets what you own. A respec gives back ' + Math.round(Mt.REFUND * 100) + '% of the Pips.';
    // v1.58.0 (option C, 5 classes): 3 tabs (Common, Classes, Pacts); under Classes a row of the classes (class colour
    // bar), then Class + its weapon trees. The class tabs keep their ids (data-tab), only their row is new.
    var clsIds = D.CLASSES.map(function (k) { return k.id; }), inCls = clsIds.indexOf(treeTab) >= 0;
    if (inCls) treeCls = treeTab;
    var clsTrees = [].concat.apply([], clsIds.map(tabTrees)), anyCls = clsIds.some(function (id) { return Mt.tabOpen(st, lv, id); });
    $('tr-tabs').innerHTML = ['common', 'classes', 'pact'].map(function (id) {
      return id === 'classes' ? tabBtn('data-tab', 'classes', 'Classes', anyCls, treeCount(st, lv, clsTrees), inCls) : tabBtn('data-tab', id, treeName(id), Mt.tabOpen(st, lv, id), treeCount(st, lv, tabTrees(id)), id === treeTab);
    }).join('');
    $('tr-cls').hidden = !inCls;
    $('tr-cls').innerHTML = inCls ? clsIds.map(function (id) {
      return tabBtn('data-tab', id, treeName(id), Mt.tabOpen(st, lv, id), treeCount(st, lv, tabTrees(id)), id === treeTab).replace('<button ', '<button style="--c: var(--cls-' + id + ')" ');
    }).join('') : '';
    $('tr-crumb').hidden = !inCls;
    $('tr-crumb').innerHTML = inCls ? 'Classes \u203a <b style="color: var(--cls-' + treeTab + ')">' + esc(treeName(treeTab)) + '</b>' + (tree !== treeTab ? ' \u203a ' + esc(treeName(tree)) : '') : '';
    var sub = $('tr-sub'), noSub = treeTab === 'common' || treeTab === 'pact';
    sub.hidden = noSub;
    sub.innerHTML = noSub ? '' : ['class'].concat(wTrees(treeTab)).map(function (x) {
      var t = x === 'class' ? treeTab : x, ok = Mt.tabOpen(st, lv, t) && Mt.tabOpen(st, lv, treeTab);
      return tabBtn('data-sub', x, x === 'class' ? 'Class' : D.weapon(x).name, ok, treeCount(st, lv, ok ? [t] : []), (treeSub[treeTab] || 'class') === x);
    }).join('');
    var nodes = Mt.treeNodes(tree), html;
    if (!open || !Mt.tabOpen(st, lv, treeTab) || !Mt.tabOpen(st, lv, tree)) html = '<div class="tlocknote">' + ic('lock') + '<br>' + esc($('tr-note').textContent) + '</div>';
    else if (tree === 'pact') {
      var held = Mt.pactsHeld(st).length, pon = Mt.pactsOn(st).length;
      html = '<div class="tmap one"><div class="trbr"><h3 class="trbr-h">Pacts <small id="tr-pon">on ' + pon + '/' + Mt.PACT_MAX + (held > pon ? ' \u00b7 held ' + held : '') + '</small></h3>' + treeField(st, lv, nodes, pactLay(nodes)) + '</div></div>';
    } else if (!nodes.some(function (n) { return n.br; })) {
      var c = treeCount(st, lv, [tree]);
      html = '<div class="tmap one"><div class="trbr"><h3 class="trbr-h">' + esc(treeName(tree)) + ' <small>' + c.o + '/' + c.all + '</small></h3>' + treeField(st, lv, nodes, { pos: TR_COMMON, rows: 8, lane: 0.3 }) + '</div></div>';
    } else {
      html = '<div class="tmap">' + ['A', 'B'].map(function (br) {
        var bn = nodes.filter(function (n) { return n.br === br; }), o = bn.filter(function (n) { return Mt.owns(st, n.id); }).length;
        return '<div class="trbr"><h3 class="trbr-h">' + esc(Mt.branchName(tree, br)) + ' <small>' + o + '/' + bn.length + '</small></h3>' + treeField(st, lv, bn, layBranch(bn)) + '</div>';
      }).join('') + sigPanel(st, lv, nodes) + '</div>';
    }
    $('tr-grid').innerHTML = html;
    // v1.33.0: on the Pacts tab the button drops the pacts only. v1.69.0: Respec takes back the tab you are on only
    // (Common, a class, one weapon tree); Reset all trees takes back everything. No node needs one in another tree
    // (tests/logic-dice.test.js checks it), so one tab's respec never leaves another tab's box without its root.
    // v1.85.0: a respec gives back 70% of the Pips paid (Mt.refund, round down); the label says how many.
    var pt = tree === 'pact', has = tabOwned(st, tree), all = st.own.length > 0, back = Mt.refund(st, tree), backAll = Mt.refund(st, null);
    $('tr-respec').disabled = !has;
    $('tr-respec').textContent = pt ? (has ? 'Drop pacts: ' + back + ' Pips back' : 'No pacts held') : 'Respec ' + respecName(tree) + ': ' + (has ? back + ' Pips back' : 'nothing to give back');
    $('tr-reset').disabled = !all;
    $('tr-reset').textContent = all ? 'Reset all trees: ' + backAll + ' Pips back' : 'Reset all trees: nothing to give back';
  }
  // ---- the buy sheet (v1.34.0) ----
  function openTreeSheet(id, from) {
    var st = metaRead(), lv = lvRead(), n = Mt.node(id), s = nodeState(st, lv, n), tk = Mt.takenBy(st, id), why = Mt.cantBuy(st, lv, id);
    ui.treeOpenId = id; treeFrom = from || null;
    var where = treeName(n.tree) + (n.br ? ' \u00b7 ' + Mt.branchName(n.tree, n.br) : '') + (n.tier === 2 ? ' \u00b7 pick one' : n.tier === 3 ? ' \u00b7 last box' : '');
    $('tsh-where').textContent = where;
    $('tsh-state').className = 'tsh-state ' + s;
    var pact = n.tree === 'pact', pk = pact || n.sig, full = pact && s === 'locked' && Mt.tabOpen(st, lv, 'pact') && st.pips >= n.cost && Mt.achDone(st, id);   // full: 2 pacts on (v1.88.2)
    $('tsh-state').textContent = { owned: pact ? 'Held' : 'Owned', can: 'Can buy', locked: 'Locked', taken: 'Taken' }[s];
    $('tsh-name').textContent = n.name;
    $('tsh-name').className = s === 'taken' ? 'struck' : '';
    $('tsh-text').innerHTML = pk ? '' : bH(n.text);   // v1.137.0 Icon text   // v1.35.0 (#6): Short text
    $('tsh-text').hidden = pk;
    var rows = '<dt>Cost</dt><dd>' + n.cost + ' Pips' + (s === 'owned' ? '' : ' <span class="' + (st.pips >= n.cost ? 'ok' : 'no') + '">(you have ' + st.pips + ')</span>') + '</dd>';
    var pre = n.req.map(function (r) { var ok = Mt.owns(st, r); return '<span class="' + (ok ? 'ok' : 'no') + '">' + esc(Mt.node(r).name) + (ok ? ' \u2713' : '') + '</span>'; });
    if (n.any) { var anyOk = n.any.some(function (r) { return Mt.owns(st, r); }); pre.push('<span class="' + (anyOk ? 'ok' : 'no') + '">' + n.any.map(function (r) { return esc(Mt.node(r).name); }).join(' or ') + (anyOk ? ' \u2713' : '') + '</span>'); }
    // v1.33.0 pacts: the upside, the downside and who it fits, in place of Needs.
    // v1.137.2 the Up and But rows as icon lines (the pact's line split at ▼), when both halves are there
    var ud = pk && window.DiceIcons && DiceIcons.ud(wordsOf(n.text) || wordsOf(n.up + (n.down === 'None.' ? '' : ' But: ' + n.down))), udOk = ud && ud.up && !ud.down === (n.down === 'None.');
    if (pk) rows += '<dt>Up</dt><dd class="ok">' + (udOk && lH(ud.up, n.up, { any: 1 }) || esc(n.up)) + '</dd>' + (n.down === 'None.' ? '' : '<dt>But</dt><dd class="no">' + (udOk && lH(ud.down, n.down, { any: 1 }) || esc(n.down)) + '</dd>') + (pact && Mt.pactFor(n) ? '<dt>For</dt><dd>' + esc(Mt.pactFor(n)) + '</dd>' : '');
    // v1.38.0: a pact opens with its challenge (then it still costs Pips).
    var shut = pk && !Mt.owns(st, id) && !Mt.achDone(st, id);
    if (n.sig) rows += '<dt>Open</dt><dd class="tsh-ach' + (shut ? '' : ' ok') + '">' + (shut ? esc(Mt.ach(id).text) + '<br><b class="tsh-prog">Task: not done yet</b>' : 'Task done \u2713') + '</dd>';
    else if (pact) rows += '<dt>Open</dt><dd class="tsh-ach' + (shut ? '' : ' ok') + '">' + (shut ? esc(Mt.ach(id).text) + '<br><b class="tsh-prog">' + esc(Mt.achProgress(st, id)) + '</b>' : Mt.achDone(st, id) ? 'Challenge done \u2713' : 'Held from before. Drop it and it locks.') + '</dd>';
    else rows += '<dt>Needs</dt><dd>' + (pre.length ? pre.join(' + ') : 'Nothing') + '</dd>';
    if (n.pick) { var other = Mt.NODES.filter(function (x) { return x.pick === n.pick && x.id !== id; })[0]; rows += '<dt>Or</dt><dd>' + esc(other.name) + ' (own one, the other shuts)</dd>'; }
    $('tsh-rows').innerHTML = rows;
    var need = n.req.filter(function (r) { return !Mt.owns(st, r); }).map(function (r) { return Mt.node(r).name; });
    if (n.any && !n.any.some(function (r) { return Mt.owns(st, r); })) need.push(n.any.map(function (r) { return Mt.node(r).name; }).join(' or '));
    var b = $('tsh-buy'), sw = $('tsh-sw'), hasSw = pact && s === 'owned', pOn = hasSw && Mt.pactOn(st, id), swNo = hasSw && !pOn && Mt.cantSwitch(st, id, true);
    // v1.88.2 a held pact: the switch in place of Buy (free, any time; the next run gets it).
    b.hidden = hasSw; sw.hidden = !hasSw;
    sw.setAttribute('aria-pressed', String(!!pOn)); sw.classList.toggle('on', !!pOn); sw.disabled = !!swNo;
    if (hasSw) $('tsh-state').textContent = pOn ? 'Held \u00b7 on' : 'Held \u00b7 off';
    b.disabled = s !== 'can';
    b.textContent = s === 'owned' ? (pact ? 'Held' : 'Owned') : s === 'taken' ? 'Taken: ' + tk.name : s === 'can' ? 'Buy: ' + n.cost + ' Pips'
      : !Mt.tabOpen(st, lv, n.tree) || shut ? 'Locked' : full ? Mt.PACT_MAX + ' pacts on already' : need.length ? 'Needs ' + need.join(' + ') : 'Needs ' + (n.cost - st.pips) + ' more Pips';
    $('tsh-why').textContent = s === 'taken' ? 'You own ' + tk.name + '. Respec to switch.' : s === 'owned' ? (pact ? (swNo || (pOn ? 'On: every run it fits gets it. Switch it off for free.' : 'Off: no run gets it. Switch it on for free.')) : 'Every new run gets it.') : s === 'locked' && (full || !Mt.tabOpen(st, lv, n.tree)) ? why : '';
    $('tsheet').hidden = false; $('tsh-back').hidden = false;
    renderTree();
    var fb = hasSw ? sw : b;
    (fb.disabled ? $('tsh-close') : fb).focus();
  }
  function switchPact(id) {
    var st = metaRead(), on = !Mt.pactOn(st, id), why = Mt.cantSwitch(st, id, on), n = Mt.node(id);
    if (why) { toast(why); shake($('tsh-sw')); return; }
    Mt.pactSwitch(st, id, on);
    metaWrite(st);
    openTreeSheet(id, treeFrom);
    $('tr-live').textContent = n.name + (on ? ' on.' : ' off.') + ' ' + Mt.pactsOn(st).length + ' of ' + Mt.PACT_MAX + ' pacts on.';
    if (live()) toast(n.name + (on ? ' on' : ' off') + ' from your next run. This run keeps its pacts.');
  }
  function closeTreeSheet() {
    if ($('tsheet').hidden) return;
    var id = ui.treeOpenId;
    ui.treeOpenId = null; $('tsheet').hidden = true; $('tsh-back').hidden = true;
    renderTree();
    var el = document.querySelector('.tnode[data-node="' + id + '"]');
    if (el) el.focus(); else if (treeFrom && treeFrom.isConnected) treeFrom.focus();
  }
  function buyNode(id) {
    var st = metaRead(), lv = lvRead(), why = Mt.cantBuy(st, lv, id), n = Mt.node(id);
    if (why) { toast(why); shake($('tsh-buy')); return; }
    Mt.buy(st, lv, id);
    metaWrite(st);
    closeTreeSheet();
    $('tr-live').textContent = n.name + ' bought. ' + st.pips + ' Pips left.';
    toast(n.name + ': yours.' + (live() ? ' It works from your next run.' : ''));
  }
  // The tab a Respec takes back, in its label: 'Common', 'Warrior class', 'Dual Swords'.
  function respecName(t) { return Mt.isWeaponTree(t) || t === 'common' ? treeName(t) : treeName(t) + ' class'; }
  // v1.69.0: tree: the tab you are on (Common, a class, a weapon tree, Pacts); null: Reset all trees.
  function tabOwned(st, tree) { return st.own.some(function (id) { return !tree || Mt.node(id).tree === tree; }); }
  // v1.85.0: the ask says what comes back: 70% of what you paid (round down), not all of it.
  function respec(tree) {
    var pt = tree === 'pact', st = metaRead(), paid = Mt.spentOn(st, tree), n = Mt.refund(st, tree), pc = Math.round(Mt.REFUND * 100);
    var back = n + ' of the ' + paid + ' Pips you paid back (' + pc + '%).';
    if (!tabOwned(st, tree) || !window.confirm(pt ? 'Drop your pacts? You get ' + back : tree ? 'Take back your ' + respecName(tree) + ' boxes? You get ' + back : 'Reset all trees, pacts too? You get ' + back)) return;
    Mt.respec(st, tree);
    metaWrite(st);
    renderTree();
    toast(n + ' Pips back' + (tree ? ' from ' + (pt ? 'your pacts' : respecName(tree)) : '') + '. Buy again any way you like.');
  }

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
  ui.statsOpen = false; var statsWho = '*', statsFrom = '';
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
    if (statsWho !== '*' && who.indexOf(statsWho) < 0) statsWho = '*';
    var runs = statsWho === '*' ? all : all.filter(function (r) { return (r.player || '') === statsWho; });
    $('sx-note').textContent = (REC.on ? 'Record stats is on. Each new run is kept on this phone (the last ' + DS.MAX_RUNS + '). Nothing is sent anywhere.'
      : 'Record stats is off. Turn it on under the game to record your next runs.') + ' Rows with fewer than ' + DS.FEW + ' are grey: too few to tell.';
    if (document.activeElement !== $('sx-player')) $('sx-player').value = REC.player || '';
    $('sx-who').innerHTML = '<option value="*">All players</option>' + who.map(function (p) { return '<option value="' + esc(p) + '"' + (p === statsWho ? ' selected' : '') + '>' + esc(p || 'No name') + '</option>'; }).join('');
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
  $('gifts-pick').addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (!b) return; giftSel = +b.dataset.g; renderGift(); var nb = document.querySelector('#gifts-pick [data-g="' + giftSel + '"]'); if (nb) nb.focus(); });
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
  $('tr-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; treeTab = b.dataset.tab === 'classes' ? treeCls || clsPick() : b.dataset.tab; renderTree(); });
  $('tr-cls').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; treeTab = b.dataset.tab; renderTree(); });   // v1.58.0
  $('tr-sub').addEventListener('click', function (e) { var b = e.target.closest('[data-sub]'); if (!b) return; treeSub[treeTab] = b.dataset.sub; renderTree(); });   // v1.32.0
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
  $('sx-who').addEventListener('change', function () { statsWho = this.value; renderStats(); });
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

  // ---- start ----
  howtoTypes();
  howtoLevels();
  howtoTraits();
  howtoV133();
  load();
  // v1.74.0: a save that owned an old class 'starts plain' box: write the refund once (Mt.clean added the Pips).
  // v1.85.0: and a save from before the split trees: the new parts of its boxes came free (Mt.clean); say so once. One read
  // and one write for both (a write makes the save current, so Mt.clean would not see either again).
  (function () {
    var st = metaRead(), n = st.wupBack, sp = st.split, fm = window.OGMail ? OGMail.take(localStorage, 'dice') : 0;
    // v1.167.0 Pip Farm Trade (js/mail.js): Pips waiting in the mailbox go in the wallet once.
    if (fm) { st.pips += fm; st.earned += fm; metaWrite(st); setTimeout(function () { toast('Pip Farm sent you ' + fm + ' Pips.'); }, n || sp ? 6000 : 300); }
    if (!n && !sp) return;
    delete st.wupBack; delete st.split; metaWrite(st);
    if (n) setTimeout(function () { toast('Honed is a Common box now. ' + n + ' Pips back.'); }, 400);
    if (sp) setTimeout(function () { toast('The hero trees have smaller steps now. You keep all your power: the new steps of your boxes are free.'); }, n ? 3200 : 300);
  })();
  // v1.80.0 Library: back-fill what was met from the saved run and the recorded runs (Record stats).
  if (DL) { var nSeen = DL.mark(seenGet(), ui.S) + DL.backfill(seenGet(), REC); if (nSeen) seenPut(); }
  recSync();   // a recorded run that is gone (a new run in another tab, an old save) is kept as quit
  startClock();
  if (live()) {
    render();
    if (ui.S.phase === 'fight') turnHello(false);
  } else toCover();
  if (window.FX) FX.bind();
  // Tests: a peek at the run (no effect on play).
  window.__dice = { get: function () { return ui.S; }, tut: function () { return ui.T; }, step: function () { return ui.tutStep; }, rec: function () { return REC; }, meta: metaRead };
})();
