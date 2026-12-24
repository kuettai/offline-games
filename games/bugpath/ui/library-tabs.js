// Bug Path Library, part 2 of 4: the page and tabs, combos and places.
(function () {
  'use strict';
  var priv = window.BugPathLibParts;   // names shared between the Library parts (CODE-STRUCTURE.md)
  if (!window.BugPath || !window.BugPathArt) return;   // as part 1
  var lib = priv.st;
  var ART = priv.ART, BP = priv.BP, BUG_WORLD = priv.BUG_WORLD, SI = priv.SI, WD = priv.WD, bTag = priv.bTag,
      bugKeys = priv.bugKeys, esc = priv.esc, ic = priv.ic, open = priv.open, role = priv.role,
      towerKeys = priv.towerKeys, towerWorld = priv.towerWorld;
  function animBox() { return priv.animBox.apply(this, arguments); }   // in a later part
  function baseOpen() { return priv.baseOpen.apply(this, arguments); }   // in a later part
  function bugObj() { return priv.bugObj.apply(this, arguments); }   // in a later part
  function goBack() { return priv.goBack.apply(this, arguments); }   // in a later part
  function list() { return priv.list.apply(this, arguments); }   // in a later part
  function scene() { return priv.scene.apply(this, arguments); }   // in a later part
  function wire() { return priv.wire.apply(this, arguments); }   // in a later part
  priv.build = build; priv.comboList = comboList; priv.comboOf = comboOf; priv.comboOpen = comboOpen;
  priv.iconCanvas = iconCanvas; priv.lockTile = lockTile; priv.markOf = markOf; priv.placeCard = placeCard;
  priv.placeList = placeList; priv.placeOf = placeOf; priv.placeStages = placeStages; priv.placeWorld = placeWorld;
  priv.tabs = tabs; priv.tile = tile;
  // ---- the page
  function build() {
    lib.el = document.createElement('div');
    lib.el.id = 'lib'; lib.el.className = 'bp-lib'; lib.el.hidden = true;
    lib.el.setAttribute('role', 'dialog'); lib.el.setAttribute('aria-modal', 'true'); lib.el.setAttribute('aria-labelledby', 'lib-h');
    lib.el.innerHTML = '<div class="lib-in"><div class="lib-bar"><button class="btn" id="lib-back" type="button">Back</button><h2 id="lib-h">Library</h2><span></span></div>' +
      '<div class="lib-tabs" role="group" aria-label="Library tabs"></div><div class="lib-body" id="lib-body"></div></div>';
    document.body.appendChild(lib.el);
    lib.body = lib.el.querySelector('.lib-body'); lib.tabsEl = lib.el.querySelector('.lib-tabs');
    lib.el.querySelector('#lib-back').onclick = goBack;
  }
  function tabs() {
    var tk = towerKeys(), bk = bugKeys();
    var nt = tk.filter(function (k) { return open(towerWorld(k)); }).length, nb = bk.filter(function (k) { return open(BUG_WORLD[k]); }).length;
    var ck = comboKeys(), nc = ck.filter(comboOpen).length, np = PLACES.filter(function (p) { return placeOpen(p.id); }).length;
    var nba = BP.BASE_ORDER.filter(baseOpen).length, ni = SI ? Object.keys(SI.I).length : 0;
    // v1.135.0 a fifth tab (Bases); the names are shorter ('Towers 20', not 'Towers 20/20') so 5 fit at 320 px. The aria-label keeps 'of 20'.
    lib.tabsEl.innerHTML = [['towers', 'Towers', nt, tk.length], ['bugs', 'Bugs', nb, bk.length], ['combos', 'Combos', nc, ck.length], ['places', 'Places', np, PLACES.length], ['bases', 'Bases', nba, BP.BASE_ORDER.length]].concat(SI ? [['icons', 'Icons', ni, ni]] : []).map(function (x) {
      return '<button class="btn ltab" type="button" data-tab="' + x[0] + '" aria-pressed="' + (lib.tab === x[0]) + '" aria-label="' + x[1] + (x[0] === 'icons' ? ', ' + x[2] : ', ' + x[2] + ' of ' + x[3] + ' seen') + '">' + x[1] + ' <small>' + x[2] + '</small></button>';
    }).join('');
    lib.tabsEl.querySelectorAll('.ltab').forEach(function (b) { b.onclick = function () { lib.tab = b.dataset.tab; lib.direct = false; list(); }; });
  }
  function iconCanvas(c, kind, k) {
    var gg = c.getContext('2d'); gg.setTransform(2, 0, 0, 2, 0, 0); gg.clearRect(0, 0, 30, 30);
    if (kind === 'tower') { ART.icon(gg, k, 15, 15, 28, 0); return; }
    if (kind === 'base') { if (ART.base) ART.base(gg, k, 15, 15, 28); return; }
    if (kind === 'place') { placeIcon(gg, k); return; }
    if (kind === 'combo') { comboIcon(gg, k); return; }
    var B = BP.BUGS[k], z = B.boss ? 20 : 34, st = scene(2, 15 / z);
    if (B.hide) st.towers = [{ k: 'lamp', c: 15 / z - 0.5, r: 15 / z - 0.5, lvl: 0 }];
    ART.scene(gg, z, 0, st, function (A) { A.bug(bugObj(k, 15 / z, 15 / z)); });
  }
  function tile(kind, k) {
    var nm = kind === 'tower' ? BP.TOWERS[k].name : BP.BUGS[k].name;
    var sub = kind === 'tower' ? BP.TOWERS[k].cost + ' · ' + role(k) : BP.BUGS[k].hp + ' · ' + bTag(BP.BUGS[k]);
    return '<button class="btn ti" type="button" data-kind="' + kind + '" data-k="' + k + '" aria-label="' + esc(nm + ', ' + sub) + '"><canvas width="60" height="60" data-icon="' + kind + ':' + k + '"></canvas><span><b>' + esc(nm) + '</b><small>' + (kind === 'tower' ? ic(BP.TOWERS[k].cost + ' {coin} \u00b7 ' + role(k)) : esc(sub)) + '</small></span></button>';
  }
  function lockTile(W) {
    var note = window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name;   // '10 Desk stars to open · 6/10'
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(W.name) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(W.name) + '</b><small>' + esc(note) + '</small></span></div>';
  }
  // ---- combos (v1.104.0, design worlds-5-6 section 1): a card a combo; one that needs a world not open
  // (or not built yet) is a '?' tile
  function comboKeys() { return (BP.COMBOS || []).map(function (c) { return c.id; }); }
  function comboOf(id) { return (BP.COMBOS || []).filter(function (c) { return c.id === id; })[0]; }
  function comboOpen(id) { var c = comboOf(id); return c.world <= BP.WORLDS.length && open(c.world); }
  var COMBO_W = ['', 'The Desk', 'The Garden', 'The Kitchen', 'The Attic', 'The Garage', 'The Roof'];
  function markOf(c) { return c.mk ? c.mk : c.pep ? '+' + c.pep : c.x === 0.5 ? 'x\u00bd' : 'x' + c.x; }
  // v1.140.2 a combo's tile: the board's own art (its square, the bug with its status, the tower) on a road floor, no text chip
  var COMBO_ICON = {
    oilFire: { pl: 'oil', b: 'ant', o: { oilT: 2 }, tw: 'torch' }, wetSpark: { b: 'ant', o: { wetT: 2 }, tw: 'lamp' },
    wetFire: { b: 'ant', o: { wetT: 2 }, tw: 'torch' }, inkStamp: { b: 'beetle', o: { inkT: 2 }, tw: 'stamp' },
    gluePep: { cloud: 1, b: 'ant', o: { slowT: 1.5 }, tw: 'pepper' }, inkLamp: { pl: 'ink', b: 'ant', o: { inkT: 2 }, tw: 'lamp' },
    downTrap: { b: 'moth', o: { netT: 1 }, tw: 'flytrap' }, sugarTack: { b: 'ant', tw: 'tack', tw2: 'sugar' },
    burnGlow: { b: 'shade', o: { burnT: 2, burnF: 1.5, burnC: 1 }, tw: 'candle' }, oilFan: { pl: 'oil', b: 'ant', o: { oilT: 2 }, tw: 'fan' },
    wetDrop: { b: 'moth', o: { wetT: 2, landT: 1 }, tw: 'sling' }, rainAura: { pl: 'rain', b: 'queen', o: { wetT: 2 }, aura: 'march', tw: 'barrel' }
  };
  function comboIcon(gg, id) {
    var q = COMBO_ICON[id] || { b: 'ant' }, B = BP.BUGS[q.b], z = B.boss ? 20 : 34, st = scene(2, 17 / z);
    gg.fillStyle = '#e2d6bd'; gg.fillRect(1, 1, 28, 28); gg.strokeStyle = ART.colors().line; gg.lineWidth = 1; gg.strokeRect(1.5, 1.5, 27, 27);
    if (q.pl === 'rain') ART.place(gg, 'rain', 2, 2, 13, { w: 2, h: 2 }); else if (q.pl) ART.place(gg, q.pl, 7, 7, 20, { rm: 1, c: 1 });
    if (q.cloud) ART.cloud(gg, 17, 17, 14, 1, 0, 1);
    if (q.aura) ART.aura(gg, q.aura, 17, 17, BP.AURAS[q.aura].r * BP.COMBO.rainAura * z, 0, 3);
    ART.scene(gg, z, 0, st, function (A) { A.bug(bugObj(q.b, 17 / z, 17 / z, Object.assign({}, q.o || {}))); });
    if (q.tw2) ART.icon(gg, q.tw2, 24, 23, 10, 0);
    ART.icon(gg, q.tw, 8, 8, 13, 0);
  }
  function comboTile(c) {
    return '<button class="btn ti cti" type="button" data-kind="combo" data-k="' + c.id + '" data-mark="' + esc(markOf(c)) + '" aria-label="' + esc(c.name + ', ' + markOf(c) + '. ' + c.text) + '"><canvas width="60" height="60" data-icon="combo:' + c.id + '"></canvas><span><b>' + esc(c.name) + '</b><small>' + (WD && WD.COMBOS[c.id] ? ic(WD.COMBOS[c.id]) : esc(c.text.split('. ')[0].replace(/\.$/, ''))) + '</small></span></button>';   // v1.135.0 the short line
  }
  function comboLock(c) {
    var W = BP.WORLDS[c.world - 1], note = W ? (window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name) : 'Coming soon';
    var nm = W ? W.name : COMBO_W[c.world];
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(c.name) + ', ' + esc(nm) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(c.name) + '</b><small>' + esc(nm + ' · ' + note) + '</small></span></div>';
  }
  function comboList() {
    lib.body.innerHTML = '<p class="forkh">A status on a bug changes some hits. One rule each. A combo opens with its world.</p><div class="tl">' +
      (BP.COMBOS || []).filter(function (c) { return comboOpen(c.id); }).map(comboTile).concat((BP.COMBOS || []).filter(function (c) { return !comboOpen(c.id); }).map(comboLock)).join('') + '</div>';
    wire();
  }
  // ---- v1.129.0 Places (env-effects, routes v2): a card a special square or road part, numbers read from the engine.
  // `on(m)` = a stage has it; the place's world = the first such stage's. A world not open: a '?' tile.
  var PLACES = window.BugPathData.PLACES;   // v1.148.0 data/places.js: one source for the Library, the first-time card, the tip bubble and the ring
  // v1.140.1 a place's tile: the board's own square (ART.place) on its floor: road for a road place, paper for a build square
  function placeIcon(gg, id) {
    var pl = placeOf(id), o = { rm: 1, c: 1 };
    gg.fillStyle = pl.road ? '#e2d6bd' : '#f3f1ea'; gg.fillRect(1, 1, 28, 28); gg.strokeStyle = ART.colors().line; gg.lineWidth = 1; gg.strokeRect(1.5, 1.5, 27, 27);
    if (id === 'swap') { ART.place(gg, 'gate', -1, 5, 20, { txt: 'A' }); ART.place(gg, 'gate', 11, 5, 20, { txt: 'B', shut: 1 }); return; }
    if (id === 'tunnel') { ART.place(gg, 'hole', 3, 4, 26, { col: '#2f8f4e', n: 1, into: 1 }); return; }
    if (id === 'bridge') { ART.place(gg, 'bridge', 3, 3, 24, { vert: 1 }); return; }
    if (id === 'wind') { ART.place(gg, 'wind', 2, 2, 26, o); return; }
    ART.place(gg, id, 2, 2, 26, o);
    if (id === 'grass') ART.place(gg, 'grass', 2, 2, 26, { rm: 1, c: 1, front: 1 });
  }
  function placeStages(p) { return BP.MAP_IDS.filter(function (m) { var v = p.on(BP.MAPS[m]); return Array.isArray(v) ? v.length > 0 : !!v; }); }
  function placeWorld(p) { var st = placeStages(p); return st.length ? BP.worldOf(st[0]).id : 1; }
  function placeOf(id) { return PLACES.filter(function (p) { return p.id === id; })[0]; }
  function placeOpen(id) { return open(placeWorld(placeOf(id))); }
  function placeTile(p) {
    var W = BP.WORLDS[placeWorld(p) - 1];
    return '<button class="btn ti cti" type="button" data-kind="place" data-k="' + p.id + '" aria-label="' + esc(p.name + ', ' + W.name) + '"><canvas width="60" height="60" data-icon="place:' + p.id + '"></canvas><span><b>' + esc(p.name) + '</b><small>' + (WD && WD.PLACES[p.id] ? ic(WD.PLACES[p.id]) : esc(W.name)) + '</small></span></button>';   // v1.135.0 the short line (the world in aria-label)
  }
  function placeLock(p) {
    var W = BP.WORLDS[placeWorld(p) - 1], note = window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name;
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(p.name) + ', ' + esc(W.name) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(p.name) + '</b><small>' + esc(W.name + ' \u00b7 ' + note) + '</small></span></div>';
  }
  function placeList() {
    lib.body.innerHTML = '<p class="forkh">Some squares and roads have their own rule. The build ring says it too.</p><div class="tl">' +
      PLACES.filter(function (p) { return placeOpen(p.id); }).map(placeTile).concat(PLACES.filter(function (p) { return !placeOpen(p.id); }).map(placeLock)).join('') + '</div>';
    wire();
  }
  // a place's card: the rule (numbers from the engine), its open stages (number in the world + name), its towers
  function placeCard(k) {
    var pl = placeOf(k), pst = placeStages(pl).filter(function (m) { return open(BP.worldOf(m).id); });
    var tws = pl.tw.filter(function (t) { return open(towerWorld(t)); });
    return '<h3 class="lh">' + esc(pl.name) + ' <small>\u00b7 ' + esc(BP.WORLDS[placeWorld(pl) - 1].name) + ' \u00b7 ' + (pl.road ? 'road' : 'build square') + '</small></h3>' + animBox() +
      '<p class="ptl">' + esc(pl.tip()) + '</p><div class="gb"><div class="g wide"><b>The rule</b>' + esc(pl.text()) + '</div></div>' +
      '<p class="forkh">Stages</p><div class="vsrow">' + pst.map(function (m) { return '<span class="vsc"><b>' + (BP.worldOf(m).stages.indexOf(m) + 1) + '</b> ' + esc(BP.MAPS[m].name) + '</span>'; }).join('') + '</div>' +
      (tws.length ? '<p class="forkh">Towers</p><div class="tl">' + tws.map(function (t) {
        return '<button class="btn ti" type="button" data-kind="tower" data-k="' + t + '" aria-label="' + esc(BP.TOWERS[t].name) + '"><canvas width="60" height="60" data-icon="tower:' + t + '"></canvas><span><b>' + esc(BP.TOWERS[t].name) + '</b><small>' + esc(role(t)) + '</small></span></button>';
      }).join('') + '</div>' : '');
  }

  priv.PLACES = PLACES;
})();
