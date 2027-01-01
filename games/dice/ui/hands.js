// Pip Climb screens, part 7: the Magician's two hand zones and the hand sheet.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, blockMe = priv.blockMe, cur = priv.cur, esc = priv.esc, fdList = priv.fdList,
      fdName = priv.fdName, foeName = priv.foeName, fxOn = priv.fxOn, ic = priv.ic, move = priv.move,
      qToast = priv.qToast, renderFd = priv.renderFd, renderFight = priv.renderFight, sH = priv.sH, save = priv.save,
      say = priv.say, sdHtml = priv.sdHtml, toast = priv.toast, traitWords = priv.traitWords;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  function post() { return priv.post.apply(this, arguments); }   // in a later part
  function pre() { return priv.pre.apply(this, arguments); }   // in a later part
  function won() { return priv.won.apply(this, arguments); }   // in a later part
  priv.closeLook = closeLook; priv.firstDie = firstDie; priv.freeWords = freeWords; priv.handClear = handClear;
  priv.handDie = handDie; priv.handMode = handMode; priv.handPickV = handPickV; priv.handPlay = handPlay;
  priv.handReroll = handReroll; priv.handZone = handZone; priv.kDragEnd = kDragEnd; priv.kDragMove = kDragMove;
  priv.kDragStart = kDragStart; priv.openLook = openLook; priv.renderHand = renderHand;
  // ---- v1.82.0 the Magician 2: 10 d10 a turn, Zone A and Zone B of exactly 5 (D.kPlace, D.kSwap, D.kTrade, D.playHand). ----
  // kAim: the zone a tapped die goes to; kSel: a placed die picked to swap (-1: none); kMode: null, or 'magic' / 'sly' /
  // 'flip' (the next die tapped gets it); kPick: the die picked for the Magic die. The dice are drawn as d10s (DiceLib.D10).
  ui.kMode = null; var kSel = -1, kPick = -1, kAim = 'A'; ui.kDrag = null; ui.kDragged = false;
  function kDie(s, x, d, live) {
    var lock = x.lock ? D.LOCK[x.lock] : '';
    var tgt = live && ui.kMode && (ui.kMode === 'magic' ? !D.cantMagic(s, d) : ui.kMode === 'sly' ? !D.cantSly(s, d) : !D.cantFlip(s, d));
    var al = 'A ' + x.v + (lock ? ', locked by ' + lock + ': it never re-rolls' : '') + (x.magic ? ', a Magic die' : '') + (x.z ? ', in Zone ' + x.z : ', not placed') +
      (!live ? '' : ui.kMode ? '. Tap to use ' + ui.kMode : d === kSel ? '. Picked: tap a die somewhere else to swap, or tap it again to take it out' : x.z ? '. Tap to pick it' : '. Tap to put it in Zone ' + kAim);
    return '<button type="button" class="kdie' + (x.z ? ' in' : '') + (lock ? ' lock' : '') + (x.magic ? ' magic' : '') + (tgt ? ' target' : '') + (d === kSel || d === kPick ? ' sel' : '') + (live ? '' : ' done') +
      '" data-kd="' + d + '" aria-pressed="' + (d === kSel) + '" aria-label="' + esc(al) + '"' + (live ? '' : ' disabled') + '>' + DiceLib.D10 + '<b>' + x.v + '</b><small>' + (lock ? 'Locked' : x.magic ? 'Magic' : '') + '</small></button>';
  }
  // The foe die a zone clears by default: the biggest one it clears, else the first.
  function kDefTarget(s, z) {
    var f = s.fight, best = 0;
    (f.fd || []).forEach(function (o, j) { var t = D.tradeVal(s, z, j); if (t.clear && o.v > f.fd[best].v) best = j; else if (t.clear && !D.tradeVal(s, z, best).clear) best = j; });
    return best;
  }
  function renderHand(rolled) {
    var s = cur(), f = s.fight;
    if (!f || !f.hands) return;
    var live = f.hn < 2, fd = fdList(s);
    if (!live) { ui.kMode = null; kSel = -1; kPick = -1; }
    var spare = Math.max(0, f.rrLeft || 0) + Math.max(0, f.trr || 0);
    $('hand-rr').textContent = live ? 'Re-rolls ' + (f.hrr || 0) + (spare ? ' + ' + spare + ' spare' : '') : 'Played this turn';
    D.KZ.forEach(function (z) {
      var ix = D.kIn(s, z), h = ix.map(function (d) { return kDie(s, f.dice[d], d, live); }).join(''), o = D.zoneNow(s, z);
      for (var k = ix.length; k < D.KSIZE; k++) h += '<span class="kslot" aria-hidden="true"></span>';
      $('kzd-' + z).innerHTML = h;
      $('kzn-' + z).textContent = o ? o.name + (ix.length < D.KSIZE ? ' so far' : '') : '';
      var fx = ix.length === D.KSIZE ? sH(D.handShort(o), D.handText(o)) || esc(D.handText(o).replace(/^[^:]*: /, '')) : ix.length ? ix.length + ' of 5' : 'Empty: 0 of 5';   // v1.137.1 icon line
      if (live && f.kt === z && f.fd && f.fd[f.ktj] && ix.length) {
        var tv = D.tradeVal(s, z, f.ktj), fo = f.fd[f.ktj];
        fx += ' \u00b7 <span class="' + (tv.clear ? 'clr' : 'chip') + '">' + esc((tv.clear ? 'Clears the ' : 'Chips the ') + fdName(fo.id) + ' ' + fo.v + (tv.clear ? '' : ' by ' + tv.n)) + '</span>';
      }
      $('kzf-' + z).innerHTML = fx;
      var zb = $('kz-' + z), pk = zb.querySelector('.kzpick'), cb = zb.querySelector('.kzclr');
      zb.classList.toggle('aim', live && kAim === z);
      zb.classList.toggle('clr', live && f.kt === z);
      pk.setAttribute('aria-pressed', String(live && kAim === z)); pk.disabled = !live;
      cb.hidden = !live || !fd.length;
      cb.setAttribute('aria-pressed', String(f.kt === z));
      cb.textContent = f.kt === z ? 'Clears a foe die' : 'Clear a foe die';
    });
    var tray = f.dice.map(function (x, d) { return x.z ? '' : kDie(s, x, d, live); }).join('');
    var sdh = live ? sdHtml(s) : '';   // Sentry Oath: the Sentry Die by the dice not placed
    $('hand-dice').innerHTML = tray + sdh;
    $('hand-tray').hidden = !tray && !sdh;
    $('hand-tl').textContent = live ? 'Not placed: tap one to put it in Zone ' + kAim + ' (or drag it). A placed die is kept.' : '';
    var pk2 = $('hand-pick');
    pk2.hidden = !(live && ui.kMode === 'magic' && kPick >= 0);
    pk2.innerHTML = pk2.hidden ? '' : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<button type="button" data-kv="' + v + '" aria-label="Make it a ' + v + '">' + v + '</button>'; }).join('');
    var why = D.cantPlay(s);
    $('hand-pv').textContent = !live ? 'Tap End turn: the foe moves.' : why ? why + (fd.length ? ' One zone may clear a foe die: it plays at half.' : '') : 'Both zones hold 5: swap dice, or Play both.';
    var rb = $('hand-reroll'), rw = D.cantHandReroll(s), free = f.dice.filter(D.kFree).length;
    rb.innerHTML = ic('reroll') + 'Re-roll ' + (live ? free : '');
    rb.disabled = !live || !!rw;
    rb.setAttribute('aria-label', rw || 'Re-roll the ' + free + ' dice not placed');
    var mg = $('hand-magic'), ml = D.magicLeft(s);
    mg.hidden = !D.wperk(s, 'kWild') && !f.smag;   // v1.82.0 a Showman roll gives one too
    mg.textContent = 'Magic ' + ml; mg.disabled = !live || !ml; mg.classList.toggle('on', ui.kMode === 'magic');
    var sl = $('hand-sly');
    sl.hidden = !D.has(s, 'sly'); sl.disabled = !live || !!f.slyUsed; sl.classList.toggle('on', ui.kMode === 'sly');
    var fl = $('hand-flip');
    fl.hidden = !D.hasGift(s, 'flip'); fl.disabled = !live || (f.flipT != null && f.turn - f.flipT <= D.FLIP_REST); fl.classList.toggle('on', ui.kMode === 'flip');
    var pb = $('hand-play');
    pb.disabled = !live || !!why;
    pb.textContent = !live ? 'Played' : why ? 'Fill both zones' : 'Play both';
    pb.classList.toggle('primary', live);
    $('hand-end').classList.toggle('primary', !live);
    if (!$('hand-sheet').hidden) renderLook();
    if (rolled && fxOn()) $('hand').querySelectorAll('.kdie').forEach(function (el) { move(el, [{ transform: 'translateY(-14px) rotate(-90deg)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], 300); });
  }
  function kSay(s) { var a = D.zoneNow(s, 'A'), b = D.zoneNow(s, 'B'); return [a ? 'Zone A: ' + D.handText(a) + '.' : '', b ? 'Zone B: ' + D.handText(b) + '.' : ''].join(' ').trim(); }
  // Tap a die: a mode (Magic, Sly, Flip) uses it; a picked die swaps with it; a die not placed goes to the picked zone
  // (or the other one when that is full); a placed die is picked (tap it again: it comes out).
  function handDie(d) {
    var s = cur(), f = s.fight, x = f && f.dice[d];
    if (!x || f.hn >= 2) return;
    if (ui.kMode === 'magic') {
      var mw = D.cantMagic(s, d);
      if (mw) { say(mw, 'spot'); return; }
      kPick = d; renderHand(); say('Magic die: pick its number.'); return;
    }
    if (ui.kMode === 'sly' || ui.kMode === 'flip') {
      var was = x.v, w = ui.kMode === 'sly' ? D.cantSly(s, d) : D.cantFlip(s, d);
      if (w) { say(w, 'spot'); return; }
      if (ui.kMode === 'sly') D.sly(s, d); else D.flip(s, d);
      var nm = ui.kMode === 'sly' ? 'Sly Die' : 'Flip Coin';
      ui.kMode = null; save(); renderHand();
      say(nm + ': the ' + was + ' is now a ' + f.dice[d].v + '. ' + kSay(s));
      return;
    }
    if (kSel >= 0 && kSel !== d && (f.dice[kSel].z || '') !== (x.z || '')) { D.kSwap(s, kSel, d); kSel = -1; save(); renderHand(); say('Swapped. ' + kSay(s)); return; }
    if (kSel === d) { D.kPlace(s, d, null); kSel = -1; save(); renderHand(); say('The ' + x.v + ' is back with the dice not placed.'); return; }
    if (x.z) { kSel = d; renderHand(); say('The ' + x.v + ' in Zone ' + x.z + ': tap a die somewhere else to swap them, or tap it again to take it out.'); return; }
    var z = D.kIn(s, kAim).length < D.KSIZE ? kAim : D.kIn(s, kAim === 'A' ? 'B' : 'A').length < D.KSIZE ? (kAim === 'A' ? 'B' : 'A') : null;
    if (!z) { say('Both zones hold 5. Tap a placed die, then this one, to swap.', 'spot'); return; }
    D.kPlace(s, d, z); kSel = -1;
    if (D.kIn(s, kAim).length >= D.KSIZE && D.kIn(s, kAim === 'A' ? 'B' : 'A').length < D.KSIZE) kAim = kAim === 'A' ? 'B' : 'A';
    save(); renderHand();
    if (!D.cantPlay(s)) say('Both zones hold 5. ' + kSay(s));
  }
  // Pick zone z for the next tap; a picked die moves there (when it has room).
  function handZone(z) {
    var s = cur(), f = s.fight;
    if (!f || f.hn >= 2) return;
    kAim = z;
    if (kSel >= 0 && f.dice[kSel].z !== z) { if (D.kPlace(s, kSel, z)) save(); else say(D.cantKPlace(s, kSel, z), 'spot'); kSel = -1; }
    renderHand();
  }
  // Mark zone z to clear a foe die (again: unmark).
  function handClear(z) {
    var s = cur(), f = s.fight;
    if (!f || f.hn >= 2) return;
    if (f.kt === z) { D.kTrade(s, null); save(); renderHand(); renderFd(); say('No zone clears a foe die this turn: both play in full.'); return; }
    var j = f.fd && f.fd[f.ktj] ? f.ktj : kDefTarget(s, z);
    if (!D.kTrade(s, z, j)) { say(D.cantTrade(s, z, j), 'spot'); return; }
    save(); renderHand(); renderFd();
    var o = f.fd[j];
    say('Zone ' + z + ' clears the ' + fdName(o.id) + ' ' + o.v + ' and plays at half.' + (f.fd.length > 1 ? ' Tap another foe die to aim at it.' : '') + ' Its top die must be ' + o.v + ' or more' + (o.id === 'weight' ? ' (Stone Weight: its top two added)' : o.id === 'splint' ? ' (Bone Splinter: any die; a die is locked next turn)' : '') + '.');
  }
  function handPickV(v) {
    var s = cur();
    if (kPick < 0 || !D.magic(s, kPick, v)) return;
    ui.kMode = null; kPick = -1;
    save(); renderHand();
    say('Magic die: a ' + v + '. ' + kSay(s));
  }
  function handMode(m) {
    var s = cur();
    if (!s.fight || s.fight.hn >= 2) return;
    ui.kMode = ui.kMode === m ? null : m; kPick = -1; kSel = -1; ui.fdTipJ = -1; renderFd();
    renderHand();
    if (ui.kMode) say(m === 'magic' ? 'Magic die: tap a die, then pick its number. It never re-rolls.' : m === 'sly' ? 'Sly Die: tap a die to turn it to 10. Once a fight.' : 'Flip Coin: tap a die to turn it over (11 minus it). Then it rests a turn.');
  }
  function handReroll() {
    var s = cur(), out = D.handReroll(s);
    ui.kMode = null; kPick = -1; kSel = -1;
    if (!out) { say(D.cantHandReroll(s) || 'No re-roll.', 'spot'); return; }
    save(); renderFight();
    if (window.SFX) SFX.play('dice');
    out.forEach(function (o) {
      var el = document.querySelector('#hand .kdie[data-kd="' + o.d + '"]');
      move(el, [{ transform: 'translateY(-18px) rotate(-120deg)', opacity: 0.3 }, { transform: 'translateY(2px) rotate(8deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 320);
    });
    var f = s.fight;
    say('Rolled again: ' + out.map(function (o) { return o.from + ' \u2192 ' + o.v; }).join(', ') + '.' + (out.spare ? ' A spare re-roll.' : '') + (out.hurt ? ' Paid Rolls: \u2212' + out.hurt + ' health.' : '') + (f.hrr ? '' : ' No free re-roll left this turn.'));
  }
  // The Hands lookup (a sheet): each hand, what it does, an example in d10s, and Can make / A / B / Not now.
  var LOOK_ID = { 'High Card': 'high', 'Pair (odd)': 'pair', 'Pair (even)': 'pair', 'Two Pair': 'two', 'Three of a Kind': 'three', 'Flush (all odd)': 'flush', 'Flush (all even)': 'flush', Straight: 'straight', 'Full House': 'full', 'Four of a Kind': 'four', 'Five of a Kind': 'five' };
  function renderLook() {
    var s = cur(), lk = D.handLook(s), dq = D.questState(s, 'deck');
    // v1.82.0 Full Deck: a tick on each hand scored this run; the quest line (or Showman once it is done).
    $('hand-quest').innerHTML = dq == null ? '' : dq === 'done' ? '<b>Showman</b>: the first time each hand is played in a fight, it gets a bonus.' : '<b>Full Deck ' + D.deckN(s) + '/' + D.DECK_N + '</b>: score each hand once this run for Showman.';
    $('hand-quest').hidden = dq == null;
    $('hand-list').innerHTML = D.handRules().map(function (r) {
      var id = LOOK_ID[r[0]], m = lk[id] || '', tick = dq != null && D.deckHas(s, id);
      var tag = m === 'used' ? '<span class="ktag used">Used</span>' : m && m !== 'can' ? '<span class="ktag in">' + m.split(' ').join(' + ') + '</span>' : m === 'can' ? '<span class="ktag can">Can make</span>' : '<span class="ktag">Not now</span>';
      return '<div class="khl' + (m && m !== 'used' ? '' : ' no') + '" data-hand="' + id + '" data-mark="' + (m || 'no') + '" data-tick="' + tick + '"><b>' + (tick ? '<span class="ktick" aria-label="scored this run">\u2713</span> ' : '') + esc(r[0]) + '</b>' + tag + DiceLib.exHtml(r[2]) + '<p>' + esc(r[1]) + '</p></div>';
    }).join('');
  }
  function openLook() { renderLook(); $('hand-sheet').hidden = false; $('hand-shade').hidden = false; $('hand-close').focus(); }
  function closeLook() { if ($('hand-sheet').hidden) return; $('hand-sheet').hidden = true; $('hand-shade').hidden = true; $('hand-look').focus(); }
  // v1.70.0: the hand's effects go through the fight fx (dice-fx.js: pre / post, ink stamps, guard soak); a big hand
  // (Flush, Straight, Full House, Four of a Kind, Five of a Kind) shows the big-moment banner.
  var KBANNER = { flush: 1, straight: 1, full: 1, four: 1, five: 1 };
  function handPlay() {
    var s = cur(), b0 = s.fight ? pre(s) : null, r = D.playHand(s), words = [], hits = [], heals = 0, blk = 0, shows = [], quests = [];
    ui.kMode = null; kPick = -1; kSel = -1;
    if (!r.ok) { say(r.msg, 'spot'); return; }
    r.ev.forEach(function (e) {
      if (e.k === 'hand') words.push('Zone ' + e.z + ': ' + e.name + '.');
      else if (e.k === 'trade') words.push('Zone ' + e.z + ' goes for the ' + fdName(e.id) + '.');
      else if (e.k === 'fdclear') words.push(fdName(e.id) + ' is gone.' + (e.id === 'splint' ? ' A die is locked next turn.' : ''));
      else if (e.k === 'fdchip') words.push(fdName(e.id) + ' ' + e.from + ' drops to ' + e.to + '.');
      else if (e.k === 'fdblock') words.push('Clean Hands: block +' + e.n + '.');
      else if (e.k === 'lancet') words.push('Lancet: +' + e.n + '.');
      else if (e.k === 'show') { words.push('Showman (' + D.HAND_NAME[e.hand] + '): ' + D.showText(D.SHOW.filter(function (x) { return x.id === e.id; })[0]) + '!'); shows.push(e); }
      else if (e.k === 'showmove') words.push('Your ' + D.STATUS[e.s].name + ' goes to the foe.');
      else if (e.k === 'showimm') words.push('No status to move: the next one that would land on you is blocked, and stays off this fight.');
      else if (e.k === 'quest') { quests = quests.concat(e.list); words.push(e.list.map(function (q) { return q.msg; }).join(' ')); }
      else if (e.k === 'five') words.push('Five of a Kind! ' + (e.n ? 'Your statuses are gone.' : 'No statuses on you.'));
      else if (e.k === 'dmg') { words.push('Hits for ' + e.n + (e.pierce ? ', through Guard.' : '.')); hits.push(e.n); }
      else if (e.k === 'block') { words.push('Block ' + e.total + '.'); blk += e.n; }
      else if (e.k === 'burn') words.push('Burn ' + e.total + '.');
      else if (e.k === 'chill') words.push('Chill ' + e.total + '.');
      else if (e.k === 'trap') words.push('Foe Dazed ' + e.n + ': its hits deal ' + D.FOE_WEAK + '% less.');
      else if (e.k === 'heal') { words.push('You heal ' + e.n + '.'); heals += e.n; }
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'trait') words.push(traitWords(e, foeName(s.fight ? s.fight.foe : s.won.foe)));
    });
    // v1.345.0 one Cardician look for each zone that hits (ui/wfx.js), chained; each zone's stamps land at its own look's hit.
    var zh = [], wt = [];
    r.ev.forEach(function (e) { if (e.k === 'hand') zh.push([]); else if (e.k === 'dmg' && zh.length) zh[zh.length - 1].push(e.n); });
    zh = zh.filter(function (h) { return h.length; });
    if (window.WFX) zh.forEach(function (h) { wt.push(WFX.run('hands')); });
    if (!wt.length || !wt[0] || zh.reduce(function (a, h) { return a + h.length; }, 0) !== hits.length) wt = [];
    var big = r.hands.filter(function (h) { return KBANNER[h.id]; }).pop();
    if (r.ev.some(function (e) { return e.k === 'won'; })) { if (big && window.PF) PF.banner(big.name + '!', 0); won(); return; }
    if (s.phase === 'over') { finish(); return; }
    save();
    renderFight();
    if (big && window.PF) PF.banner(big.name + '!', 40);
    else if (shows.length && window.PF) PF.banner('Showman: ' + D.showText(D.SHOW.filter(function (x) { return x.id === shows[0].id; })[0]), 40);   // v1.82.0 the stamp
    if (quests.length) toast(quests.map(function (q) { return q.msg; }).join(' '), qToast(quests));
    if (wt.length) { post(s, b0, zh[0], heals, wt[0]); zh.slice(1).forEach(function (h, i) { h.forEach(function (n) { priv.hitFoe(n, wt[i + 1] || wt[0]); }); }); }
    else post(s, b0, hits, heals, 120);
    if (blk) blockMe(blk, 120);
    say(words.join(' ') + ' End turn: the foe moves.');
  }
  // Drag a die (pointer): drop it on a zone to place it, on the dice not placed to take it out, on a die elsewhere to swap.
  function kDragStart(e) {
    var el = e.target.closest('.kdie');
    if (!el || el.disabled || ui.kMode || e.button > 0) return;
    ui.kDrag = { d: +el.dataset.kd, x: e.clientX, y: e.clientY, el: el, ghost: null };
  }
  function kDragMove(e) {
    if (!ui.kDrag) return;
    if (!ui.kDrag.ghost && Math.abs(e.clientX - ui.kDrag.x) + Math.abs(e.clientY - ui.kDrag.y) < 10) return;
    if (!ui.kDrag.ghost) {
      var r = ui.kDrag.el.getBoundingClientRect(), g = ui.kDrag.el.cloneNode(true);
      g.classList.add('kghost'); g.removeAttribute('data-kd'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
      document.body.appendChild(g); ui.kDrag.ghost = g; ui.kDrag.el.classList.add('kgone');
    }
    ui.kDrag.ghost.style.left = (e.clientX - ui.kDrag.ghost.offsetWidth / 2) + 'px'; ui.kDrag.ghost.style.top = (e.clientY - ui.kDrag.ghost.offsetHeight / 2) + 'px';
    var t = document.elementFromPoint(e.clientX, e.clientY), zn = t && t.closest('.kzone');
    ['A', 'B'].forEach(function (z) { $('kz-' + z).classList.toggle('over', !!zn && zn.dataset.z === z); });
  }
  function kDragEnd(e) {
    var g = ui.kDrag; ui.kDrag = null;
    if (!g || !g.ghost) return;
    g.ghost.remove(); g.el.classList.remove('kgone');
    ['A', 'B'].forEach(function (z) { $('kz-' + z).classList.remove('over'); });
    ui.kDragged = true; setTimeout(function () { ui.kDragged = false; }, 0);
    var s = cur(), f = s.fight, t = document.elementFromPoint(e.clientX, e.clientY);
    if (!f || f.hn >= 2 || !t) return;
    var on = t.closest('.kdie'), zn = t.closest('.kzone'), tr = t.closest('.ktray');
    if (on && on.dataset.kd != null && +on.dataset.kd !== g.d && (f.dice[+on.dataset.kd].z || '') !== (f.dice[g.d].z || '')) D.kSwap(s, g.d, +on.dataset.kd);
    else if (zn) { if (!D.kPlace(s, g.d, zn.dataset.z)) { say(D.cantKPlace(s, g.d, zn.dataset.z), 'spot'); return; } }
    else if (tr) D.kPlace(s, g.d, null);
    else return;
    kSel = -1; save(); renderHand();
    if (!D.cantPlay(s)) say('Both zones hold 5. ' + kSay(s));
  }
  function firstDie(f, v) {
    for (var i = 0; i < f.dice.length; i++) if (f.dice[i].on < 0 && f.dice[i].v === v) return i;
    return -1;
  }

  // v1.95.0 Slip Free and the Loose Knot: the die they freed, in words.
  function freeWords(h) {
    return h.k === 'lock' ? 'Your ' + h.v + ' is unlocked (' + D.LOCK[h.why] + '): it can re-roll.' : h.k === 'stuck' ? 'Your ' + h.v + ' is free again (' + D.LOCK[h.why] + ').' : 'A die is back: a ' + h.v + '.';
  }
})();
