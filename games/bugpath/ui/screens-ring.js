// Bug Path UI, screens part 2 of 5: the build ring, tip cards, the quarter card, buying, new-bug notes, hit tips.
(function () {
  'use strict';
  var priv = window.BugPathScreens;   // names shared between the screens parts (CODE-STRUCTURE.md)
  var scr = priv.st;
  var $ = priv.$, BP = priv.BP, NOTE = priv.NOTE, PL = priv.PL, TIPS = priv.TIPS, UI = priv.UI, W = priv.W,
      avoidBoxes = priv.avoidBoxes, boxOf = priv.boxOf, closeMenu = priv.closeMenu, cv = priv.cv, esc = priv.esc,
      ic = priv.ic, iconAll = priv.iconAll, menu = priv.menu, menuEl = priv.menuEl, placeCard = priv.placeCard,
      saveRun = priv.saveRun, spent = priv.spent, toastEl = priv.toastEl, write = priv.write;
  function plural() { return priv.plural.apply(this, arguments); }   // in a later part
  function refresh() { return priv.refresh.apply(this, arguments); }   // in a later part
  function tell() { return priv.tell.apply(this, arguments); }   // in a later part
  function toast() { return priv.toast.apply(this, arguments); }   // in a later part
  priv.bugNew = bugNew; priv.nextNote = nextNote; priv.quarterCard = quarterCard; priv.ring = ring;
  priv.tipCard = tipCard;
  // the build ring: one round button a tower (icon + cost). The first tap picks one and the caption says what it
  // does; a second tap on it builds. Too little gold: the caption says how much it needs.
  function ring(bw, bh) {
    var sel = UI.sel, road = !!sel.path, kit = road ? UI.s.kit.filter(function (k) { return BP.TOWERS[k].road; }) : sel.q != null ? UI.s.kit.filter(function (k) { return BP.TOWERS[k].small; }) : UI.s.kit;
    // v1.124.0 a whole square: its bases too (a Bottle Cap on water), and Sell base on an empty base. A water square
    // with no cap takes the water towers only.
    var whole = !road && sel.q == null, base = whole ? BP.baseAt(UI.s, sel.c, sel.r) : null;
    if (whole && sel.water && !base) kit = kit.filter(function (k) { return BP.WATER_T[k]; });
    var bases = whole ? (UI.s.chBases || BP.ownedBases(UI.save)).filter(function (b) { return BP.canBase(UI.s, b, sel.c, sel.r); }) : [];
    // v1.128.0 on land the bases sit behind one Base button (a ring of their own, with Back); on water the cap shows at once
    var landB = whole && !sel.water && bases.length;
    var items = sel.baseRing && landB ? bases.map(function (b) { return { b: b }; }).concat([{ back: 1 }])
      : kit.map(function (k) { return { k: k }; }).concat(landB ? [{ bmenu: 1 }] : bases.map(function (b) { return { b: b }; })).concat(base ? [{ sell: base }] : []);
    if (!items.length) { UI.sel = null; closeMenu(); toast(sel.water ? 'Water: only a Sprinkler, Rain Barrel or Storm Rod stands here, or any tower on a Bottle Cap.' : 'Only small towers fit a quarter, and none is in your loadout.'); return; }
    var box = boxOf(sel), avoid = avoidBoxes(), slots = PL.ringSlots({ w: bw, h: bh }, box, items.length, avoid);
    var where = road ? 'the road' : sel.q != null ? 'this quarter' : sel.water ? 'this water square' : 'this square';
    var h = '<div class="tm-ring" role="dialog" aria-label="Build on ' + where + '">' + (road ? '<span class="tm-sq" aria-hidden="true" style="left:' + box.x + 'px;top:' + box.y + 'px;width:' + box.w + 'px;height:' + box.h + 'px"></span>' : '');
    items.forEach(function (it, i) {
      var s = slots[i]; if (!s) return;
      var pos = '" style="left:' + (s.x - PL.BTN / 2) + 'px;top:' + (s.y - PL.BTN / 2) + 'px">';
      if (it.bmenu) { h += '<button class="tm-rb bmenu" type="button" data-f="bmenu" aria-label="Bases: ' + bases.map(function (b) { return BP.BASES[b].name; }).join(', ') + pos + '<canvas width="52" height="52" data-base="cork"></canvas><span class="c">Base</span></button>'; return; }
      if (it.back) { h += '<button class="tm-rb bback" type="button" data-f="bback" aria-label="Back to the towers' + pos + '<span class="c">Back</span></button>'; return; }
      if (it.sell) { var sv = BP.baseSellValue(it.sell);
        h += '<button class="tm-rb sellb" type="button" data-f="sellbase" data-sellbase="1" aria-label="Sell the ' + BP.BASES[it.sell.k].name + ', +' + sv + ' gold' + pos + '<canvas width="52" height="52" data-base="' + it.sell.k + '"></canvas><span class="c">+' + sv + '</span></button>'; return; }
      if (it.b) { var B = BP.BASES[it.b], bpoor = UI.s.gold < B.cost, bon = sel.pick === 'base:' + it.b;
        h += '<button class="tm-rb base' + (bpoor ? ' poor' : '') + '" type="button" data-f="base-' + it.b + '" data-base="' + it.b + '" aria-pressed="' + bon + '" aria-label="' + B.name + ' (a base), ' + B.cost + ' gold' + (bpoor ? ', not enough gold' : '') + pos + '<canvas width="52" height="52" data-base="' + it.b + '"></canvas><span class="c">' + B.cost + '</span></button>'; return; }
      var k = it.k, T = BP.TOWERS[k], c = costHere(k), poor = UI.s.gold < c, on = sel.pick === k, no = whole && notHere(k);
      h += '<button class="tm-rb pick' + (poor ? ' poor' : '') + (no ? ' no' : '') + '" type="button" data-f="b-' + k + '" data-k="' + k + '" aria-pressed="' + on + '" aria-label="' + T.name + ', ' + c + ' gold' + (no ? ', ' + no : poor ? ', not enough gold' : '') + pos +
        '<canvas width="52" height="52" data-icon="' + k + '"></canvas><span class="c">' + c + '</span></button>';
    });
    var pk = sel.pick && kit.indexOf(sel.pick) >= 0 ? sel.pick : null, T0 = pk && BP.TOWERS[pk], c0 = pk && costHere(pk), pb = sel.pick && sel.pick.indexOf('base:') === 0 && bases.indexOf(sel.pick.slice(5)) >= 0 ? sel.pick.slice(5) : null;
    // v1.135.0 the caption: the name, then one line of numbers (cost here first); the tower's note is kept for screen readers
    var line = pk ? '<b>' + T0.name + '</b><br><span class="icl">' + ic(W.towerLine(pk).replace(/^\d+ \{coin\}/, c0 + ' {coin}')) + '</span><span class="sr-only"> ' + NOTE[pk] + '</span>' + wetLine(pk) + (whole && notHere(pk) ? '<br>' + notHere(pk) + '.' : BP.atCap(UI.s) ? '<br>Tower limit ' + UI.s.cap + '/' + UI.s.cap + '. Sell one first.' : UI.s.gold < c0 ? '<br>Needs ' + ic((c0 - UI.s.gold) + ' {coin}') + ' more.' : '<br><small>Tap it again to build.</small>')
      : pb ? '<b>' + BP.BASES[pb].name + '</b> \u00b7 a base<br><span class="icl">' + ic(BP.BASES[pb].cost + ' {coin} \u00b7 ' + W.BASES[pb]) + '</span><span class="sr-only"> ' + BP.BASES[pb].text + '</span>' + (UI.s.gold < BP.BASES[pb].cost ? '<br>Needs ' + ic((BP.BASES[pb].cost - UI.s.gold) + ' {coin}') + ' more.' : '<br><small>Tap it again to place it.</small>')
      : sel.baseRing && landB ? '<b>Bases</b><br>A base goes under a tower and stays when you sell it. Tap one to read it, again to place it.' : '<b>' + (road ? 'A road square' : sel.q != null ? 'A free quarter' : base ? 'On a ' + BP.BASES[base.k].name : sel.water ? 'A water square' : 'Build a tower') + '</b><br>' + (road ? 'Only a Snap Trap goes here. ' : sel.q != null ? 'Small towers only. ' : sel.water && !base ? 'Water towers only, or a Bottle Cap first. ' : '') + 'Tap one to read it, again to build.';
    // v1.127.0 a special square says its rule first; v1.148.0 (floor tips) from data/places.js, and with a tower
    // picked, what that tower gets here ('Here: +25% fire rate', or 'Here: nothing for a Pin')
    var spk = sel.q == null ? placeAt(sel.c, sel.r) : null;
    if (spk) { var fx = pk && spk.fx ? spk.fx(pk, UI.s) : null;
      line = '<span class="sqk"><b>' + spk.name + '</b>: ' + esc(spk.tip()) + (pk && spk.fx ? '<br><span class="sqfx">' + (fx ? 'Here: ' + esc(fx) : 'Here: nothing for a ' + esc(BP.TOWERS[pk].name)) + '</span>' : '') + '</span><br>' + line; }
    h += '<p class="tm-cap" aria-live="polite">' + line + '</p></div>';
    menuEl.innerHTML = h;
    iconAll(menuEl);
    menuEl.querySelectorAll('canvas[data-base]').forEach(function (c) { var g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); UI.drawBase(g, c.dataset.base, 13, 13, 24); });
    var cap = menuEl.querySelector('.tm-cap'), btns = slots.slice(0, items.length).map(function (s) { return { x: s.x - PL.BTN / 2, y: s.y - PL.BTN / 2, w: PL.BTN, h: PL.BTN }; });
    placeCap(cap, bw, bh, btns.concat([box], avoid));
    menuEl.querySelectorAll('.tm-rb.pick').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k;
        if (UI.sel.pick !== k) { UI.sel.pick = k; refresh(); return; }
        if (whole && notHere(k)) { tell(BP.TOWERS[k].name + ': ' + notHere(k) + '.'); return; }
        if (UI.s.gold < costHere(k)) { tell(BP.TOWERS[k].name + ' needs ' + costHere(k) + ' gold.'); return; }
        buy(k);
      };
    });
    var bm = menuEl.querySelector('.tm-rb.bmenu'); if (bm) bm.onclick = function () { UI.sel.baseRing = 1; UI.sel.pick = null; refresh(); var f = menuEl.querySelector('.tm-rb.base'); if (f) f.focus({ preventScroll: true }); };
    var bb = menuEl.querySelector('.tm-rb.bback'); if (bb) bb.onclick = function () { UI.sel.baseRing = 0; UI.sel.pick = null; refresh(); var f = menuEl.querySelector('.tm-rb.bmenu'); if (f) f.focus({ preventScroll: true }); };
    menuEl.querySelectorAll('.tm-rb.base').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.base, B = BP.BASES[k];
        if (UI.sel.pick !== 'base:' + k) { UI.sel.pick = 'base:' + k; refresh(); return; }
        if (UI.s.gold < B.cost) { tell(B.name + ' needs ' + B.cost + ' gold.'); return; }
        if (BP.placeBase(UI.s, k, UI.sel.c, UI.sel.r)) {
          UI.sel = { tile: 1, c: UI.sel.c, r: UI.sel.r, water: UI.sel.water };   // the ring stays: now a tower for it
          tell(B.name + ' placed. Now pick a tower for it. ' + UI.s.gold + ' gold left.'); saveRun(); refresh();
          var f = menuEl.querySelector('.tm-rb.pick'); if (f) f.focus({ preventScroll: true });
        }
      };
    });
    var sb = menuEl.querySelector('.tm-rb.sellb');
    if (sb) sb.onclick = function () { var nm = BP.BASES[base.k].name, v = BP.sellBase(UI.s, sel.c, sel.r); UI.sel = null; tell(nm + ' sold for ' + v + ' gold.'); saveRun(); refresh(); cv.focus({ preventScroll: true }); };
  }
  // v1.148.0 (floor tips) a tapped special road square with nothing to build: a small bubble with its one line
  function tipCard(bw, bh) {
    var p = placeAt(UI.sel.c, UI.sel.r); if (!p) { UI.sel = null; closeMenu(); return; }
    menuEl.innerHTML = '<div class="tm-pop ptb" role="dialog" aria-label="' + esc(p.name + ': ' + p.tip()) + '"><canvas width="44" height="44" data-place="' + p.id + '" aria-hidden="true"></canvas><p><b>' + esc(p.name) + '</b>' + esc(p.tip()) + '</p><span class="tm-arrow" aria-hidden="true"></span></div>';
    var cv2 = menuEl.querySelector('canvas[data-place]'); if (window.BugPathLib && BugPathLib.icon) { cv2.width = 60; cv2.height = 60; BugPathLib.icon(cv2, 'place', p.id); }
    placeCard(menuEl.firstElementChild, boxOf(UI.sel), bw, bh);
    tell(p.name + ': ' + p.tip());
  }
  // v1.148.0 (floor tips) the first stage with a place kind: a small card at the stage start, once a kind ever
  // (save.pt: a bit per DATA.PLACES index). It sits at the board's top or bottom, never over the next-wave list;
  // It never takes a tap (the tap goes on to the board): the first tap on the board or the first wave closes it.
  var pnEl = null;
  UI.placeNew = function () {
    var D = window.BugPathData; if (!D.placesOn || !UI.s) return;
    var bits = UI.save.pt || 0, nw = D.placesOn(UI.s.map).filter(function (p) { return !(bits & (1 << D.PLACES.indexOf(p))); });
    if (!nw.length) return;
    nw.forEach(function (p) { bits |= 1 << D.PLACES.indexOf(p); }); UI.save.pt = bits; write();
    if (!pnEl) { pnEl = document.createElement('div'); pnEl.id = 'pnew'; pnEl.className = 'pnew'; pnEl.setAttribute('role', 'note'); pnEl.setAttribute('aria-labelledby', 'pnew-h'); $('wrap').appendChild(pnEl); }
    pnEl.innerHTML = '<h3 id="pnew-h">New on this stage</h3>' + nw.map(function (p) {
      return '<p class="pnr" data-k="' + p.id + '"><canvas width="60" height="60" data-place="' + p.id + '" aria-hidden="true"></canvas><span><b>' + esc(p.name) + '</b>' + esc(p.tip()) + '</span></p>'; }).join('') +
      '<p class="pnx">It goes at your first tap or wave.</p>';
    pnEl.hidden = false; UI.bugNewClose();   // review fix 1: this card goes first (the wave's tips stay in the list and for screen readers)
    pnEl.querySelectorAll('canvas[data-place]').forEach(function (c) { if (window.BugPathLib && BugPathLib.icon) BugPathLib.icon(c, 'place', c.dataset.place); });
    // top or bottom of the board: the first that misses the next-wave list (and the toast at the top)
    var nl = $('nwl'), wr = $('wrap').getBoundingClientRect(), bh = UI.tile * UI.s.rows, h = pnEl.offsetHeight;
    var L = nl && !nl.hidden ? nl.getBoundingClientRect() : null, ys = [bh - h - 6, 6];
    clearTimeout(toast.h); toastEl.textContent = '';   // the card names the stage's news; the start toast would sit under it
    var y = ys.filter(function (v) { return !L || v + wr.top + h <= L.top - 2 || v + wr.top >= L.bottom + 2; })[0];
    pnEl.style.top = Math.max(2, y != null ? y : 6) + 'px';
    tell('New on this stage. ' + nw.map(function (p) { return p.name + ': ' + p.tip(); }).join(' '));
  };
  UI.placeNewClose = function () { if (pnEl) pnEl.hidden = true; };
  // v1.158.1 (rain-marks) a spark or bolt tower in the ring, once bugs can get Wet (the Garden on): what Wet does to its hits
  function wetLine(k) { var kd = BP.TOWERS[k].kind; return (kd === 'spark' || kd === 'bolt' || kd === 'mirror') && UI.s && BP.worldOf(UI.s.map).id >= 2 ? '<br><span class="wetx">' + ic('{wet}') + ' Wet bugs: x' + BP.COMBO.wetSpark + '</span>' : ''; }
  // v1.148.0 the place on a square of this run (data/places.js), or null
  function placeAt(c, r) { var D = window.BugPathData; return D.placeAt ? D.placeOf(D.placeAt(UI.s, c, r)) : null; }
  UI.placeAt = placeAt;
  function costHere(k) { var sel = UI.sel || {}; return sel.c != null && sel.q == null && !sel.path ? BP.buildCost(UI.s, k, sel.c, sel.r) : BP.costOf(UI.s, k); }
  // v1.124.0 why a tower in the loadout cannot go on the picked square ('' when it can, gold aside)
  function notHere(k) {
    var T = BP.TOWERS[k];
    if (T.rooms && T.rooms.indexOf(BP.worldOf(UI.s.map).id) < 0) return 'only in the Garage and the Roof';
    if (T.one && UI.s.towers.some(function (t) { return t.k === k; })) return 'one ' + T.name + ' a map';
    return '';
  }
  scr.WATER_SAY = { sprinkler: 'push +0.3', barrel: 'splash +0.3', rod: '+1 jump to wet bugs' };
  UI.waterSay = scr.WATER_SAY;
  // the caption: a bar across the board, top first, else bottom, else the nearest row clear of the buttons
  function placeCap(cap, bw, bh, boxes) {
    var H = cap.offsetHeight, ys = [4, bh - 4 - H];
    for (var y = 4; y <= bh - 4 - H; y += 6) ys.push(y);
    for (var i = 0; i < ys.length; i++) {
      var r = { x: 4, y: ys[i], w: bw - 8, h: H };
      if (!boxes.some(function (b) { return PL.hit(r, b); })) { cap.style.top = ys[i] + 'px'; return; }
    }
    // nothing clear (a tall list beside a full ring): keep off the buttons and the square, over the list
    for (var j = 0; j < ys.length; j++) {
      var r2 = { x: 4, y: ys[j], w: bw - 8, h: H };
      if (!boxes.slice(0, -1).some(function (b) { return PL.hit(r2, b); })) { cap.style.top = ys[j] + 'px'; return; }
    }
    cap.style.top = '4px';
  }
  // a split square: its 4 quarters in a card beside it (a free one opens the ring round that quarter)
  function quarterCard(bw, bh) {
    var sel = UI.sel;
    var qs = [0, 1, 2, 3].map(function (q) {
      var lane = !!UI.s.laneQ[sel.c + ',' + sel.r + ',' + q], t = BP.towerAt(UI.s, sel.c, sel.r, q);
      return '<button class="btn quarter' + (lane ? ' lane' : t ? ' has' : '') + '" type="button" data-f="q' + q + '" data-q="' + q + '"' + (lane ? ' disabled' : '') +
        ' aria-label="Quarter ' + (q + 1) + ': ' + UI.quarterSay(sel.c, sel.r, q) + '">' + (lane ? 'path<small>no build</small>' : t ? BP.TOWERS[t.k].name : 'free') + '</button>';
    }).join('');
    menuEl.innerHTML = '<div class="tm-pop tm-q" role="dialog" aria-label="Split square: 4 quarters"><div class="quarters" role="group" aria-label="The 4 quarters of this square">' + qs + '</div>' +
      '<p class="say"><b>Split square:</b> tap a free quarter, then a small tower (' + UI.s.kit.filter(function (k) { return BP.TOWERS[k].small; }).map(function (k) { return BP.TOWERS[k].name; }).join(', ') + '). Big towers need a whole square.</p><span class="tm-arrow" aria-hidden="true"></span></div>';
    placeCard(menuEl.firstElementChild, boxOf(sel), bw, bh);
    menuEl.querySelectorAll('.quarter').forEach(function (b) { b.onclick = function () { UI.pickQuarter(sel.c, sel.r, +b.dataset.q); }; });
  }
  // gold came in or went out: the buy buttons follow (ui/main.js calls this each time the gold changes)
  UI.menuGold = function () {
    if (!UI.sel || !UI.s) return;
    if (UI.sel.tower) {
      var t = UI.sel.tower, up = $('up');
      if (up) { var uc = BP.upCost(t, UI.s); up.disabled = uc == null || UI.s.gold < uc; }
      menuEl.querySelectorAll('.fcard').forEach(function (b) { var fc = BP.upCost(t, UI.s, b.dataset.side); b.disabled = fc == null || UI.s.gold < fc; });
    } else if (menuEl.querySelector('.tm-rb')) {
      var cost = function (b) { return b.dataset.k ? costHere(b.dataset.k) : b.dataset.base && !b.dataset.sellbase ? BP.BASES[b.dataset.base].cost : 0; };
      var poorNow = [].map.call(menuEl.querySelectorAll('.tm-rb'), function (b) { return UI.s.gold < cost(b); }).join();
      if (poorNow !== [].map.call(menuEl.querySelectorAll('.tm-rb'), function (b) { return b.classList.contains('poor'); }).join()) menu();
    }
  };
  function buy(k) {
    if (!UI.sel || UI.mode !== 'play') return;
    var road = !!UI.sel.path;
    if (!road && !UI.sel.tile) return;
    if (BP.atCap(UI.s)) { toast('Tower limit ' + UI.s.cap + '/' + UI.s.cap + '. Sell one first.'); tell('Tower limit: ' + UI.s.cap + ' towers. Sell one to build another.'); return; }   // v1.144.1
    var t = BP.build(UI.s, k, UI.sel.c, UI.sel.r, road ? undefined : UI.sel.q);
    if (t) { UI.sel = null; tell(BP.TOWERS[k].name + ' built' + (road ? ' on the road' : BP.onWaterSq(UI.s, t) ? ' on water' : '') + '. ' + UI.s.gold + ' gold left.'); spent(t); saveRun(); cv.focus({ preventScroll: true }); }
    refresh();
  }
  function nextNote() {
    if (!UI.s || UI.s.running || UI.s.over || UI.mode !== 'play') return '';
    var w = UI.s.wave + 1, ks = BP.newKinds(UI.s, w), boss = BP.bossOf(UI.s, w);
    var parts = BP.wavesOf(UI.s)[w - 1].map(function (g) { return g[1] + ' ' + plural(BP.BUGS[g[0]].name, g[1]); });
    var tips = ks.map(function (k) { return TIPS[k]; }).filter(Boolean);
    if (boss && ks.indexOf(boss) < 0) tips.push(TIPS[boss]);
    if (boss && BP.elderOn(UI.s.map) && scr.ELDER_TIP[boss]) tips.push(scr.ELDER_TIP[boss]);   // v1.130.0 an Elder's tip
    var T = BP.MAPS[UI.s.map].tiers; if (T && w === T.from) tips.push(T.per20[1] ? 'Elites and Leaders from this wave.' : 'Elites from this wave: x' + BP.TIER_HP[2] + ' health, x' + BP.TIER_GOLD[2] + ' gold.');   // elites-mid: the stage's first tier wave
    if (w === 1) (BP.COMBOS || []).forEach(function (c, i) { if (c.stage === UI.s.map && !((UI.save.cb || 0) & (1 << i))) tips.push(c.tip); });   // v1.130.0 the teaching stage's combo tip (until it is found)
    var ht = hitTip(BP.wavesOf(UI.s)[w - 1].map(function (g) { return g[0]; }));
    // v1.126.0 hidden tags: '3 hidden Roaches.' (the bugs that come hidden this wave; Shades are hidden anyway)
    var hd = BP.waveList(UI.s).rows.filter(function (r) { return r.hid && !BP.BUGS[r.k].hide; }).map(function (r) { return r.n + ' hidden ' + plural(BP.BUGS[r.k].name, r.n); });
    // v1.139.0 packs: '8 Hoppers and 6 Beetles come together, in one pack.'
    var pks = BP.packList(UI.s.map, w).map(function (p) { return p.map(function (g) { return g[1] + ' ' + plural(BP.BUGS[g[0]].name, g[1]); }).join(' and ') + ' come together, in one pack.'; });
    if (boss && BP.BUGS[boss].dig && UI.s.map === MOLE_HILL) tips.push(DIG_TIP);   // v1.139.0 Mole Hill stays a Stamp stage (the user's ok)
    UI.nextTips = { w: w, ks: ks.filter(function (k) { return TIPS[k]; }).concat(boss && ks.indexOf(boss) < 0 && TIPS[boss] ? [boss] : []), more: tips.filter(function (t) { return ks.concat([boss]).every(function (k) { return TIPS[k] !== t; }); }).concat(hd.length ? [hd.join(', ') + ': a Lamp shows them.'] : []) };
    return '<b>Wave ' + w + ':</b> ' + parts.join(', ') + '.' + (pks.length ? ' ' + pks.join(' ') : '') + (hd.length ? ' ' + hd.join(', ') + ': a Lamp shows them.' : '') + (tips.length ? ' ' + tips.join(' ') : '') + (ht ? ' ' + ht : '');
  }
  // Bug Path review fix 1: a short screen (760 px tall or less) has no room for the tip line under the board, so before a
  // wave with something new (a new bug, a boss, Elites, a combo, hidden bugs) its tips come as a card on the board, once a
  // wave. A tap on the board (taps go through it, as on the first-time card) or Start closes it. The tip line stays for screen readers (sr-only, not hidden).
  var bnEl = null;
  function bugNew() {
    var N = UI.nextTips; if (!UI.compact || !N || !(N.ks.length || N.more.length) || UI.mode !== 'play' || UI.s.running || UI.s.over) return;
    var id = UI.s.map + ':' + N.w + ':' + (UI.s.ch || 0); if (UI.bugNewFor === id) return;
    if ($('pnew') && !$('pnew').hidden) return;   // the stage's own first-time card goes first
    UI.bugNewFor = id;
    if (!bnEl) { bnEl = document.createElement('div'); bnEl.id = 'bnew'; bnEl.className = 'pnew bnew'; bnEl.setAttribute('role', 'note'); bnEl.setAttribute('aria-labelledby', 'bnew-h'); $('wrap').appendChild(bnEl); }
    bnEl.innerHTML = '<h3 id="bnew-h">Wave ' + N.w + ': new</h3>' + N.ks.map(function (k) {
      return '<p class="pnr" data-k="' + k + '"><canvas width="60" height="60" data-k="' + k + '" aria-hidden="true"></canvas><span>' + esc(TIPS[k]) + '</span></p>'; }).join('') +
      N.more.map(function (t) { return '<p class="bnm">' + esc(t) + '</p>'; }).join('') + '<p class="pnx">It goes at your first tap or wave.</p>';
    bnEl.hidden = false;
    bnEl.querySelectorAll('canvas[data-k]').forEach(function (c) { if (window.BugPathLib && BugPathLib.icon) BugPathLib.icon(c, 'bug', c.dataset.k); });
    var nl = $('nwl'), wr = $('wrap').getBoundingClientRect(), bh = UI.tile * UI.s.rows, h = bnEl.offsetHeight;
    var L = nl && !nl.hidden ? nl.getBoundingClientRect() : null, ys = [6, bh - h - 6];
    var y = ys.filter(function (v) { return !L || v + wr.top + h <= L.top - 2 || v + wr.top >= L.bottom + 2; })[0];
    bnEl.style.top = Math.max(2, y != null ? y : 6) + 'px';
  }
  UI.bugNewClose = function () { if (bnEl) bnEl.hidden = true; };

  var MOLE_HILL = 10, DIG_TIP = UI.DIG_TIP = 'Dig boss: Stamp hits it when it pops up.';
  // v1.104.0 the hit table in the next-wave tip: for the first 2 traits the wave has (shells, flyers, hidden, big),
  // your towers, best first: 'Shells: Stamp x1, Ink Pot x1, Pin \u2013.' Read from BP.HITS.
  var TIP_TRAITS = [['shell', function (B) { return B.shell; }], ['fly', function (B) { return B.fly; }], ['hide', function (B) { return B.hide; }], ['big', function (B) { return B.big && !B.boss; }]];
  function hitMark(v) { return v === 0 ? '\u2013' : v === 0.5 ? 'x\u00bd' : 'x' + v; }
  function hitTip(kinds) {
    if (!BP.HITS) return '';
    var kit = (UI.s.kit || BP.ORDER).filter(function (k) { return BP.HITS[k] && BP.TOWERS[k].kind !== 'mirror'; });
    var out = TIP_TRAITS.filter(function (tt) { return kinds.some(function (k) { return tt[1](BP.BUGS[k]); }); }).slice(0, 2).map(function (tt) {
      var t = tt[0], ks = kit.slice().sort(function (a, b) { return BP.HITS[b][t] - BP.HITS[a][t]; });
      var good = ks.filter(function (k) { return BP.HITS[k][t] >= 1; }).slice(0, 2), bad = ks.filter(function (k) { return BP.HITS[k][t] < 1; }).slice(-1);
      return BP.TRAIT_NAME[t] + ': ' + good.concat(bad).map(function (k) { return BP.TOWERS[k].name + ' ' + hitMark(BP.HITS[k][t]); }).join(', ') + '.';
    });
    return out.join(' ');
  }
  UI.hitTip = hitTip;

})();
