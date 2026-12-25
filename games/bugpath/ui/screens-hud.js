// Bug Path UI, screens part 3 of 5: the HUD and flow, the toast, the world select and the tower tree.
(function () {
  'use strict';
  var priv = window.BugPathScreens;   // names shared between the screens parts (CODE-STRUCTURE.md)
  var scr = priv.st;
  var $ = priv.$, BP = priv.BP, NC = priv.NC, UI = priv.UI, W = priv.W, bugNew = priv.bugNew, draw = priv.draw,
      drawRange = priv.drawRange, drawTower = priv.drawTower, esc = priv.esc, ic = priv.ic, live = priv.live,
      mapsEl = priv.mapsEl, menu = priv.menu, nextEl = priv.nextEl, nextNote = priv.nextNote, pnText = priv.pnText,
      rangeBox = priv.rangeBox, speedBtn = priv.speedBtn, startBtn = priv.startBtn, startL = priv.startL,
      toastEl = priv.toastEl, write = priv.write;
  function nextList() { return priv.nextList.apply(this, arguments); }   // in a later part
  priv.drawIcs = drawIcs; priv.hud = hud; priv.refresh = refresh; priv.tell = tell; priv.toast = toast;
  priv.towerIc = towerIc; priv.treeView = treeView;
  // ---- HUD and flow
  UI.shownGold = -1;
  function hud() {
    $('lives').textContent = UI.s ? UI.s.lives : BP.LIVES;
    $('gold').textContent = UI.s ? UI.s.gold : BP.GOLD;
    $('wave').textContent = UI.s ? UI.s.wave + '/' + UI.s.waves : '0/20';
    var mkn = UI.s ? BP.markCount(UI.s.mk) : 0, mh = $('mkhud');   // v1.129.0 the run's marks
    if (mh) { mh.hidden = !mkn; mh.textContent = mkn ? '\u25c6' + mkn : ''; mh.setAttribute('aria-label', mkn + (mkn === 1 ? ' mark' : ' marks')); }
    $('lives-box').classList.toggle('low', !!UI.s && UI.s.lives <= 5);
    var cb = $('cap-box'), cap = UI.s && UI.s.ch && UI.s.cap;   // v1.144.1 a Challenge's tower limit: Towers 7/9
    cb.hidden = !cap; if (cap) { $('caphud').textContent = BP.towerCount(UI.s) + '/' + cap; cb.classList.toggle('full', BP.atCap(UI.s)); cb.setAttribute('aria-label', 'Towers: ' + BP.towerCount(UI.s) + ' of ' + cap); }
  }
  // The Start button. Review fix 12: once a wave's last bug is out it calls the next wave early: 'Wave 8 +7' (the gold
  // left to get for calling now, after Lean Purse; it counts down each second). UI.egShown: the value on show (frame).
  function earlyNow() { var s = UI.s; return UI.mode === 'play' && s && BP.canCall(s) ? Math.floor(BP.earlyGold(s) * (1 - (s.mkGold || 0)) + 1e-9) : -1; }
  function startView() {
    var can = UI.mode === 'play' && UI.s && !UI.s.running && !UI.s.over, eg = earlyNow();
    UI.egShown = eg;
    startBtn.disabled = !can && eg < 0;
    startBtn.classList.toggle('early', eg >= 0);
    if (eg >= 0) {
      startL.innerHTML = 'Wave ' + (UI.s.wave + 1) + ' <b class="eg">+' + eg + '</b>';
      startBtn.setAttribute('aria-label', 'Call wave ' + (UI.s.wave + 1) + ' early: ' + eg + ' gold more');
      return;
    }
    startBtn.removeAttribute('aria-label');
    startL.textContent = UI.s && UI.s.over ? (UI.s.ch ? (UI.s.won ? 'Challenge held' : 'Challenge lost') : UI.s.won ? 'Stage held' : 'Stage lost') : UI.s && UI.s.running ? 'Wave ' + UI.s.wave + ' of ' + UI.s.waves :   // v1.151.0 (it said 'coming' while the wave was on)
      (UI.compact || NC() > 7 ? 'Wave ' : 'Start wave ') + (UI.s ? Math.min(UI.s.wave + 1, UI.s.waves) : 1);
  }
  UI.earlyNow = earlyNow; UI.startView = startView;
  function refresh() {
    hud();
    startView();
    // Bug Path review fix 3: one button cycles 1x, 2x, 3x (pressed: faster than 1x)
    speedBtn.textContent = UI.speed + 'x';
    speedBtn.setAttribute('aria-pressed', UI.speed > 1 ? 'true' : 'false');
    speedBtn.setAttribute('aria-label', 'Speed ' + UI.speed + 'x. Tap for ' + (UI.speed % 3 + 1) + 'x');
    nextEl.innerHTML = nextNote();
    nextList();
    nextEl.classList.toggle('sr-only', UI.compact);   // review fix 1 (it was hidden on short screens, for screen readers too)
    nextEl.hidden = false;
    if (UI.compact && UI.mode === 'play' && UI.s && !UI.s.running) bugNew(); else if (!UI.compact || UI.mode !== 'play') UI.bugNewClose();
    // Bug Path review bug 10: the app's "New version ready" bar waits for the wave to end (bugpath.css body.bp-wave)
    document.body.classList.toggle('bp-wave', !!(UI.s && UI.s.running && !UI.s.over && UI.mode !== 'pick'));
    UI.shownGold = UI.s ? UI.s.gold : -1;
    menu();
    if (UI.chRefresh) UI.chRefresh();   // v1.140.0 Challenge: the Hint button, the ghost, the HUD flag
    draw();
  }
  function tell(t) { live.textContent = UI.tidy(t); }
  // v1.130.0 Elder tips; a new combo's first-time banner (once a save: save.cb, a bit per COMBOS index)
  scr.ELDER_TIP = UI.ELDER_TIP = { stag: 'Elder Stag Beetle: shields come back every 3 s.', mother: 'Elder Moth Mother: her Dust hides bugs near her.', king: 'Elder Roach King: he feasts once a second.' };
  UI.comboNew = function (id) {
    var i = (BP.COMBOS || []).map(function (c) { return c.id; }).indexOf(id); if (i < 0) return;
    var bit = 1 << i; if ((UI.save.cb || 0) & bit) return;
    UI.save.cb = (UI.save.cb || 0) | bit; write();
    var c = BP.COMBOS[i]; if (UI.addFx) UI.addFx('banner', 2.0, { title: c.name, sub: 'NEW COMBO' });
    toast('New combo: ' + c.name); tell('New combo: ' + c.name + '. ' + c.text);
  };
  function toast(t) {
    toastEl.textContent = UI.tidy(t); clearTimeout(toast.h);
    toast.h = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }

  // ---- the world select (bug-path-2/bp2-world mock): a card a world, its stages as chips with stars,
  // locked worlds 'Coming soon', and the Tower tree button with your Crumbs.
  var STAR = '\u2605', STAR0 = '\u2606';   // Bug Path review fix 14: a lit star is filled, an unlit one an outline
  function starRow(n) { return '<span class="stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i' + (i < n ? ' class="on"' : '') + '>' + (i < n ? STAR : STAR0) + '</i>'; }).join('') + '</span>'; }
  function stageNote(m) {
    var b = UI.save.best[m], w = BP.worldOf(m), i = w.stages.indexOf(m), n = BP.starsOf(b), W = BP.MAPS[m].waves.length;
    if (!BP.unlocked(UI.save, m)) return 'Win ' + BP.MAPS[w.stages[i - 1]].name + ' to open';
    return b && b.won ? 'Won · ' + n + (n === 1 ? ' star' : ' stars') + ' · best ' + b.lives + ' lives' : b ? 'Best: ' + b.wave + ' of ' + W + ' waves' : BP.MAPS[m].about;
  }
  // v1.102.3: a locked world names the world before it and the stars so far: '10 Desk stars to open · 6/10'.
  function openNote(w) {
    var p = BP.WORLDS[w.id - 2]; if (!p) return '';
    return BP.STARS_TO_OPEN + ' ' + p.name.replace(/^The /, '') + ' stars to open · ' + Math.min(BP.STARS_TO_OPEN, BP.worldStars(UI.save, p)) + '/' + BP.STARS_TO_OPEN;
  }
  UI.openNote = openNote;
  // v1.103.0: the world list is Home (ui/home.js, UI.renderHome).

  // ---- the tower tree: a tab a branch, rows of pick-pairs. Tap a side of an open row to buy it with that
  // side; tap the other side of a bought row to swap (free). Respec: 70% back, after a second tap.
  var treeBr = 'common', respecArm = false;
  // v1.131.1 a tower's icon (the Library's drawing) on the tree and the loadout: a canvas filled by drawIcs
  function towerIc(k, px) { px = px || 30; return '<canvas class="tic" width="' + px * 2 + '" height="' + px * 2 + '" style="width:' + px + 'px;height:' + px + 'px" data-tic="' + k + '" aria-hidden="true"></canvas>'; }
  function drawIcs(root) {
    root.querySelectorAll('canvas[data-tic]').forEach(function (c) {
      var g = c.getContext('2d'), h = c.width / 2; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, h, h);
      drawTower(g, c.dataset.tic, h / 2, h / 2, h * 0.93, 0); UI.icsDrawn = (UI.icsDrawn || 0) + 1;
    });
  }
  function treeView() {
    mapsEl.className = 'maps tree';
    var B = BP.TREE[treeBr], spent = BP.treeSpent(UI.save.tree);
    var tabs = '<div class="ttabs" role="group" aria-label="Branches">' + BP.BRANCHES.map(function (br) {
      var n = BP.TREE[br].rows.filter(function (r, i) { return UI.save.tree[BP.treeKey(br, i)]; }).length;
      var shut = br !== 'common' && BP.owned(UI.save).indexOf(br) < 0;
      return '<button class="btn ttab" type="button" data-br="' + br + '" aria-pressed="' + (br === treeBr) + '"' + (shut ? ' disabled title="Opens with ' + BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name + '"' : '') + '>' + BP.TREE[br].name + '<small>' + (shut ? BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name.replace('The ', '') : n + '/' + BP.TREE[br].rows.length) + '</small></button>';
    }).join('') + '</div>';
    var head = treeBr === 'common' ? '' : '<div class="trh">' + towerIc(treeBr, 40) + '<b>' + BP.TOWERS[treeBr].name + '</b><small>' + BP.WORLDS[(BP.TOWER_WORLD[treeBr] || 1) - 1].name + '</small></div>' +   // v1.131.1 the tower's icon on top of its tree
      '<p class="trl">Level 2 <b>' + BP.TOWERS[treeBr].ups[0].name + '</b> <span class="icl">' + ic(BP.TOWERS[treeBr].ups[0].cost + ' {coin} \u00b7 ' + W.upLine(treeBr, 1)) + '</span></p>' + rangeBox(treeBr);   // v1.135.0 the first upgrade, the range preview
    var rows = B.rows.map(function (row, i) {
      var key = BP.treeKey(treeBr, i), got = UI.save.tree[key], prev = i === 0 || !!UI.save.tree[BP.treeKey(treeBr, i - 1)];
      var can = BP.canBuyRow(UI.save, treeBr, i), cost = BP.rowCost(treeBr, i), three = row.length === 3;   // v1.144.0 a 3-pick row
      var state = got ? 'bought' : !prev ? 'opens after row ' + i : can ? cost + ' crumbs: tap a side' : cost + ' crumbs';
      return '<div class="trow' + (got ? ' got' : '') + (three ? ' three' : '') + '"><p class="th">Row ' + (i + 1) + (three ? ' <span class="p3">pick 1 of 3</span>' : '') + ' <small>' + state + '</small></p><div class="pair">' +
        row.map(function (box, j) {
          var side = 'abc'[j], on = got === side, dis = got ? false : !can;
          return '<button class="btn side" type="button" data-row="' + i + '" data-side="' + side + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') +
            ' aria-label="' + box.name + ': ' + box.text + (box.fork ? ', helps ' + box.fork.toUpperCase() + ' ' + BP.FORKS[treeBr][box.fork].name : '') + (on ? ', picked' : got ? ', tap to swap' : can ? ', buy for ' + cost + ' crumbs' : '') + '"><b>' + box.name + (box.fork ? ' <i class="fk" title="Helps the ' + BP.FORKS[treeBr][box.fork].name + ' side">' + box.fork.toUpperCase() + '</i>' : '') + '</b><small class="icl" data-long="' + esc(box.name + ': ' + box.text) + '">' + (W.TREE[box.id] ? ic(W.TREE[box.id]) : UI.tidy(box.text)) + '</small></button>';   // v1.135.0 the icon line; the sentence on a long press and in aria-label
        }).join('') + '</div></div>';
    }).join('');
    // v1.133.1 two respecs: this branch only (its rows, 70% of what it cost) and all; each asks for a second tap
    var bsp = BP.branchSpent(UI.save.tree, treeBr), bnm = B.name;
    mapsEl.innerHTML = tabs + head + rows + '<div class="rsp">' +
      '<button class="btn" id="respec-br" type="button"' + (bsp ? '' : ' disabled') + ' aria-label="' + (respecArm === 'br' ? 'Tap again: ' + bnm + ' rows back, ' + Math.floor(bsp * BP.RESPEC) + ' crumbs' : 'Respec ' + bnm + ' only, 70% of its ' + bsp + ' crumbs back') + '">' +
      (respecArm === 'br' ? 'Tap again: ' + ic('+' + Math.floor(bsp * BP.RESPEC) + ' {crumb}') : 'Respec ' + bnm + '<small>' + ic('+' + Math.floor(bsp * BP.RESPEC) + ' {crumb} (70%)') + '</small>') + '</button>' +
      '<button class="btn" id="respec" type="button"' + (spent ? '' : ' disabled') + ' aria-label="' + (respecArm === 'all' ? 'Tap again: every row back, ' + Math.floor(spent * BP.RESPEC) + ' crumbs' : 'Respec all, 70% of ' + spent + ' crumbs back') + '">' +
      (respecArm === 'all' ? 'Tap again: ' + ic('+' + Math.floor(spent * BP.RESPEC) + ' {crumb}') : 'Respec all<small>' + ic('+' + Math.floor(spent * BP.RESPEC) + ' {crumb} (70%)') + '</small>')   // v1.135.0 the icon style + '</button></div>';
    drawIcs(mapsEl); drawRange(mapsEl);
    pnText.textContent = UI.save.crumbs + ' crumbs. Each box helps one tower. Swap sides free between runs; a run keeps the tree it began with.';
    mapsEl.querySelectorAll('.ttab').forEach(function (b) { b.onclick = function () { treeBr = b.dataset.br; respecArm = false; treeView(); }; });
    mapsEl.querySelectorAll('.side').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.row, sd = b.dataset.side, box = BP.TREE[treeBr].rows[i]['abc'.indexOf(sd)];
        if (UI.save.tree[BP.treeKey(treeBr, i)]) { BP.pickSide(UI.save, treeBr, i, sd); tell(box.name + ' picked.'); }
        else if (BP.buyRow(UI.save, treeBr, i, sd)) tell(box.name + ' bought. ' + UI.save.crumbs + ' crumbs left.');
        respecArm = false; write(); treeView();
        var f = mapsEl.querySelector('.side[data-row="' + i + '"][data-side="' + sd + '"]'); if (f) f.focus({ preventScroll: true });
      };
    });
    $('respec').onclick = function () {
      if (respecArm !== 'all') { respecArm = 'all'; treeView(); $('respec').focus({ preventScroll: true }); return; }
      var back = BP.respec(UI.save); respecArm = false; write(); tell('Tree cleared: ' + back + ' crumbs back.'); treeView();
    };
    $('respec-br').onclick = function () {
      if (respecArm !== 'br') { respecArm = 'br'; treeView(); $('respec-br').focus({ preventScroll: true }); return; }
      var back = BP.respecBranch(UI.save, treeBr); respecArm = false; write(); tell(bnm + ' cleared: ' + back + ' crumbs back.'); treeView();
      var f = $('respec'); if (f) f.focus({ preventScroll: true });
    };
  }


  priv.STAR = STAR; priv.STAR0 = STAR0;
})();
