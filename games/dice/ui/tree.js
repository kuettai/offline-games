// Pip Climb screens, part 10: the hero tree and the buy sheet.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, Mt = priv.Mt, bH = priv.bH, esc = priv.esc, ic = priv.ic, lH = priv.lH,
      live = priv.live, lvRead = priv.lvRead, metaRead = priv.metaRead, metaWrite = priv.metaWrite,
      shake = priv.shake, show = priv.show, toast = priv.toast, wordsOf = priv.wordsOf;
  priv.buyNode = buyNode; priv.closeTreeSheet = closeTreeSheet; priv.openTree = openTree;
  priv.openTreeSheet = openTreeSheet; priv.renderTree = renderTree; priv.respec = respec; priv.shownTree = shownTree;
  priv.switchPact = switchPact; priv.treeName = treeName;
  // ---- hero tree (v1.29.0) ----
  // v1.32.0: a class tab has a subtab row: its class tree and its 4 weapon trees (treeSub[class]: 'class' or a weapon id).
  // v1.34.0: the tree is a node map (the approved mock): tap a node for the buy sheet; buy only from the sheet.
  ui.treeTab = 'common'; var treeSub = {}; ui.treeOpenId = null; var treeFrom = null; ui.treeCls = '';   // treeCls: the class last shown (v1.58.0)
  function openTree() { ui.T = null; ui.sel = -1; ui.treeOpenId = null; renderTree(); show('tree'); window.scrollTo(0, 0); }
  // The tree shown now: 'common', a class id or a weapon id.
  function shownTree() { var sub = treeSub[ui.treeTab]; return ui.treeTab !== 'common' && sub && sub !== 'class' ? sub : ui.treeTab; }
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
    if (Mt.TREES.indexOf(ui.treeTab) < 0) ui.treeTab = 'common';
    var tree = shownTree(), wtree = Mt.isWeaponTree(tree);
    $('tr-pips').textContent = st.pips + ' Pips';
    $('tr-note').textContent = !open ? 'Win a run (any level) to open the hero tree. Every run earns Pips, win or lose: you have ' + st.pips + '.'
      : !Mt.tabOpen(st, lv, ui.treeTab) ? 'Play a run as the ' + D.cls(ui.treeTab).name + ' to open this tree.'
      : wtree && !Mt.tabOpen(st, lv, tree) ? 'Use the ' + D.weapon(tree).name + ' in a run to open its tree.'
      : wtree ? D.weapon(tree).name + ' runs only. Tap a box to see it.'
      : tree === 'pact' ? 'Pacts: strong, each with a downside. Do its challenge to open it, then buy it. ' + Mt.PACT_MAX + ' on at a time: tap one you hold to switch it on or off, free.'
      : 'Tap a box to see it. Every new run gets what you own. A respec gives back ' + Math.round(Mt.REFUND * 100) + '% of the Pips.';
    // v1.58.0 (option C, 5 classes): 3 tabs (Common, Classes, Pacts); under Classes a row of the classes (class colour
    // bar), then Class + its weapon trees. The class tabs keep their ids (data-tab), only their row is new.
    var clsIds = D.CLASSES.map(function (k) { return k.id; }), inCls = clsIds.indexOf(ui.treeTab) >= 0;
    if (inCls) ui.treeCls = ui.treeTab;
    var clsTrees = [].concat.apply([], clsIds.map(tabTrees)), anyCls = clsIds.some(function (id) { return Mt.tabOpen(st, lv, id); });
    $('tr-tabs').innerHTML = ['common', 'classes', 'pact'].map(function (id) {
      return id === 'classes' ? tabBtn('data-tab', 'classes', 'Classes', anyCls, treeCount(st, lv, clsTrees), inCls) : tabBtn('data-tab', id, treeName(id), Mt.tabOpen(st, lv, id), treeCount(st, lv, tabTrees(id)), id === ui.treeTab);
    }).join('');
    $('tr-cls').hidden = !inCls;
    $('tr-cls').innerHTML = inCls ? clsIds.map(function (id) {
      return tabBtn('data-tab', id, treeName(id), Mt.tabOpen(st, lv, id), treeCount(st, lv, tabTrees(id)), id === ui.treeTab).replace('<button ', '<button style="--c: var(--cls-' + id + ')" ');
    }).join('') : '';
    $('tr-crumb').hidden = !inCls;
    $('tr-crumb').innerHTML = inCls ? 'Classes \u203a <b style="color: var(--cls-' + ui.treeTab + ')">' + esc(treeName(ui.treeTab)) + '</b>' + (tree !== ui.treeTab ? ' \u203a ' + esc(treeName(tree)) : '') : '';
    var sub = $('tr-sub'), noSub = ui.treeTab === 'common' || ui.treeTab === 'pact';
    sub.hidden = noSub;
    sub.innerHTML = noSub ? '' : ['class'].concat(wTrees(ui.treeTab)).map(function (x) {
      var t = x === 'class' ? ui.treeTab : x, ok = Mt.tabOpen(st, lv, t) && Mt.tabOpen(st, lv, ui.treeTab);
      return tabBtn('data-sub', x, x === 'class' ? 'Class' : D.weapon(x).name, ok, treeCount(st, lv, ok ? [t] : []), (treeSub[ui.treeTab] || 'class') === x);
    }).join('');
    var nodes = Mt.treeNodes(tree), html;
    if (!open || !Mt.tabOpen(st, lv, ui.treeTab) || !Mt.tabOpen(st, lv, tree)) html = '<div class="tlocknote">' + ic('lock') + '<br>' + esc($('tr-note').textContent) + '</div>';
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


  priv.treeSub = treeSub;
})();
