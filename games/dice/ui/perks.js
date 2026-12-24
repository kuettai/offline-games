// Pip Climb screens, part 4: Your perks (the boxes a class and weapon gets).
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, Mt = priv.Mt, bH = priv.bH, bagCount = priv.bagCount, clsPick = priv.clsPick,
      cur = priv.cur, esc = priv.esc, foeName = priv.foeName, fxOn = priv.fxOn, healMe = priv.healMe, ic = priv.ic,
      lb = priv.lb, lvRead = priv.lvRead, metaRead = priv.metaRead, metaWrite = priv.metaWrite, render = priv.render,
      save = priv.save, say = priv.say, shake = priv.shake, toast = priv.toast, wardBy = priv.wardBy,
      wpPick = priv.wpPick, xpBar = priv.xpBar;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  function formWords() { return priv.formWords.apply(this, arguments); }   // in a later part
  function post() { return priv.post.apply(this, arguments); }   // in a later part
  function pre() { return priv.pre.apply(this, arguments); }   // in a later part
  function renderFight() { return priv.renderFight.apply(this, arguments); }   // in a later part
  function treeName() { return priv.treeName.apply(this, arguments); }   // in a later part
  function turnHello() { return priv.turnHello.apply(this, arguments); }   // in a later part
  function useRefresh() { return priv.useRefresh.apply(this, arguments); }   // in a later part
  function won() { return priv.won.apply(this, arguments); }   // in a later part
  priv.b3Chips = b3Chips; priv.bag = bag; priv.cardTip = cardTip; priv.closePerks = closePerks;
  priv.enterRoom = enterRoom; priv.foeMarks = foeMarks; priv.foeTip = foeTip; priv.goLabel = goLabel;
  priv.herbTap = herbTap; priv.itemTap = itemTap; priv.muteText = muteText; priv.openPerks = openPerks;
  priv.perkSwitch = perkSwitch; priv.renderMe = renderMe; priv.renderPerksBtn = renderPerksBtn;
  priv.roomLabel = roomLabel; priv.traitWords = traitWords; priv.treeSwitch = treeSwitch;
  // ---- v1.74.0 Your perks: the boxes a class + weapon gets, grouped, with the totals that add up ----
  // In a run: the boxes it started with (s.perkOwn; an older save: what you own now). On the start screen: the class and
  // weapon picked, with what you own now.
  var perkFrom = null, perkRun = false;
  // v1.88.2 a pact switch in Your perks (start screen): flip it, draw the sheet again, keep focus on the switch.
  function perkSwitch(id) {
    var st = metaRead(), on = !Mt.pactOn(st, id), why = Mt.cantSwitch(st, id, on);
    if (perkRun) return;
    if (why) { toast(why); return; }
    Mt.pactSwitch(st, id, on); metaWrite(st);
    perksHtml(Mt.activeOwn(st), clsPick(), wpPick(), st);
    renderPerksBtn();
    var b = document.querySelector('#psh-list [data-psw="' + id + '"]'); if (b) b.focus();
    $('psh-live').textContent = Mt.node(id).name + (on ? ' on.' : ' off.');
  }
  // v1.168.0 a tree switch in Your perks (start screen): the tree's boxes stay bought; the next runs start without them.
  function treeSwitch(tree) {
    var st = metaRead(), on = !Mt.treeOn(st, tree);
    if (perkRun) return;
    Mt.treeSwitch(st, tree, on); metaWrite(st);
    perksHtml(Mt.activeOwn(st), clsPick(), wpPick(), st);
    renderPerksBtn();
    var b = document.querySelector('#psh-list [data-tsw="' + tree + '"]'); if (b) b.focus();
    $('psh-live').textContent = treeName(tree) + ' tree ' + (on ? 'on.' : 'off.');
  }
  // v1.169.1 the switch's face: On | Off, the part in use filled (dice.css .psw); aria-pressed carries the state.
  var PSW_SEG = '<span class="psw-seg" aria-hidden="true"><span class="psw-on">On</span><span class="psw-off">Off</span></span>';
  function tswBtn(st, tree) {
    var on = Mt.treeOn(st, tree);
    return '<button type="button" class="psw' + (on ? ' on' : '') + '" data-tsw="' + tree + '" aria-pressed="' + on + '" aria-label="' + esc(treeName(tree)) + ' tree: use in runs">' + PSW_SEG + '</button>';
  }
  function perkWho(cls, w) { return D.cls(cls).name + ' \u00b7 ' + D.weapon(w).name; }
  // v1.88.2 st (the start screen, not a run): the Pacts group lists every held pact that fits, each with its switch.
  function pswBtn(st, n) {
    var on = Mt.pactOn(st, n.id), no = !on && Mt.cantSwitch(st, n.id, true);
    return '<button type="button" class="psw' + (on ? ' on' : '') + '" data-psw="' + n.id + '" aria-pressed="' + on + '"' + (no ? ' disabled title="' + esc(no) + '"' : '') + ' aria-label="' + esc(n.name) + ': use in runs">' + PSW_SEG + '</button>';
  }
  function perksHtml(own, cls, w, st) {
    var L = Mt.perkList(own, cls, w);
    if (st) {
      var held = Mt.NODES.filter(function (n) { return n.tree === 'pact' && Mt.owns(st, n.id) && Mt.pactFits(n, cls, w); });
      L.groups = L.groups.filter(function (g) { return g.tree !== 'pact'; }).map(function (g) { g.tsw = true; g.off = !Mt.treeOn(st, g.tree); return g; }).concat(held.length ? [{ tree: 'pact', boxes: held, sw: true }] : []);
      L.sums = Mt.perkList(Mt.dropTrees(own, st.toff), cls, w).sums;   // v1.168.0 the totals without the trees off
    }
    $('psh-sums').innerHTML = L.sums.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + (x[1] > 0 ? '+' : '\u2212') + Math.abs(x[1]) + '</dd>'; }).join('');
    $('psh-sums').hidden = !L.sums.length;
    $('psh-list').innerHTML = L.groups.length ? L.groups.map(function (g) {
      var gi = g.tree === 'common' ? ic('heart') : g.tree === 'pact' ? ic('hex') : g.tree === cls ? ic('cls-' + cls, cls) : ic(D.CARDS[w].icon, cls);
      var on = g.sw ? g.boxes.filter(function (n) { return Mt.pactOn(st, n.id); }).length : g.boxes.length;
      if (g.tsw) return '<h4 class="psh-g tsw' + (g.off ? ' toff' : '') + '" data-tree="' + g.tree + '">' + esc(treeName(g.tree)) + ' <span class="tsw-r"><small>' + g.boxes.length + (g.off ? ' \u00b7 off' : '') + '</small>' + tswBtn(st, g.tree) + '</span></h4><ul class="alist plist' + (g.off ? ' toff' : '') + '">' + g.boxes.map(function (n) {
        return '<li data-node="' + n.id + '">' + gi + '<span><b>' + esc(n.name) + '</b><br>' + bH(n.text) + '</span></li>';
      }).join('') + '</ul>';   // v1.168.0
      return '<h4 class="psh-g" data-tree="' + g.tree + '">' + esc(treeName(g.tree)) + ' <small>' + (g.sw ? on + ' of ' + Mt.PACT_MAX + ' on' : g.boxes.length) + '</small></h4><ul class="alist plist">' + g.boxes.map(function (n) {
        var off = g.sw && !Mt.pactOn(st, n.id);
        return '<li data-node="' + n.id + '"' + (g.sw ? ' class="sw' + (off ? ' poff' : '') + '"' : '') + '>' + gi + '<span><b>' + esc(n.name) + '</b><br>' + bH(n.text) + '</span>' + (g.sw ? pswBtn(st, n) : '') + '</li>';
      }).join('') + '</ul>' + (g.sw ? '<p class="note psh-swn">Switch a pact on or off for free. ' + Mt.PACT_MAX + ' on at most. Your next run gets the ones on.</p>' : '');
    }).join('') + (st && L.groups.some(function (g) { return g.tsw; }) ? '<p class="note psh-tn" id="psh-tn">Switch a tree off to play runs without it. Its boxes stay bought. Pips and quests count the same.</p>' : '') : '<p class="note" id="psh-none">No boxes for this class and weapon yet. Buy them in the Hero tree.</p>';
    return L;
  }
  function openPerks(from) {
    var run = !!(from && from.id === 'pz-perks' && ui.S), st = metaRead();
    var cls = run ? ui.S.cls : clsPick(), w = run ? ui.S.weapon : wpPick(), own = run ? (ui.S.perkOwn || st.own) : Mt.activeOwn(st);
    $('psh-for').textContent = perkWho(cls, w) + (run ? ' \u00b7 this run' : '');
    perksHtml(own, cls, w, run ? null : st);
    perkFrom = from || null; perkRun = run;
    $('psheet').hidden = false; $('psh-back').hidden = false;
    $('psh-close').focus({ preventScroll: true });
    $('psheet').scrollTop = 0;   // the totals and Common first
  }
  function closePerks() {
    if ($('psheet').hidden) return;
    $('psheet').hidden = true; $('psh-back').hidden = true;
    if (perkFrom && perkFrom.isConnected && !perkFrom.hidden) perkFrom.focus();
    perkFrom = null;
  }
  function renderPerksBtn() {
    var st = metaRead(), on = Mt.treeOpen(lvRead()), cnt = function (o) { return Mt.perkList(o, clsPick(), wpPick()).groups.reduce(function (a, g) { return a + g.boxes.length; }, 0); };
    var n = on ? cnt(Mt.activeOwn(st)) : 0, k = on ? Mt.offKinds(st, clsPick(), wpPick()).length : 0;
    $('perks-btn').hidden = !on;
    // v1.168.0 trees off: '22 of 36 boxes' and a tag
    $('perks-sub').innerHTML = k ? cnt(Mt.runOwn(st)) + ' of ' + n + ' boxes \u00b7 <span class="tag toff" id="perks-toff">' + (k === 3 ? '3 trees off' : k + (k === 1 ? ' tree off' : ' trees off')) + '</span>'
      : esc(n + (n === 1 ? ' box' : ' boxes') + ' for ' + perkWho(clsPick(), wpPick()));
  }
  // A long press on a fight card (v1.34.0): its full text in the message line; the tap after it does nothing.
  function cardTip(c) { var s = cur(), g = s && s.gear[c]; if (!g) return; say(D.card(g, s).name + ': ' + D.cardText(g, null, s)); }
  // v1.35.0 the Herbs potion: uses left this floor. tap: a button (map and fight), else a plain chip (pick screen).
  function herbChip(s, tap) {
    if (D.pperk(s, 'noHerb')) return '';   // v1.85.0 Packrat: no Herbs this run
    var n = D.herbLeft(s), lbl = 'Herbs: ' + n + ' of ' + D.herbMax(s) + ' left this floor. A use heals ' + D.herbHeal(s) + '.';
    if (!tap) return '<span class="chip herb" aria-label="' + lbl + '">' + ic('leaf') + n + '/' + D.herbMax(s) + '</span>';
    return '<button type="button" class="chip herb' + (D.cantHerb(s) ? ' off' : '') + '" data-herb="1" aria-label="' + lbl + (D.cantHerb(s) ? ' ' + D.cantHerb(s) : ' Tap to use.') + '">' + ic('leaf') + '<b>' + n + '</b></button>';
  }
  function herbTap() {
    var s = cur(), why = D.cantHerb(s), fight = s.phase === 'fight';
    if (ui.T) return;
    if (why || (fight && ui.rr)) { var m = why || 'Finish the re-roll first.'; if (fight) say(m); else toast(m); shake(document.querySelector(fight ? '#me-herb' : '#map-bag .herb')); return; }
    var n = D.useHerb(s);
    save();
    render();
    var txt = 'Herbs: healed ' + n + '. ' + D.herbLeft(s) + ' left this floor.';
    if (fight) { say(txt); if (fxOn()) healMe(n, 0); } else toast(txt);
  }
  // v1.77.0 belt items (D.BELT: Shift Step, Sudden Grove): a button each on the fight's belt, after Herbs, then the
  // empty slots (2 at 390, 1 at 360 and under, by CSS). Tap: use it now, once a fight (no die).
  // v1.85.0 shop items (D.SHOP) ride on the belt too: a count tag (x2), each tap uses one up.
  function itemIcon(id) { return D.isShop(id) ? D.SHOP[id].icon : D.CARDS[id].icon; }
  function beltName(s, b) { return b.shop ? D.SHOP[b.id].name : D.card(b, s).name; }   // a belt card's name keeps its +
  function itemText(s, b) { return b.shop ? D.SHOP[b.id].text.replace(/\.$/, '') : D.cardText(b, null, s); }
  function itemLabel(s, b) {
    if (b.shop) { var w = D.cantItem(s, b.id); return D.SHOP[b.id].name + ', shop item, ' + b.n + ' left this run: ' + itemText(s, b) + '.' + (w ? ' ' + w : ' Tap to use one.'); }
    var cd = D.card(b, s), why = D.cantItem(s, b.id), f = s.fight, now = '';
    if (!why && b.id === 'shiftstep') now = D.restLeft(f) ? ' Now: ends the rest, the Grove opens.' : ' Now: Grove +' + (4 + cd.add) + '.';
    return cd.name + ', belt item, once a fight: ' + D.cardText(b, null, s) + '.' + (why ? ' ' + why : now + ' Tap to use.');
  }
  function itemChip(s, b) {
    var f = s.fight, used = !b.shop && !!(f && f.bu && f.bu[b.id]), off = !!D.cantItem(s, b.id);
    return '<button type="button" class="chip bitem' + (b.shop ? ' shop' : '') + (used ? ' used' : off ? ' off' : '') + '" data-item="' + b.id + '" title="' + esc(beltName(s, b)) + '" aria-label="' + esc(itemLabel(s, b)) + '">' +
      ic(itemIcon(b.id), b.shop ? '' : 'druid') + '<i class="usetag" aria-hidden="true">' + (b.shop ? '\u00d7' + b.n : used ? 'used' : b.up ? '+' : '1\u00d7') + '</i></button>';
  }
  function beltRefresh(s) {
    var kb = $('me-kbelt'), ae = document.activeElement, k = ae && kb.contains(ae) ? (ae.dataset.item ? '[data-item="' + ae.dataset.item + '"]' : '[data-herb]') : '';
    var items = (s.belt || []).map(function (b) { return itemChip(s, b); }).join(''), ghosts = Math.max(0, 2 - (s.belt || []).length);
    kb.innerHTML = herbChip(s, true).replace('<button type="button"', '<button type="button" id="me-herb"') + items +
      (ghosts ? '<span class="bslot" aria-hidden="true">+</span>' : '') + (ghosts > 1 ? '<span class="bslot" aria-hidden="true"></span>' : '');
    if (k) { var nb = kb.querySelector(k); if (nb) nb.focus(); }
  }
  function itemTap(id) {
    var s = cur(); if (!s || ui.T || s.phase !== 'fight') return;
    var el = document.querySelector('#me-kbelt [data-item="' + id + '"]');
    if (ui.rr) { say('Finish the re-roll first.'); shake(el); return; }
    var b0 = pre(s), name = beltName(s, D.beltOf(s, id)), r = D.useItem(s, id);
    if (!r.ok) { say(r.msg, 'spot'); shake(el); return; }
    var words = [name + '!'], heals = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'grove') words.push('Grove +' + e.n + ': ' + e.total + ' of ' + e.need + '.');
      else if (e.k === 'groveopen') words.push('The Grove is open again.');
      else if (e.k === 'transform') words.push(formWords(s, e));
      else if (e.k === 'block') words.push('Block ' + e.total + '.');
      else if (e.k === 'heal') { words.push('You heal ' + e.n + '.'); heals += e.n; }
      else if (e.k === 'corrode') words.push('Corrode ' + e.total + '.');
      else if (e.k === 'burn') words.push('Burn +' + e.n + '.');
      else if (e.k === 'aura') words.push('Aura ' + e.total + '.');
      else if (e.k === 'dmg') words.push('The foe takes ' + e.n + '.');
      else if (e.k === 'trap') words.push('The foe is Dazed ' + e.n + '.');
      else if (e.k === 'slate') words.push(e.n ? 'Your statuses are gone.' : 'No statuses to clear.');
      else if (e.k === 'immune') words.push('No Weak or Clumsy on you ' + (e.until >= 999 ? 'this fight.' : 'until the Grove opens.'));
    });
    if (id === 'soil') words.push('This turn, each attack also burns ' + D.SHOP_N.oil + '.');
    if (id === 'scharm') words.push(D.SHOP_N.rr + ' more re-rolls this fight.');
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    save();
    renderFight();
    post(s, b0, [], heals, 80);
    say(words.join(' '));
  }
  function bag(s, tap) {
    return herbChip(s, tap) + (s.belt || []).map(function (b) { var nm = beltName(s, b); return '<span class="chip bitem-m" aria-label="' + esc(nm + (b.shop ? ', shop item, ' + b.n + ' left: ' : ', belt item: ') + itemText(s, b) + (b.shop ? '.' : '. Once a fight.')) + '">' + ic(itemIcon(b.id), b.shop ? '' : 'druid') + esc(nm) + (b.shop ? ' \u00d7' + b.n : '') + '</span>'; }).join('') + '<span class="chip gold">' + ic('gold') + s.gold + ' gold</span><span class="chip">' + ic('key') + s.keys + (s.keys === 1 ? ' key' : ' keys') + '</span>' +
      (function () {   // v1.153.0 every re-roll a fight starts with (D.fightRR); the Magician's free ones are a turn
        var n = D.fightRR(s), mg = s.cls === 'magician' && !D.isArms(s);
        return '<span class="chip pencil">' + ic('reroll') + (mg ? D.HAND.rr + ' re-rolls a turn' + (n ? ' + ' + n + ' a fight' : '') : n + (n === 1 ? ' re-roll' : ' re-rolls') + ' a fight') + '</span>';
      })();
  }
  function roomLabel(m, n) {
    var t = m.types[n], k = m.keys[n] ? ', carries a key' : '';
    if (t === 'fight') return 'Fight: ' + foeName(m.foes[n]) + ', ' + D.XP.fight + ' XP' + k;   // v1.86.0 XP
    if (t === 'elite') return 'Elite: ' + foeName(m.foes[n]) + ', ' + D.XP.elite + ' XP' + k;
    if (t === 'boss') return 'Boss: ' + foeName(m.foes[n]) + ', ' + D.XP.boss + ' XP';
    if (t === 'event') return 'Event (a choice, no fight)';
    if (t === 'gold') return 'Gold Camp (spend gold only: no sleep)';
    return t === 'chest' ? 'Chest (needs a key)' : 'Camp (sleep, train or upgrade)';
  }
  function goLabel(m, n) {
    var t = m.types[n], s = ui.S;
    if (t === 'fight' || t === 'boss' || t === 'elite') {
      var hp = D.foeHp(s.floor, m.foes[n], t === 'elite', s.level);
      return (t === 'boss' ? 'Boss: ' : t === 'elite' ? 'Elite: ' : 'Fight: ') + esc(foeName(m.foes[n])) + ' <span class="sub">' + hp + ' health \u00b7 ' + D.XP[t] + ' XP' + (m.keys[n] ? ' \u00b7 key' : '') + '</span>';
    }
    if (t === 'chest' && s.freeChest === s.floor) return 'Open the chest <span class="sub">free: Fog Path</span>';   // v1.63.0
    if (t === 'chest') return s.keys > 0 ? 'Open the chest <span class="sub">uses 1 key</span>' : 'Walk past a locked chest <span class="sub">no key</span>';
    if (t === 'event') return 'See what is there <span class="sub">an event, no fight</span>';
    if (t === 'gold') return 'Go to the Gold Camp <span class="sub">gold only</span>';
    return 'Rest at the camp <span class="sub">sleep, train or upgrade</span>';
  }
  function renderMe(where) {
    var s = cur(), pct = Math.round(100 * s.hp / s.maxHp) + '%';
    if (where === 'map') {
      $('map-hpbar').style.width = pct;
      $('map-hp').innerHTML = '<b>' + s.hp + '</b> / ' + s.maxHp;
      $('map-dice').innerHTML = ic('dice') + D.diceWords(s);   // v1.33.0: '4 dice' or '4 d6 + 1 d4'
    } else {
      $('me-hpbar').style.width = pct;
      $('me-lag').style.width = pct;
      $('me-hp').innerHTML = '<b>' + s.hp + '</b> / ' + s.maxHp;
      var f = s.fight, mage = f.aura != null, bn = mage ? f.aura : f.pBlock;
      // v1.75.0: block (the Mage: Aura) is drawn on your health bar (hatched, from the left) with a shield + number by
      // it (faint at 0). Mana and the Guardian's Grudge are chips on the You row, with the other statuses.
      var bl = mage ? 'Aura ' + f.aura + ' of ' + D.auraMax(s) + ': it soaks up hits and stays between turns' : 'Block ' + f.pBlock;
      $('me-block').className = 'bk' + (mage ? ' aura' : '') + (bn > 0 ? '' : ' zero');
      $('me-block-ic').setAttribute('href', mage ? '#i-aura' : '#i-shield');
      $('me-block-n').textContent = bn;
      $('me-block').setAttribute('aria-label', bl);
      $('me-block').title = bl;
      var mb = $('me-blk');
      mb.hidden = !(bn > 0);
      mb.className = 'blk' + (mage ? ' aura' : '');
      mb.style.width = (100 * Math.min(bn, s.hp) / s.maxHp) + '%';
      ui.lastMe = [s.hp, s.maxHp];
      $('me-fx').innerHTML = statusChips(s);
      xpBar(s, 'me-xp');   // v1.86.0
      // v1.75.0 the kit row: the bag (every artifact and gift) | the items you tap in a fight | the belt (Herbs).
      $('me-belt').hidden = !!ui.T;
      if (!ui.T) {
        beltRefresh(s);
        var bagN = bagCount(s), bb = $('me-bag');
        $('me-bag-n').textContent = bagN;
        bb.setAttribute('aria-label', bagN ? 'Your bag: ' + bagN + (bagN === 1 ? ' artifact or gift' : ' artifacts and gifts') + '. Tap to read them.' : 'Your bag is empty. Artifacts and gifts you find go here.');
        bb.classList.toggle('empty', !bagN);
        useRefresh(s);
      }
    }
  }
  function enterRoom(n) {
    if (!D.enter(ui.S, n)) return;
    ui.mapSel = -1;
    ui.sel = -1;
    save();
    if (ui.S.phase === 'over') { finish(); return; }   // a run that ended on entering (guard)
    render();
    if (ui.S.phase === 'fight') turnHello(true);
    window.scrollTo(0, 0);
  }

  // Weak / Clumsy / Frozen next to your health: icon + turns left.
  function statusChips(s) {
    var f = s.fight, h = '';
    if (!f) return '';
    // v1.75.0: the Mage's mana and the Guardian's Grudge as chips (were bars under your health).
    if (f.aura != null && f.mana != null) h += '<span' + lb('s:Mana') + ' class="st-chip mana" title="Mana: your well fills it; spells cost it" aria-label="Mana ' + f.mana + ' of ' + D.manaMax(f) + ': your well fills it; spells cost it">' + ic('mana') + 'Mana ' + f.mana + '/' + D.manaMax(f) + '</span>';
    if (f.grudge != null) { var gx = D.grudgeMax(s); h += '<span' + lb('s:Grudge') + ' class="st-chip grudge" title="Grudge: each foe hit adds 1, 2 past your block" aria-label="Grudge ' + f.grudge + ' of ' + gx + ': each foe hit adds 1, 2 past your block; Spite Strike, Grudge Mace and Hit Back spend it">' + ic('grudge') + 'Grudge ' + f.grudge + '/' + gx + '</span>'; }
    if (f.weak > 0) h += '<span' + lb('s:weak') + ' class="st-chip weak" title="' + esc(D.STATUS.weak.text) + '" aria-label="Weak ' + f.weak + ': your hits deal ' + D.weakCut(f.weak) + ' less. ' + esc(D.STATUS.weak.text) + '">' + ic('weak') + 'Weak ' + f.weak + ' <small>\u2212' + D.weakCut(f.weak) + '</small></span>';   // Weak bands: the cut shows
    if (f.hole > 0) { var hl = D.holeLeft(f); if (hl > 0) h += '<span' + lb('s:hole') + ' class="st-chip weak" aria-label="Block \u2212' + hl + ': your first block fills it; the rest lands on the foe\u2019s first hit">' + ic('shield') + 'Block \u2212' + hl + '</span>'; }   // v1.47.0 Bone Dice Game
    if (f.clumsy > 0) h += '<span' + lb('s:clumsy') + ' class="st-chip clumsy" title="' + esc(D.STATUS.clumsy.text) + '" aria-label="Clumsy, ' + f.clumsy + ' turns: ' + esc(D.STATUS.clumsy.text) + '">' + ic('clumsy') + 'Clumsy ' + f.clumsy + '</span>';
    if (f.frozen >= 0 && s.gear[f.frozen]) h += '<span' + lb('s:freeze') + ' class="st-chip freeze" aria-label="Frozen: ' + esc(D.card(s.gear[f.frozen]).name) + ' takes no die this turn">' + ic('freeze') + 'Frozen 1</span>';
    else if (f.freeze > 0) h += '<span' + lb('s:freeze') + ' class="st-chip freeze" aria-label="Frozen next turn">' + ic('freeze') + 'Frozen next</span>';
    // v1.41.0: what your charms stopped on the foe's last move, and block the Snail Shell kept.
    (f.warded || []).forEach(function (w) {
      var nm = w.s === 'hex' ? 'Hex' : D.STATUS[w.s].name, by = wardBy(cur(), w.by);
      h += '<span' + lb('s:ward') + ' class="st-chip good ward" title="' + esc(by + ' stopped ' + nm) + '" aria-label="' + esc(nm + ' blocked by ' + by) + '">' + ic('art-' + w.by) + nm + ' blocked</span>';
    });
    if (f.imm5) h += '<span' + lb('s:imm') + ' class="st-chip good imm" aria-label="' + esc(f.imm5 === 'next' ? 'Showman: the next status that would land on you is blocked, and that status cannot land on you for the rest of this fight' : 'Showman: immune to ' + (f.imm5 === 'hex' ? 'Hex' : D.STATUS[f.imm5].name) + ' for the rest of this fight') + '">' + ic('shield') + 'Immune: ' + (f.imm5 === 'next' ? 'next' : f.imm5 === 'hex' ? 'Hex' : D.STATUS[f.imm5].name) + '</span>';   // v1.82.0
    if (f.shell > 0) h += '<span' + lb('s:shell') + ' class="st-chip good shell" aria-label="' + esc('Snail Shell: ' + f.shell + ' block kept from last turn') + '">' + ic('art-shell') + 'Shell +' + f.shell + '</span>';
    if (f.nock) h += '<span' + lb('s:nock') + ' class="st-chip good" aria-label="Nock: your next bow shot this turn deals ' + f.nock.n + ' more">' + ic('nock') + 'Nock +' + f.nock.n + '</span>';
    if (f.markX) h += '<span' + lb('s:mark') + ' class="st-chip good" aria-label="Mark: your next hit deals double">' + ic('mark') + 'Mark \u00d72</span>';   // v1.36.0
    if (f.evade) h += '<span' + lb('s:duck') + ' class="st-chip good" aria-label="Duck ready: one hit of the foe\u2019s next move misses">' + ic('dodge') + 'Duck ready</span>';
    // v1.26.0 Mute (one turn) and the Mage's Mirror.
    if (f.mute > 0) h += '<span' + lb('s:mute') + ' class="st-chip mute" title="' + esc(muteText(s)) + '" aria-label="Mute this turn: ' + esc(muteText(s)) + '">' + ic('mute') + 'Mute 1</span>';
    if (f.mirror) h += '<span' + lb('s:mirror') + ' class="st-chip good" aria-label="Mirror ready: the foe\u2019s next hit goes back at it">' + ic('mirror') + 'Mirror</span>';
    // v1.28.0 Guardian: Thorns, Hold Fast, Unbreakable.
    if (f.thorns > 0) h += '<span' + lb('s:Thorns') + ' class="st-chip good thorns" title="Thorns: each foe hit takes ' + f.thorns + '" aria-label="Thorns ' + f.thorns + ': each hit the foe makes on you costs it ' + f.thorns + (f.tkeep ? '. They stop fading this fight (Bramble Wall)' : '. Drops by ' + D.cls('guardian').thornsFade + ' at the end of each turn') + '">' + ic('thorn') + 'Thorns ' + f.thorns + '</span>';
    if (f.hold) h += '<span' + lb('s:hold') + ' class="st-chip good" aria-label="Hold Fast: block you do not lose stays for next turn">' + ic('hold') + 'Hold</span>';
    if (f.unb) h += '<span' + lb('s:unb') + ' class="st-chip good" aria-label="Unbreakable: each hit of the next move deals 1 at most">' + ic('unbreak') + 'Unbreakable</span>';
    // v1.30.0 Shock (this turn: Arc hits for it) and Fire Coat burn to come if the foe attacks.
    if (f.shock > 0) h += '<span' + lb('s:Shock') + ' class="st-chip shock" title="Shock: your Arc hits for it. Gone at the end of the turn." aria-label="Shock ' + f.shock + ': Arc hits twice for it, this turn only">' + ic('spark') + 'Shock ' + f.shock + '</span>';
    if (f.flame > 0) h += '<span' + lb('s:flame') + ' class="st-chip good" aria-label="Fire Coat: if the foe attacks, burn +' + f.flame * D.flameBurn(s) + '">' + ic('fire') + 'Flame +' + f.flame * D.flameBurn(s) + '</span>';
    // Fury (v1.25.0, Warrior): your next attack card deals this much more.
    h += waneChip(s, f);
    var fd = D.furyDmg(s);
    if (fd > 0) h += '<span' + lb('s:Fury') + ' class="st-chip good fury" aria-label="Fury +' + fd + ': your next attack deals ' + fd + ' more">' + ic('up') + 'Fury +' + fd + '</span>';
    return h;
  }

  // v1.93.0 bosses-3 chips on the foe: Scorn +N, Shrug hits left, the Fuse, Slick Hide hits left, the Wind-Up bar.
  function b3Chips(s, f) {
    var h = '', on = function (id) { return D.hasTrait(f, id); }, chip = function (cls, lk, label, text) { return '<span' + lk + ' class="fx-chip ' + cls + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + text + '</span>'; };
    if (on('scorn') && f.scorn > 0) h += chip('scorn', lb('r:scorn'), 'Scorn +' + f.scorn + ': its next hits deal ' + f.scorn + ' more (block cards you played this turn; ' + f.scornCap + ' at most)', 'Scorn +' + f.scorn);
    if (on('shrug')) { var sl = Math.max(0, f.shrugN - (f.shrN || 0)); h += chip('shrug' + (sl ? '' : ' out'), lb('r:shrug'), 'Shrug: ' + sl + ' of your ' + f.shrugN + ' hits this turn still hurt it', 'Shrug ' + sl + '/' + f.shrugN); }
    if (on('fuse')) h += chip('fuse', lb('r:fuse'), 'Fuse ' + (f.fuse || 0) + ': you take it when it falls, past your block', ic('fire') + 'Fuse ' + (f.fuse || 0));
    if (on('slick') && f.slick > 0) h += chip('slick', lb('r:slick'), 'Slick Hide: its next ' + f.slick + ' hits hurt it 1 at most', 'Slick ' + f.slick);
    if (on('windup') && f.wind) { var wg = Math.min(D.B3.windNeed, Math.max(0, f.turnHp - f.hp)); h += chip('wind' + (wg >= D.B3.windNeed ? ' done' : ''), lb('r:windup'), 'Wind-Up: deal ' + D.B3.windNeed + ' this turn to stun it (' + wg + ' so far)', wg >= D.B3.windNeed ? 'Stunned!' : 'Wind-Up ' + wg + '/' + D.B3.windNeed); }
    return h;
  }
  // v1.93.0 Wane (The Pale Hour) on you: the drain, and the End 99 warning.
  function waneChip(s, f) {
    if (!D.hasTrait(f, 'wane')) return '';
    if (f.doomEnd) return '<span' + lb('r:wane') + ' class="st-chip wane end" aria-label="End: its every move is a hit of 99 now (you are at 1 health). Duck, Mirror or a thrown Long Sword stop one.">' + ic('skull') + 'End 99 next</span>';
    return '<span' + lb('r:wane') + ' class="st-chip wane" aria-label="Wane: your max health drops ' + D.B3.wane + ' at each of its moves. At 1 health its every move is End: a hit of 99.">' + ic('heart') + 'Wane \u2212' + D.B3.wane + ' max' + (s.hp <= 3 ? ' <small>1 health: End 99</small>' : '') + '</span>';
  }
  function muteText(s) {
    return s.cls === 'mage' ? 'your well gives half mana (round up)' : s.cls === 'archer' ? 'you cannot Aim (an aimed die is kept)' : s.cls === 'guardian' ? 'you get and spend no Grudge' : 'you get and use no Fury';
  }
  // v1.31.0: the foe's guard (a small shield and its number) and traits (small marks; tap or hover for the tip).
  function foeMarks(f) {
    var h = '';
    if (f.guard > 0) h += '<button type="button" class="fmark guard" data-tip="guard" title="' + esc(guardTip(f)) + '" aria-label="' + esc(guardTip(f)) + '">' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-shield"/></svg>' + f.guard + '</button>';
    (f.traits || []).forEach(function (id) {
      var x = D.TRAITS[id], off = f.off === id;   // v1.41.0 Trait Breaker: struck through
      h += '<button type="button" class="fmark trait' + (x.boss ? ' boss' : '') + (off ? ' off' : '') + '" data-tip="' + id + '" title="' + esc(x.name + ': ' + x.text + (off ? ' Broken: it does nothing (Trait Breaker).' : '')) + '" aria-label="' + esc((x.boss ? 'Boss trait ' : 'Trait ') + x.name + (off ? ', broken by Trait Breaker: it does nothing' : ': ' + x.text)) + '">' + (off ? '<s>' + esc(x.name) + '</s>' : esc(x.name)) + '</button>';
    });
    if (f.crown) h += '<button type="button" class="fmark crown" data-tip="crown" title="' + esc(crownTip()) + '" aria-label="' + esc(crownTip()) + '">' + ic('crown') + 'Bitter Crown</button>';   // v1.41.0 threat
    return h;
  }
  function crownTip() { return 'Bitter Crown (threat): this boss\u2019s statuses get past your charms (Steady Charm, Warm Coal, Clang Bell, Catch Knot).'; }
  function guardTip(f) { return 'Guard ' + f.guard + ': it gets ' + f.guard + ' block back at the start of each of its turns. Your hits break it first; the Crossbow goes through.'; }
  function foeTip(id) {
    var f = cur().fight, tip = $('foe-tip');
    if (!f || tip.dataset.on === id) { tip.hidden = true; tip.dataset.on = ''; return; }
    var x = D.TRAITS[id];
    tip.innerHTML = (id === 'guard' ? esc(guardTip(f)) : id === 'crown' ? esc(crownTip()) : '<b>' + esc(x.name) + '</b>' + (x.boss ? ' (boss trait)' : '') + ': ' + esc(x.text) + (f.off === id ? ' <i>Broken by your Trait Breaker: it does nothing.</i>' : '')) +
      (ui.T ? '' : ' <button type="button" class="btn lb-go" data-lib="' + (id === 'guard' ? 's:Guard' : id === 'crown' ? 't:crown' : 'r:' + id) + '">Library</button>');   // v1.107.1
    tip.dataset.on = id;
    tip.hidden = false;
  }
  // Words for a trait event (v1.31.0), or ''.
  function traitWords(e, foe) {
    var x = D.TRAITS[e.id];
    if (!x) return '';
    if (e.id === 'sting') return 'Sting: ' + e.n + (e.n === 1 ? ' die' : ' dice') + ' left, you lose ' + e.n + '.';
    if (e.id === 'greedy') return 'Greedy: ' + foe + ' steals ' + e.n + ' gold.';
    if (e.id === 'hextouch') return 'Hex Touch: you are Weak 1.';
    if (e.id === 'hungry') return 'Hungry: ' + foe + ' heals ' + e.n + '.';
    if (e.id === 'grows') return 'Grows: its hits deal 1 more.';
    if (e.id === 'rage') return 'Rage: its hits deal ' + e.n + ' more.';
    if (e.id === 'help') return 'Call Help: block ' + e.n + ', and its hits deal ' + D.HELP.rage + ' more.';
    if (e.id === 'phase') return 'Two Phase: guard +' + e.n + ', and its hits deal ' + D.PHASE_T.rage + ' more.';
    // v1.93.0 bosses-3
    if (e.id === 'scorn') return 'Scorn: its hits deal ' + e.n + ' more on its next move.';
    if (e.id === 'fuse') return e.up ? 'Fuse +' + e.up + ': ' + e.n + ' when it falls.' : 'BOOM! The fuse blows: you lose ' + e.n + '.';
    if (e.id === 'wane') return e.end ? 'Wane: you are at 1 health. From now on its every move is End 99.' : 'Wane: your max health drops ' + e.n + ' (now ' + e.max + ').';
    if (e.id === 'windup') return e.broke ? 'Stunned! ' + foe + ' loses its Blow.' : 'Wind-Up: deal ' + e.n + ' this turn, or it Blows.';
    return x.name + ': you lose ' + e.n + '.';   // Spiked, Nettle Skin, Bitter End
  }

})();
