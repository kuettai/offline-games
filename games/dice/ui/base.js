// Pip Climb screens: cover, floor map, fight (drag or tap-tap dice onto gear), pick,
// run over (share, paste a result), the guided practice fight, pause and save.
// Rules live in dice.js (window.Dice); run codes and the results table in js/run.js.
//
// Part 1 of the screens (games/dice/ui/, in load order; see CODE-STRUCTURE.md): storage, Record stats,
// the clock, small helpers and fight motion. It makes window.DiceUI (shared names) and its state ui.
(function () {
  'use strict';
  var priv = window.DiceUI = {};   // names shared between the screen parts (CODE-STRUCTURE.md)
  var ui = priv.st = {};   // screen state more than one part changes (ui.S: the run, ui.sel: the lifted die ...)
  function seenSync() { return priv.seenSync.apply(this, arguments); }   // in a later part
  priv.achToast = achToast; priv.applyMeta = applyMeta; priv.armsMissing = armsMissing; priv.bH = bH;
  priv.blockMe = blockMe; priv.brief = brief; priv.clsOpen = clsOpen; priv.clsPick = clsPick; priv.clsWhy = clsWhy;
  priv.codeLabel = codeLabel; priv.cur = cur; priv.dodgeMe = dodgeMe; priv.esc = esc; priv.face = face;
  priv.floatText = floatText; priv.flyIn = flyIn; priv.foeLean = foeLean; priv.foeName = foeName; priv.fxOn = fxOn;
  priv.healMe = healMe; priv.hitFoe = hitFoe; priv.hitMe = hitMe; priv.ic = ic; priv.iconsOn = iconsOn; priv.lH = lH;
  priv.lb = lb; priv.live = live; priv.load = load; priv.lvOpen = lvOpen; priv.lvPick = lvPick; priv.lvRead = lvRead;
  priv.lvWrite = lvWrite; priv.metaRead = metaRead; priv.metaWrite = metaWrite; priv.minusSeen = minusSeen;
  priv.move = move; priv.pips = pips; priv.play = play; priv.qToast = qToast; priv.recHook = recHook;
  priv.recSave = recSave; priv.recSync = recSync; priv.sH = sH; priv.save = save; priv.say = say;
  priv.setIcons = setIcons; priv.setMinusSeen = setMinusSeen; priv.setShort = setShort;
  priv.setTipGSeen = setTipGSeen; priv.setTipMSeen = setTipMSeen; priv.setTipSeen = setTipSeen;
  priv.setTutDone = setTutDone; priv.shake = shake; priv.shortOn = shortOn; priv.startClock = startClock;
  priv.still = still; priv.theName = theName; priv.tick = tick; priv.tipGSeen = tipGSeen; priv.tipMSeen = tipMSeen;
  priv.tipSeen = tipSeen; priv.toast = toast; priv.toffLong = toffLong; priv.toffTag = toffTag; priv.triCls = triCls;
  priv.triFace = triFace; priv.tutDone = tutDone; priv.tyMark = tyMark; priv.tyStrip = tyStrip; priv.wH = wH;
  priv.wardBy = wardBy; priv.wordsOf = wordsOf; priv.wpOpen = wpOpen; priv.wpPick = wpPick; priv.wpWhy = wpWhy;
  var D = window.Dice, R = window.Run, Mt = window.DiceMeta;
  var KEY = 'og.dice.v2', OLD_KEY = 'og.dice.v1', TUT_KEY = 'og.dice.tut.v1', LEVEL_KEY = 'og.dice.level.v1', TIP_A_KEY = 'og.dice.tipA.v1', TIP_M_KEY = 'og.dice.tipM.v1', TIP_G_KEY = 'og.dice.tipG.v1';
  var $ = function (id) { return document.getElementById(id); };
  var dd = $('dd');

  ui.S = null;        // the run (saved)
  ui.T = null;        // the practice fight (never saved)
  ui.tutStep = 0; ui.tutRolled = false; ui.tutThen = null;  // tutThen: code to start after, or null
  ui.sel = -1;        // lifted die
  ui.rr = null;       // re-roll mode: the picked dice, or null
  ui.mapSel = -1;     // picked room on the map
  ui.pickSel = -1; ui.dropSel = -1;
  ui.gearOpen = false; ui.gearDrag = null;   // the Gear order screen (v1.24.0), a drag in it
  ui.lastTick = 0; var clock = 0;

  // ---- storage ----
  function save() {
    if (!ui.S) return;
    try { localStorage.setItem(KEY, JSON.stringify(ui.S)); } catch (e) { /* storage full or blocked */ }
    recSync();
    seenSync(ui.S);   // v1.80.0 the Library's '?' rows
  }
  // ---- Record stats (v1.27.0, games/dice/dice-stats.js): off by default; only reads the run ----
  var DS = window.DiceStats, REC = DS ? DS.load(localStorage) : null;
  // v1.154.0 Record stats is on for a new player (no Pip Climb save of any kind yet; review rank 14). A phone that has
  // played keeps its switch as it was. It stays on this phone; Stats says so.
  try {
    if (REC && localStorage.getItem('og.dice.rec.v1') == null && ['og.dice.meta.v1', 'og.dice.level.v1', 'og.dice.tut.v1', 'og.dice.v2'].every(function (k) { return localStorage.getItem(k) == null; })) { DS.setOn(REC, true); DS.save(localStorage, REC); }
  } catch (e) { /* storage blocked */ }
  function recSave() { if (REC) DS.save(localStorage, REC); }
  function recSync() { if (REC && REC.on && DS.sync(REC, ui.S, window.Changelog ? Changelog.current : '')) recSave(); }
  function recHook(fn) { if (REC && REC.on && fn()) recSave(); }
  // v1.19.0 changed the rules (and what codes make): a run saved before it cannot carry on.
  // It is dropped once with a note; its code can be played again from the start.
  ui.oldNote = '';
  function load() {
    try { ui.S = D.restore(JSON.parse(localStorage.getItem(KEY))); } catch (e) { ui.S = null; }
    // v1.40.0: a run saved on the old map starts its floor again (D.restore); say so once.
    if (ui.S && ui.S.mapReset) { delete ui.S.mapReset; ui.oldNote = 'Pip Climb has new floor maps. Your run ' + ui.S.code + ' starts floor ' + ui.S.floor + ' again from the first room, with all you had.'; }
    try {
      var old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (old && old.code && old.phase && old.phase !== 'over') ui.oldNote = 'Pip Climb has new rules. Your run ' + old.code + ' could not carry on. Type its code to play it again from the start.';
      localStorage.removeItem(OLD_KEY);
    } catch (e) { /* none */ }
  }
  // Danger levels on this phone: { won: best level won (-1 none), pick: the level picked }.
  // v1.89.0 levels 0-3: an old best of 4 or 5 (won, wonA ...) is 3; a picked 4 or 5 is 3 (D.lvFix).
  function lvRead() {
    try { var o = JSON.parse(localStorage.getItem(LEVEL_KEY)); if (o && typeof o.won === 'number') return lvFix(o); } catch (e) { /* none */ }
    return { won: -1, pick: 0 };
  }
  function lvFix(o) {
    ['won', 'wonA', 'wonM', 'wonG', 'wonD', 'wonK'].forEach(function (k) { if (typeof o[k] === 'number' && o[k] > D.TOP) o[k] = D.TOP; });
    if (o.pick != null) o.pick = D.lvFix(o.pick);
    return o;
  }
  function lvWrite(o) { try { localStorage.setItem(LEVEL_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  // v1.29.0 meta: Pips, hero tree nodes, classes played, the threat pick (dice-meta.js). Kept across updates.
  function metaRead() {
    var st;
    try { st = Mt.clean(JSON.parse(localStorage.getItem(Mt.KEY))); } catch (e) { st = Mt.blank(); }
    // v1.88.0 won before: read the old saves into st.won once (class best levels, Stats wins, Record runs, first wins).
    if (!st.wonV) {
      var sums = {};
      try { sums = (window.Stats && Stats.summary('dice').sums) || {}; } catch (e) { /* none */ }
      Mt.winFill(st, { lv: lvRead(), sums: sums, runs: REC ? REC.runs : [] });
      metaWrite(st);
    }
    return st;
  }
  // v1.34.0 (#2): Short text (the pause screen): cards, rewards and the replace step show one line. Full text: tap / long-press.
  var SHORT_KEY = 'og.dice.short.v1';
  function shortOn() { try { return localStorage.getItem(SHORT_KEY) === '1'; } catch (e) { return false; } }
  function setShort(on) { try { localStorage.setItem(SHORT_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ } }
  // The first clause, without 'damage': 'Deal {v}, block 5-{v}. A 1: throw it...' -> 'Deal {v}, block 5-{v}'.
  // v1.35.0 (#6): asides in brackets go too ('Block 3 (Thorns 1)' -> 'Block 3').
  // v1.75.0: texts whose first sentence alone would tell half the story (Shift Step does one of two things).
  var SHORT_OF = { 'Grove resting: end the rest now. Grove open: add 4 to it': 'Rest: end it. Open: +4', 'Grove resting: end the rest now. Grove open: add 6 to it': 'Rest: end it. Open: +6' };
  function shortOf(t) { if (SHORT_OF[t]) return SHORT_OF[t]; t = String(t || '').replace(/ \([^)]*\)/g, ''); var i = t.search(/\. |; /); if (i > 0) t = t.slice(0, i); return t.replace(/ damage\b/g, '').replace(/\.$/, ''); }
  function brief(t) { return shortOn() ? shortOf(t) : t; }
  // v1.137.0 Icon text (offline-apps-design/pip-wording/README.md; on unless switched off on Pause): a text with a short
  // icon line (dice-words.js) shows it; the long text stays in the title, the aria-label, the Library and How to play.
  // Lookup: the text, with X read as the die ({v}); a text of several sentences that each have one (split cards).
  var ICON_KEY = 'og.dice.icons.v1';
  function iconsOn() { try { return localStorage.getItem(ICON_KEY) !== 'off'; } catch (e) { return true; } }
  function setIcons(on) { try { localStorage.setItem(ICON_KEY, on ? 'on' : 'off'); } catch (e) { /* ignore */ } }
  // The lookup is DiceIcons.find (v1.137.1): the text, a text the game built with other numbers (Long Trap, the Long
  // Sword's tree, Quest 2/9), a card + its quest / weapon mod / notch lines, the reward wrappers.
  function wordsOf(t) { return window.DiceIcons && DiceIcons.find(window.DiceWords, t); }
  // The icon line as HTML (v: the die's number, or the ? die), or null (Icon text off, or no short line).
  function wH(t, v) {
    if (!iconsOn() || !window.DiceIcons) return null;
    var w = wordsOf(t); if (!w) return null;
    var s = cur(), cls = s && s.cls ? D.cls(s.cls).name : '';
    return '<span class="words" title="' + esc(t) + '">' + DiceIcons.text(w, { v: v, cls: cls }) + '</span>';
  }
  function bH(t) { return wH(t) || esc(brief(t)); }
  // v1.137.1 a short line the game builds itself (a Magician zone), long text t in the title, or null (Icon text off)
  function sH(w, t) { return iconsOn() && window.DiceIcons && w ? '<span class="words" title="' + esc(t) + '">' + DiceIcons.text(w) + '</span>' : null; }
  // v1.137.2 a line the game builds (the foe's next move, a foe die's sheet, a pact's Up / But): the icon line w when it
  // keeps every number of long text t (DiceIcons.fits), else null. A screen reader reads t (sr-only); a tap says it.
  function lH(w, t, o) {
    if (!iconsOn() || !window.DiceIcons || !w || (!(o && o.any) && !DiceIcons.fits(t, w))) return null;
    return '<span class="sr-only">' + esc(t) + '</span><span class="words" aria-hidden="true" title="' + esc(t) + '">' + DiceIcons.text(w) + '</span>';
  }
  // v1.137.1 a quest done toast: each quest's done line as icons, your weapon's name in it ({w}); null: Icon text off.
  function qToast(list) {
    if (!iconsOn() || !window.DiceIcons || !window.DiceWords) return null;
    return list.map(function (x) {
      var q = D.QUESTS.filter(function (y) { return y.id === x.id; })[0], w = q && q.done && DiceWords[q.done], cut = q && q.done ? q.done.split('{w}') : [];
      if (!w) return esc(x.msg);
      var name = cut.length === 2 ? x.msg.slice(cut[0].length, x.msg.length - cut[1].length) : '';
      return '<span class="words" title="' + esc(x.msg) + '">' + DiceIcons.text(w).replace(/\{w\}/g, esc(name)) + '</span>';
    }).join(' ');
  }
  function metaWrite(o) { try { localStorage.setItem(Mt.KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  // A new run gets the tree (once it is open, always on) and, on level 3, the threats (once open).
  function applyMeta(s) {
    var st = metaRead(), lv = lvRead();
    var own = Mt.treeOpen(lv) ? Mt.runOwn(st) : [];   // v1.88.2 pacts switched off stay out; v1.168.0 trees switched off too
    Mt.apply(s, own, Mt.threatsOpen(lv) ? st.threats : null);
    var off = Mt.treeOpen(lv) ? Mt.offKinds(st, s.cls, s.weapon) : [];
    if (off.length) s.toff = off; else delete s.toff;   // the run's tag (toffTxt)
    s.perkOwn = own.slice();   // v1.74.0 Your perks: the boxes this run started with (v1.88.2: its pacts stay, whatever you switch)
    if (Mt.carry(st, s)) metaWrite(st);   // v1.85.0 the Pip shop's items go on the belt (not the tutorial or Zen)
  }
  // 'R3S-48213 \u00b7 L3+4': the code and the threat points, so the run can be played the same way again.
  // v1.168.0 the trees a run plays without: 'Off: Class', 'Off: Common+Class', 'Off: all trees'; '' for none.
  var TOFF_NAME = { common: 'Common', 'class': 'Class', sub: 'Subclass' };
  function toffTxt(s) { var k = (s && s.toff) || []; return !k.length ? '' : k.length === 3 ? 'Off: all trees' : 'Off: ' + k.map(function (x) { return TOFF_NAME[x]; }).join('+'); }
  function toffLong(s) { var k = (s && s.toff) || [], n = { common: 'Common', 'class': D.cls(s.cls).name, sub: D.weapon(s.weapon).name }; return k.map(function (x) { return n[x]; }).join(', ') + (k.length > 1 ? ' trees' : ' tree') + ' off this run'; }
  function toffTag(el, s) { var t = toffTxt(s); el.hidden = !t; el.textContent = t; if (t) { el.title = toffLong(s); el.setAttribute('aria-label', toffLong(s)); } }
  function codeLabel(s) { var t = Mt.threatLabel(s); return s.code + (t ? ' \u00b7 ' + t : ''); }
  // Level n opens when level n-1 is won; Zen is always open.
  function lvOpen(n) { return n === D.ZEN || n <= lvRead().won + 1; }
  function lvPick() { var p = lvRead().pick; return lvOpen(p) ? p : 0; }
  // Classes (v1.23.0): Warrior always; Archer opens with a run won (D.CLASSES[].open). Kept as `cls`.
  // v1.28.0: a class with openCls opens with a run won as that class (the Guardian: a Mage win).
  function clsOpen(k) { return k.open < 0 || (k.openCls ? wonFor(k.openCls) : lvRead().won) >= k.open; }
  function clsPick() { var k = D.cls(lvRead().cls || 'warrior'); return clsOpen(k) ? k.id : 'warrior'; }
  // Starting weapons (v1.21.0): Sword always; the others open with a win (D.WEAPONS[].open).
  // The Warrior's pick is kept as `wpn`, the Archer's bow as `bow`.
  // Bows (v1.23.0) count Archer wins only: `wonA` is the best level won as the Archer.
  // v1.26.0 staffs count Mage wins only: `wonM`; the Mage's pick is kept as `staff`.
  // v1.28.0 shields count Guardian wins only: `wonG`; the Guardian's pick is kept as `shield`.
  var WON_KEY = { archer: 'wonA', mage: 'wonM', guardian: 'wonG', druid: 'wonD', magician: 'wonK' }, PICK_KEY = { warrior: 'wpn', archer: 'bow', mage: 'staff', guardian: 'shield', druid: 'beast', magician: 'hands' };   // v1.58.0 the Druid: wonD, beast
  function wonFor(cls) { var lv = lvRead(), k = WON_KEY[cls]; return k ? (lv[k] == null ? -1 : lv[k]) : lv.won; }
  function wpOpen(w) { return clsOpen(D.cls(w.cls)) && (w.open < 0 || wonFor(w.cls) >= w.open) && (!w.secret || Mt.armsCheck(metaRead())); }   // v1.94.0 the Armsmaster: 16 weapon wins
  // v1.94.0 the secret Armsmaster: the weapons still to win with, by name.
  function armsMissing() { return Mt.armsMissing(metaRead()).map(function (id) { return D.weapon(id).name; }); }
  var ARMS_HINT = 'Win with all 16 weapons of the Warrior, Archer, Guardian and Mage';
  function wpWhy(w) { var as = w.cls !== 'warrior' ? ' as the ' + D.cls(w.cls).name : ''; return (w.open === 0 ? 'win a run' : 'win level ' + w.open) + as; }
  function clsWhy(k) { return (k.open === 0 ? 'win a run' : 'win level ' + k.open + ' or higher') + (k.openCls ? ' as the ' + D.cls(k.openCls).name : ''); }
  function wpPick() {
    var k = clsPick(), lv = lvRead(), w = D.weapon(lv[PICK_KEY[k]] || D.cls(k).weapons[0].id);
    if (!w || w.cls !== k || !wpOpen(w)) w = D.cls(k).weapons[0];
    return w.id;
  }
  function tipSeen() { try { return localStorage.getItem(TIP_A_KEY) === '1'; } catch (e) { return true; } }
  function setTipSeen() { try { localStorage.setItem(TIP_A_KEY, '1'); } catch (e) { /* ignore */ } }
  function tipMSeen() { try { return localStorage.getItem(TIP_M_KEY) === '1'; } catch (e) { return true; } }
  function setTipMSeen() { try { localStorage.setItem(TIP_M_KEY, '1'); } catch (e) { /* ignore */ } }
  function tipGSeen() { try { return localStorage.getItem(TIP_G_KEY) === '1'; } catch (e) { return true; } }
  function setTipGSeen() { try { localStorage.setItem(TIP_G_KEY, '1'); } catch (e) { /* ignore */ } }
  var MINUS_KEY = 'og.dice.tipminus.v1';   // v1.153.0 the Sword− line, once a phone
  function minusSeen() { try { return localStorage.getItem(MINUS_KEY) === '1'; } catch (e) { return true; } }
  function setMinusSeen() { try { localStorage.setItem(MINUS_KEY, '1'); } catch (e) { /* ignore */ } }
  function tutDone() { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return true; } }
  function setTutDone() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* ignore */ } }
  function live() { return ui.S && ui.S.phase !== 'over'; }
  function cur() { return ui.T || ui.S; }

  // ---- clock: play time, not paused, page visible ----
  function tick() {
    var now = Date.now();
    if (ui.S && live() && !ui.T && !ui.S.paused && !document.hidden && dd.dataset.screen !== 'cover' && dd.dataset.screen !== 'stats' && dd.dataset.screen !== 'lib') ui.S.elapsed += Math.min(now - ui.lastTick, 5000);
    ui.lastTick = now;
  }
  function startClock() { ui.lastTick = Date.now(); if (!clock) clock = setInterval(function () { tick(); }, 1000); }

  // ---- small helpers ----
  var PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function pips(v) {
    var on = PIPS[v] || [], h = '';
    for (var i = 0; i < 9; i++) h += '<i' + (on.indexOf(i) >= 0 ? ' class="p"' : '') + '></i>';
    return h;
  }
  // v1.30.0: the Mage's d4, a triangle (a pyramid seen from the front) with 1-4 pips. Same square box to tap and drag.
  var TRI = { 1: [[50, 66]], 2: [[37, 72], [63, 72]], 3: [[50, 46], [35, 74], [65, 74]], 4: [[50, 40], [31, 76], [50, 76], [69, 76]] };
  function triFace(v) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="tri-sh" points="50,10 95,90 5,90" transform="translate(0 4)"/><polygon class="tri-f" points="50,10 95,90 5,90"/>' +
      (TRI[v] || []).map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7.5"/>'; }).join('') + '</svg>';
  }
  // A die's face for run s (the Mage: a triangle) and its extra class.
  // v1.33.0: by the die's own sides (x: the die; a d4 reward is a triangle in any class); a d4 past 4 (Whetstone) is square.
  function isTri(v, s, x) { return !!s && (x ? D.dieSides(s, x) : D.sides(s)) === 4 && v <= 4; }
  function face(v, s, x) { return isTri(v, s, x) ? triFace(v) : pips(v); }
  function triCls(s, x, v) { return isTri(v == null ? (x ? x.v : 1) : v, s, x) ? ' tri' : ''; }
  // k: a class id tints the icon in that class's colour (v1.23.0; dice.css --cls-*).
  // v1.58.0: what stopped a status: an artifact, or the Druid's beast (Run Down, Far Sight, Fire Skin).
  function wardBy(s, by) { return by === 'showman' ? 'Showman' : by === 'beast' ? 'The ' + D.weapon(s.weapon).name : D.ARTS[by].name; }
  // v1.107.1 a fight chip that opens its Library row (data-lib: the row key; dice-lib.js); tests/logic-library.test.js checks each key.
  function lb(key) { return ' data-lib="' + key + '" role="button" tabindex="0"'; }
  function ic(name, k) { return '<svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (k ? ' data-tint="' + k + '"' : '') + '><use href="#i-' + name + '"/></svg>'; }
  // Card types (v1.24.0): a coloured strip down the card's left side, one tag shape per type
  // (attack a spike, defense a shield, utility a ring), split in two for a card that is both.
  // v1.25.0: the strip is a thin 4px colour bar (no shapes); the shapes are a 12px mark after the name (tyMark).
  function tyStrip(types) {
    return '<span class="ty' + (types.length > 1 ? ' two' : '') + '" aria-hidden="true">' + types.map(function (t) { return '<i class="ty-' + t + '"></i>'; }).join('') + '</span>';
  }
  function tyMark(types) {
    return '<span class="tym" aria-hidden="true">' + types.map(function (t) { return '<i class="ty-' + t + '"><svg viewBox="0 0 12 12"><use href="#i-ty-' + t + '"/></svg></i>'; }).join('') + '</span>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m, h) {
    var t = $('toast');
    if (h) t.innerHTML = h; else t.textContent = m;   // v1.137.1 h: the icon line (a quest done)
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { t.textContent = ''; }, 2600);
  }
  // v1.38.0: a pact challenge done.
  function achToast(ids) {
    var sig = ids.filter(function (id) { return Mt.node(id).sig; }), pk = ids.filter(function (id) { return !Mt.node(id).sig; });
    toast((pk.length ? pk.map(function (id) { return Mt.node(id).name; }).join(', ') + ': challenge done. ' + (pk.length > 1 ? 'Pacts' : 'Pact') + ' open in the hero tree.' : '') +
      (sig.length ? (pk.length ? ' ' : '') + sig.map(function (id) { var n = Mt.node(id); return n.name + ': box open in the ' + D.cls(n.tree).name + ' tree.'; }).join(' ') : ''));   // v1.87.0 signature boxes
  }
  function say(text, cls) {
    var m = $('msg');
    m.className = 'msg ' + (cls || 'pencil');
    m.textContent = text;
  }
  function shake(el) {
    if (!el || still()) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }
  function foeName(id) { return D.FOES[id].name; }
  function theName(id) { var n = foeName(id); return /^The /.test(n) ? n : 'The ' + n; }   // v1.93.0 (The Pale Hour)

  // ---- fight motion: short (< 400 ms), off with the Effects switch, no movement with reduced motion ----
  // v1.68.0: and none with Speed Off; delays follow the Speed (dice-fx.js: PF.k() 1 Normal, .5 Fast, 0 Off).
  function fxOn() { return !!(window.FX && FX.on()); }
  function still() { return window.PF ? !PF.k() : !!(window.FX && FX.reduced && FX.reduced()); }
  function play(el, frames, ms, delay) {
    if (!el || !el.animate || !fxOn()) return null;
    try { return el.animate(frames, { duration: ms, delay: (delay || 0) * (window.PF ? PF.k() : 1), easing: 'cubic-bezier(.2, .8, .2, 1)' }); } catch (e) { return null; }
  }
  function move(el, frames, ms, delay) { return still() ? null : play(el, frames, ms, delay); }
  // A number stamped on an element (v1.68.0 ink stamp, dice-fx.js).
  function floatText(anchor, text, cls, delay) { if (window.PF) PF.num(anchor, text, cls, delay); }
  function hitFoe(n, delay, small) {
    var big = n >= PF.BIG, a = big ? 10 : 6;
    floatText($('foe-art'), '\u2212' + n, 'hurt' + (big ? ' big' : small ? ' small' : ''), delay);
    if (n >= PF.BANNER) PF.banner('Big hit!', delay);
    PF.step('foe', -n, delay);
    // v1.166.0 hit-stop (design pip-ux): the foe holds its knocked pose 40 / 70 / 120 ms by hit size, the backdrop bits hold too.
    var hs = window.PCBack && !small ? PCBack.stopMs(n) : 0, dur = (big ? 340 : 280) + hs, h0 = hs / dur, k = 1 - h0;
    var pose = 'translateX(' + -a + 'px) rotate(-3deg)';
    if (move($('foe-art'), [{ transform: 'none' }, { transform: pose, offset: 0.2 * k * 0.4 }, { transform: pose, offset: 0.2 * k * 0.4 + h0 }, { transform: 'translateX(' + (a - 1) + 'px) rotate(2deg)', offset: h0 + 0.5 * k },
      { transform: 'translateX(-2px)', offset: h0 + 0.8 * k }, { transform: 'none' }], dur, delay) && hs) {
      var box = document.querySelector('#fight .foe');
      if (delay && PF.k()) setTimeout(function () { PCBack.hold(box, hs); }, delay * PF.k()); else PCBack.hold(box, hs);
    }
    play($('foe-hpbox'), [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 3px var(--spot)', offset: 0.3 }, { boxShadow: '0 0 0 0 transparent' }], 360, delay);
  }
  function foeLean() {
    move($('foe-art'), [{ transform: 'none' }, { transform: 'translateY(8px) rotate(-5deg) scale(1.06)', offset: 0.6 }, { transform: 'none' }], 200);
  }
  function hitMe(n, delay) {
    floatText($('me-hp'), '\u2212' + n, 'hurt', delay);
    PF.step('me', -n, delay); PF.edge(delay);
    move($('fight'), [{ transform: 'none' }, { transform: 'translate(3px, 2px)', offset: 0.25 }, { transform: 'translate(-3px, -1px)', offset: 0.55 }, { transform: 'none' }], 200, delay);
    play($('me-hpbox'), [{ backgroundColor: 'var(--card)', boxShadow: '0 0 0 0 transparent' }, { backgroundColor: 'color-mix(in srgb, var(--spot) 45%, var(--card))', boxShadow: '0 0 0 3px var(--spot)', offset: 0.25 },
      { backgroundColor: 'var(--card)', boxShadow: '0 0 0 0 transparent' }], 380, delay);
  }
  function blockMe(n, delay) {
    floatText($('me-hpbar'), n + ' blocked', 'block', delay);   // v1.166.0 over the bar, so it never sits on the hurt number by the health
    move($('me-block'), [{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: 0.35 }, { transform: 'scale(1)' }], 260, delay);
    play($('me-block'), [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 3px var(--pencil)', offset: 0.35 }, { boxShadow: '0 0 0 0 transparent' }], 320, delay);
  }
  // Dodge (v1.23.0): "Dodged!" floats up and you step aside.
  function dodgeMe() {
    floatText($('me-hp'), 'Dodged!', 'block', 60);
    move($('me-row'), [{ transform: 'none' }, { transform: 'translateX(-14px) skewX(-6deg)', offset: 0.35 }, { transform: 'translateX(4px)', offset: 0.75 }, { transform: 'none' }], 320, 60);
  }
  function healMe(n, delay) { if (n > 0) { floatText($('me-hp'), '+' + n, 'heal', delay); PF.step('me', n, delay); } }
  // The die you placed flies from where it was into the card's slot and clicks in.
  function flyIn(c, from) {
    if (!from) return;
    var to = document.querySelector('.eq[data-c="' + c + '"] .slot');
    if (!to) return;
    var t = to.getBoundingClientRect(), dx = from.left + from.width / 2 - (t.left + t.width / 2), dy = from.top + from.height / 2 - (t.top + t.height / 2);
    var el = to.querySelector('.die') || to;
    if (still()) { play(el, [{ opacity: 0.4 }, { opacity: 1 }], 160); return; }
    play(el, [{ transform: 'translate(' + dx + 'px, ' + dy + 'px) rotate(-8deg) scale(1.05)' }, { transform: 'translate(0, 0) scale(1.08)', offset: 0.72 },
      { transform: 'scale(.92)', offset: 0.86 }, { transform: 'none' }], 300);
  }


  priv.$ = $; priv.ARMS_HINT = ARMS_HINT; priv.D = D; priv.DS = DS; priv.Mt = Mt; priv.PICK_KEY = PICK_KEY;
  priv.R = R; priv.REC = REC; priv.dd = dd;
})();
