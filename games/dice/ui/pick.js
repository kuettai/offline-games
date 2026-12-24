// Pip Climb screens, part 9: reward, chest and camp picks, trail gifts, event rooms, gear order, the Pip shop.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, DS = priv.DS, Mt = priv.Mt, REC = priv.REC, bH = priv.bH, bag = priv.bag,
      cur = priv.cur, esc = priv.esc, foeName = priv.foeName, ic = priv.ic, lvRead = priv.lvRead,
      metaRead = priv.metaRead, metaWrite = priv.metaWrite, notchChip = priv.notchChip, qToast = priv.qToast,
      recHook = priv.recHook, render = priv.render, save = priv.save, say = priv.say, shake = priv.shake,
      show = priv.show, toast = priv.toast, turnHello = priv.turnHello, tyMark = priv.tyMark, tyStrip = priv.tyStrip;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  priv.closeGear = closeGear; priv.cutNotch = cutNotch; priv.eventTap = eventTap; priv.gearAt = gearAt;
  priv.howtoLevels = howtoLevels; priv.howtoTraits = howtoTraits; priv.howtoTypes = howtoTypes;
  priv.howtoV133 = howtoV133; priv.kitWords = kitWords; priv.moveGear = moveGear; priv.notchBack = notchBack;
  priv.openGear = openGear; priv.openShop = openShop; priv.renderEvent = renderEvent;
  priv.renderGearSheet = renderGearSheet; priv.renderGift = renderGift; priv.renderPick = renderPick;
  priv.renderStair = renderStair; priv.shopTap = shopTap; priv.take = take; priv.takeGift = takeGift;
  priv.temperBack = temperBack; priv.temperGo = temperGo;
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
  ui.giftSel = -1;
  function renderGift() {
    var s = ui.S, o = s.giftOffer || [];
    if (ui.giftSel >= o.length) ui.giftSel = -1;
    $('gf-banner').innerHTML = 'Floor ' + s.floor + ': Trail Gifts<small>A gift on the trail. Pick one; it lasts the run.</small>';
    $('gifts-pick').innerHTML = o.map(function (id, i) {
      var g = D.GIFTS[id], up = D.giftUp(s, id), on = i === ui.giftSel;
      return '<button type="button" class="gcard k-' + g.kind + '" data-g="' + i + '" aria-pressed="' + on + '" aria-label="' + esc(g.name + ' (' + GIFT_KIND[g.kind] + '). ' + up + (g.down ? ' But: ' + g.down : '')) + '">' +
        '<span class="gtag" aria-hidden="true">' + ic(g.icon) + '<i class="gtag-bow">' + ic('gift') + '</i></span>' +
        '<span class="gc-t"><span class="kind" aria-hidden="true">' + GIFT_KIND[g.kind] + '</span><b>' + esc(g.name) + '</b><span class="gup">' + (on ? esc(up) : bH(up)) + '</span>' +
        (g.down ? '<span class="gdown">But: ' + (on ? esc(g.down) : bH(g.down)) + '</span>' : '') + '</span></button>';
    }).join('');
    $('gf-held').innerHTML = (s.gifts || []).length ? 'Your gifts: ' + D.giftList(s).map(function (x) { return esc(x.g.name); }).join(', ') : '';
    var b = $('gf-take');
    b.disabled = ui.giftSel < 0;
    b.innerHTML = ui.giftSel < 0 ? 'Pick a gift' : 'Take ' + esc(D.GIFTS[o[ui.giftSel]].name) + ' <span class="sub">on to the map</span>';
  }
  var GIFT_KIND = { safe: 'Safe', strong: 'Strong', odd: 'Odd' };
  function takeGift() {
    if (!ui.S || ui.giftSel < 0) return;
    var id = ui.S.giftOffer[ui.giftSel];
    if (!D.takeGift(ui.S, ui.giftSel)) return;
    ui.giftSel = -1; ui.mapSel = -1;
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

})();
