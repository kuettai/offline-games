// Pip Climb screens: cover, floor map, fight (drag or tap-tap dice onto gear), pick,
// run over (share, paste a result), the guided practice fight, pause and save.
// Rules live in dice.js (window.Dice); run codes and the results table in js/run.js.
(function () {
  'use strict';
  var D = window.Dice, R = window.Run, Mt = window.DiceMeta;
  var KEY = 'og.dice.v2', OLD_KEY = 'og.dice.v1', TUT_KEY = 'og.dice.tut.v1', LEVEL_KEY = 'og.dice.level.v1', TIP_A_KEY = 'og.dice.tipA.v1', TIP_M_KEY = 'og.dice.tipM.v1', TIP_G_KEY = 'og.dice.tipG.v1';
  var $ = function (id) { return document.getElementById(id); };
  var dd = $('dd');

  var S = null;        // the run (saved)
  var T = null;        // the practice fight (never saved)
  var tutStep = 0, tutRolled = false, tutThen = null;  // tutThen: code to start after, or null
  var sel = -1;        // lifted die
  var rr = null;       // re-roll mode: the picked dice, or null
  var mapSel = -1;     // picked room on the map
  var pickSel = -1, dropSel = -1;
  var gearOpen = false, gearDrag = null;   // the Gear order screen (v1.24.0), a drag in it
  var lastTick = 0, clock = 0;

  // ---- storage ----
  function save() {
    if (!S) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
    recSync();
    seenSync(S);   // v1.80.0 the Library's '?' rows
  }
  // ---- Record stats (v1.27.0, games/dice/dice-stats.js): off by default; only reads the run ----
  var DS = window.DiceStats, REC = DS ? DS.load(localStorage) : null;
  // v1.154.0 Record stats is on for a new player (no Pip Climb save of any kind yet; review rank 14). A phone that has
  // played keeps its switch as it was. It stays on this phone; Stats says so.
  try {
    if (REC && localStorage.getItem('og.dice.rec.v1') == null && ['og.dice.meta.v1', 'og.dice.level.v1', 'og.dice.tut.v1', 'og.dice.v2'].every(function (k) { return localStorage.getItem(k) == null; })) { DS.setOn(REC, true); DS.save(localStorage, REC); }
  } catch (e) { /* storage blocked */ }
  function recSave() { if (REC) DS.save(localStorage, REC); }
  function recSync() { if (REC && REC.on && DS.sync(REC, S, window.Changelog ? Changelog.current : '')) recSave(); }
  function recHook(fn) { if (REC && REC.on && fn()) recSave(); }
  // v1.19.0 changed the rules (and what codes make): a run saved before it cannot carry on.
  // It is dropped once with a note; its code can be played again from the start.
  var oldNote = '';
  function load() {
    try { S = D.restore(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = null; }
    // v1.40.0: a run saved on the old map starts its floor again (D.restore); say so once.
    if (S && S.mapReset) { delete S.mapReset; oldNote = 'Pip Climb has new floor maps. Your run ' + S.code + ' starts floor ' + S.floor + ' again from the first room, with all you had.'; }
    try {
      var old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (old && old.code && old.phase && old.phase !== 'over') oldNote = 'Pip Climb has new rules. Your run ' + old.code + ' could not carry on. Type its code to play it again from the start.';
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
  function live() { return S && S.phase !== 'over'; }
  function cur() { return T || S; }

  // ---- clock: play time, not paused, page visible ----
  function tick() {
    var now = Date.now();
    if (S && live() && !T && !S.paused && !document.hidden && dd.dataset.screen !== 'cover' && dd.dataset.screen !== 'stats' && dd.dataset.screen !== 'lib') S.elapsed += Math.min(now - lastTick, 5000);
    lastTick = now;
  }
  function startClock() { lastTick = Date.now(); if (!clock) clock = setInterval(function () { tick(); }, 1000); }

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

  // ---- screens ----
  // How to play per class (v1.23.0): shared basics always; a section[data-class] shows only for
  // the class picked on the cover, or the run's class in a run. The link opens the others.
  // A new class only needs its own <section data-class="id">.
  var howtoAll = false, howtoCls = '';
  function renderHowto(screen) {
    if ($('howto-arms')) $('howto-arms').hidden = !Mt.armsCheck(metaRead());   // v1.94.0 the secret Armsmaster
    var s = cur(), k = screen === 'cover' || !s ? clsPick() : T ? 'warrior' : s.cls || 'warrior';
    if (k !== howtoCls) { howtoCls = k; howtoAll = false; }
    var kh = $('howto-hands');   // v1.70.0 the Magician's hands (D.handRules: the numbers stay the game's)
    if (kh && !kh.firstChild) kh.innerHTML = D.handRules().map(function (r) { return '<tr><th>' + esc(r[0]) + ' ' + DiceLib.exHtml(r[2]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');   // v1.82.0 an example in d10s
    var secs = document.querySelectorAll('#howto section[data-class]'), others = [];
    Array.prototype.forEach.call(secs, function (sec) {
      var mine = sec.dataset.class === k;
      sec.hidden = !mine && !howtoAll;
      if (!mine) others.push(D.cls(sec.dataset.class));
    });
    var b = $('howto-other');
    b.hidden = !others.length;
    if (!others.length) return;
    var name = others.length === 1 ? 'the ' + others[0].name : 'the other classes';
    var locked = others.filter(function (x) { return !clsOpen(x); }).map(function (x) { return 'the ' + x.name + ' opens after ' + (x.open === 0 ? 'a ' + (x.openCls ? D.cls(x.openCls).name + ' ' : '') + 'win' : 'a level ' + x.open + ' win'); });
    b.textContent = howtoAll ? 'Hide ' + name : 'Show ' + name + ' too' + (locked.length ? ' (' + locked.join('; ') + ')' : '');
    b.setAttribute('aria-expanded', String(howtoAll));
  }
  // v1.153.0 keep keyboard focus where it was (review bug 7): renders rebuild buttons with innerHTML, so a focused die or card
  // is gone and focus falls to <body>. After each DOM change, a keyboard user's focus goes back to the same control (its id,
  // or the same data-* inside the same box), else the next die / the first button in that box, else the screen's heading.
  var fk = { kbd: false, last: null };
  function fkOf(a) {
    var box = a.parentElement; while (box && !box.id) box = box.parentElement;
    var data = [].filter.call(a.attributes, function (x) { return /^data-/.test(x.name); }).map(function (x) { return '[' + x.name + '="' + String(x.value).replace(/"/g, '\\"') + '"]'; }).join('');
    return { el: a, id: a.id, tag: a.tagName.toLowerCase(), data: data, box: box ? box.id : '', die: a.classList.contains('die') };
  }
  function fkSeen(e) { return !!(e && e.isConnected && e.getClientRects().length && !e.disabled && !e.closest('[hidden]')); }
  function fkBack() {
    var a = document.activeElement, k = fk.last;
    if (!fk.kbd || !k || (a && a !== document.body)) return;
    if (fkSeen(k.el)) { k.el.focus(); return; }
    var box = k.box && $(k.box), e = k.id && $(k.id);
    if (!fkSeen(e) && box && k.data) e = box.querySelector(k.tag + k.data);
    if (!fkSeen(e) && k.die) e = $('tray').querySelector('button.die') || $('end');
    if (!fkSeen(e) && box && fkSeen(box)) e = box.querySelector('button:not([disabled]), [href], [tabindex="0"]');
    if (!fkSeen(e)) { var sc = document.querySelector('.screen.on'); e = sc && sc.querySelector('h2, h3'); if (e && !e.hasAttribute('tabindex')) e.setAttribute('tabindex', '-1'); }
    if (e && e.isConnected) { e.focus(); fk.last = fkOf(e); }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || /^\d$/.test(e.key) || e.key === 'Escape') fk.kbd = true; }, true);
  document.addEventListener('pointerdown', function () { fk.kbd = false; }, true);
  document.addEventListener('focusin', function (e) { if (e.target && e.target !== document.body && e.target.attributes) fk.last = fkOf(e.target); });
  if (window.MutationObserver) new MutationObserver(fkBack).observe(dd, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  function show(id) {
    if (id !== 'fight') rr = null;
    if (id !== 'tree') { $('tsheet').hidden = true; $('tsh-back').hidden = true; treeOpenId = null; }   // v1.34.0
    if (id !== 'map' && id !== 'fight') { $('asheet').hidden = true; $('ash-back').hidden = true; }
    if (id !== 'cover' && !(S && S.paused)) { $('psheet').hidden = true; $('psh-back').hidden = true; }   // v1.74.0
    dd.classList.toggle('short', shortOn());
    renderHowto(id);
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.toggle('on', s.id === id); });
    dd.dataset.screen = id;
    dd.classList.toggle('fighting', id === 'fight');
    document.body.classList.toggle('pc-fight', id === 'fight' && !T);   // v1.168.2 no page header in a fight: Exit is in Pause
    // v1.169.1 the sub-screens (Stats / Your progress, Library, Hero tree, Pip shop): the header's Exit is Back, as are Esc
    // and the phone's back (js/app.js OGBack). Back = the screen's own Back / Done. Every other screen: Exit.
    var bk = { stats: closeStats, lib: closeLib, tree: toCover, shop: toCover }[id];
    if (window.OGBack) { if (bk) OGBack.set(bk); else OGBack.clear(); }
    if (id !== 'fight') fitSet(0);
    dd.classList.toggle('over', id === 'over');
    $('status').hidden = !(id === 'map' || id === 'fight' || id === 'pick' || id === 'gearsheet' || id === 'gift' || id === 'event');
    var paused = !!(S && S.paused && !T && id !== 'cover' && id !== 'over' && id !== 'stats' && id !== 'tree' && id !== 'shop' && id !== 'lib');   // v1.35.0: the Hero tree from the cover with a paused run
    dd.classList.toggle('paused', paused);
    $('pause-ov').hidden = !paused;
    if (paused) {
      $('pz-code').textContent = S.code;
      $('pz-floor').textContent = S.floor === D.DEEP ? '4 (secret)' : S.floor + ' of ' + D.FLOORS;
      $('pz-time').textContent = D.mmss(S.elapsed);
      renderRestart();
      $('pz-resign').hidden = !!D.cantResign(S);
      $('pz-rask').hidden = true;
      renderPauseExtras();
    }
    if (id === 'fight') fitFight();
  }

  // v1.87.0 a signature box task done in this run (dice.js s.sigNew): one pop at the top, then gone. The box opens when the run ends.
  function sigPop(s) {
    if (!s || T || !s.sigNew || !s.sigNew.length) return;
    var ids = s.sigNew, el = $('sigpop'); s.sigNew = null; save();
    el.innerHTML = ids.map(function (id) { var n = Mt.node(id); return '<b>Task done!</b> ' + esc(n.name) + ' (' + esc(D.cls(n.tree).name) + ' tree) opens when this run ends.'; }).join('<br>');
    clearTimeout(sigPop.t);
    sigPop.t = setTimeout(function () { el.textContent = ''; }, 4200);
  }
  // v1.153.0 a floor's boss is behind you: say the run is saved, a good place to stop (review rank 12)
  var flSeen = { code: '', floor: 0 };
  function floorCheck() {
    if (!S || T) return;
    if (flSeen.code === S.code && S.floor > flSeen.floor && S.phase !== 'over') {
      var n = flSeen.floor;
      if (window.PF) PF.banner('Floor ' + n + ' cleared', 0);
      toast('Floor ' + n + ' cleared. Saved: you can stop now and carry on later.');
    }
    flSeen = { code: S.code, floor: S.floor };
  }
  function render() {
    var s = cur();
    floorCheck();
    sigPop(s);
    // v1.77.0: a save's Shift Step / Sudden Grove card moved to the belt (D.beltFix): say so once.
    if (s && s.beltConv && !T) { delete s.beltConv; save(); toast((s.belt || []).map(function (b) { return D.card(b, s).name; }).join(' and ') + ': a belt item now. Tap it in a fight, once a fight. Its card slot is free.'); }
    renderRec();
    if (libOpen && !T) { renderLib(); show('lib'); return; }   // v1.80.0
    libOpen = false;
    if (statsOpen && !T && !(S && S.phase === 'fight')) { renderStats(); show('stats'); return; }
    statsOpen = false;
    if (!s) { renderCover(); show('cover'); return; }
    if (s.phase === 'tutdone') { show('tutdone'); $('tut-go').textContent = tutThen ? 'Start my run' : 'Done'; return; }
    renderStatus(s);
    if (gearOpen && s === S && !D.cantMoveGear(s)) { renderGearSheet(); show('gearsheet'); return; }
    gearOpen = false;
    if (s.phase === 'map') { renderMap(); show('map'); }
    else if (s.phase === 'fight') { renderFight(); show('fight'); }
    else if (s.phase === 'over') { renderOver(); show('over'); }
    else if (s.phase === 'gift') { renderGift(); show('gift'); }   // v1.63.0 Trail Gifts
    else if (s.phase === 'event') { renderEvent(); show('event'); }   // v1.47.0 event rooms
    else if (s.phase === 'stair') { renderStair(); show('event'); }   // foe dice round 2: the secret floor's stair
    else { renderPick(); show('pick'); }
  }
  function toCover() { T = null; sel = -1; renderCover(); show('cover'); window.scrollTo(0, 0); }

  function renderStatus(s) {
    var lbl = $('st-lbl');
    $('pause').hidden = !!T;
    $('skip').hidden = !T;
    $('st-short').hidden = !!T;   // v1.69.0: the Short text switch by Pause
    $('st-short').setAttribute('aria-pressed', String(shortOn()));
    $('st-short').title = 'Short text: ' + (shortOn() ? 'on' : 'off');
    if (T) {
      // A Daily waiting behind the practice fight keeps its tag.
      $('daily-tag').hidden = !(tutThen && D.parseCode(tutThen).daily);
      $('toff-tag').hidden = true;
      lbl.textContent = 'Learn to play';
      $('st-code').textContent = 'Practice';
      $('st-k').textContent = 'Turn';
      $('st-v').textContent = T.fight ? T.fight.turn : '';
      return;
    }
    $('daily-tag').hidden = !s.daily;
    toffTag($('toff-tag'), s);
    var room = s.path[s.floor - 1].length;
    $('st-code').textContent = codeLabel(s);
    if (s.phase === 'map') {
      lbl.textContent = 'Run';
      $('st-k').textContent = 'Floor';
      $('st-v').textContent = s.floor === D.DEEP ? '4' : s.floor + '/' + D.FLOORS;
    } else {
      lbl.textContent = 'Floor ' + s.floor + (s.floor === D.DEEP ? ' \u00b7 Secret' : '') + ' \u00b7 Room ' + room;
      $('st-k').textContent = s.phase === 'fight' ? 'Turn' : 'Floor';
      $('st-v').textContent = s.phase === 'fight' ? s.fight.turn : s.floor === D.DEEP ? '4' : s.floor + '/' + D.FLOORS;
    }
  }

  // ---- cover ----
  function renderLevels() {
    var pick = lvPick(), wv = Mt.wonOf(metaRead(), 'w', wpPick()).lv;   // v1.88.0: levels won with the picked class + weapon
    $('levels').innerHTML = D.LEVELS.map(function (l) {
      var open = lvOpen(l.n), k = l.zen ? 'z' : String(l.n), won = open && wv.hasOwnProperty(k), pts = won && l.n === D.TOP ? wv[k] : 0;
      return '<button type="button" role="radio" data-lv="' + l.n + '" aria-checked="' + (l.n === pick) + '"' + (open ? '' : ' disabled') + (won ? ' data-won="' + k + '"' : '') +
        ' aria-label="' + esc(l.name + (open ? '' : ', locked: win level ' + (l.n - 1) + ' first') + (won ? ', won' + (pts ? ' with ' + pts + ' threat points' : '') : '')) + '">' + (open ? (l.zen ? 'Zen' : l.n) : ic('lock')) +
        (won ? '<span class="won-tk" aria-hidden="true">' + ic('tick') + '</span>' : '') + (pts ? '<span class="won-thr" aria-hidden="true">' + ic('fire') + pts + '</span>' : '') + '</button>';
    }).join('');
    var l = D.lvl(pick);
    $('level-rule').innerHTML = '<b>' + (l.zen ? 'Zen' : l.n ? 'Level ' + l.n : 'Level 0: Normal') + '.</b> ' + esc(l.rule) + (l.mult && l.mult !== 1 ? ' Points \u00d7' + l.mult + '.' : '') +
      (l.n >= 2 && !l.zen ? ' <span class="muted">In all: ' + esc(D.levelSum(l.n).join(', ')) + '.</span>' : '');   // v1.25.0: the levels add up
    var tp = pick === D.TOP && Mt.threatsOpen(lvRead()) ? Mt.threatPts(metaRead().threats) : 0;
    $('new-sub').textContent = l.n ? l.name + (tp ? '+' + tp : '') + ' \u00b7 3 floors' : '3 floors \u00b7 about 20 min';
    renderThreats(pick);
  }
  // v1.29.0 foe threats: level 3 only (v1.89.0; was 5), after a level 3 win. Each row: name, what it does, rank, minus and plus.
  function renderThreats(pick) {
    var box = $('threats'), on = pick === D.TOP && Mt.threatsOpen(lvRead());
    box.hidden = !on;
    if (!on) return;
    var t = metaRead().threats, pts = Mt.threatPts(t);
    box.innerHTML = '<p class="thr-h"><b>Threats</b> <span class="code" id="thr-lbl">L' + D.TOP + '+' + pts + '</span> <span class="muted">Pips +' + (pts * Mt.THREAT_PCT) + '%</span></p>' +
      Mt.THREATS.map(function (x) {
        var r = t[x.id] || 0;
        return '<div class="thr-row' + (r ? ' on' : '') + '"><span class="thr-t"><b>' + esc(x.name) + '</b> <small>' + x.pts + (x.pts === 1 ? ' pt' : ' pts') + (x.ranks > 1 ? ' a rank' : '') + '</small><span>' + esc(x.text) + '</span></span>' +
          '<span class="thr-step"><button type="button" class="btn" data-thr="' + x.id + '" data-d="-1"' + (r ? '' : ' disabled') + ' aria-label="' + esc(x.name) + ' down">\u2212</button>' +
          '<b aria-label="' + esc(x.name) + ' rank ' + r + ' of ' + x.ranks + '">' + r + '/' + x.ranks + '</b>' +
          '<button type="button" class="btn" data-thr="' + x.id + '" data-d="1"' + (r < x.ranks ? '' : ' disabled') + ' aria-label="' + esc(x.name) + ' up">+</button></span></div>';
      }).join('') + '<p class="note">Threats make foes harder. Same code, same map, foes and dice. Your pick is kept.</p>';
  }
  // v1.88.0 won before (Mt.wonOf): a tick and the best level won ('L3'; 'Zen' when only Zen; no level when not known).
  function wonLbl(wo) { return wo.best >= 0 ? 'L' + wo.best : wo.zen ? 'Zen' : ''; }
  function wonAttr(wo) { return wo && wo.any ? ' data-won="' + (wonLbl(wo) || '?') + '"' : ''; }
  function wonWords(wo) { return !wo || !wo.any ? '' : wo.best >= 0 ? ', won at level ' + wo.best : wo.zen ? ', won at Zen' : ', won before'; }
  function wonMark(wo) { return wo && wo.any ? '<span class="won-mk" aria-hidden="true">' + ic('tick') + esc(wonLbl(wo)) + '</span>' : ''; }
  function renderClasses() {
    var pick = clsPick(), mst = metaRead();
    $('classes').innerHTML = D.CLASSES.map(function (k) {
      var open = clsOpen(k), wo = open ? Mt.wonOf(mst, 'c', k.id) : null;
      return '<button type="button" role="radio" data-cls="' + k.id + '" aria-checked="' + (k.id === pick) + '"' + (open ? '' : ' disabled') + wonAttr(wo) +
        ' aria-label="' + esc(k.name + (open ? '' : ', locked: ' + clsWhy(k) + ' first') + wonWords(wo)) + '">' + ic(open ? 'cls-' + k.id : 'lock', open ? k.id : '') + '<span>' + esc(k.name) + '</span>' + wonMark(wo) + '</button>';
    }).join('');
    var k = D.cls(pick);
    $('class-rule').innerHTML = '<b>' + esc(k.name) + (k.tag ? ', ' + esc(k.tag) : '') + '.</b> ' + esc(k.rule) +
      D.CLASSES.filter(function (x) { return !clsOpen(x); }).map(function (x) { return ' ' + esc(x.name) + ': ' + clsWhy(x) + ' to open.'; }).join('');
  }
  function renderWeapons() {
    var pick = wpPick();
    $('weapons').setAttribute('aria-label', { archer: 'Bow', mage: 'Well', guardian: 'Shield or mace', druid: 'Beast', magician: 'Subclass' }[clsPick()] || 'Starting weapon');
    var mst = metaRead();
    $('weapons').innerHTML = D.cls(clsPick()).weapons.map(function (w) {
      var open = wpOpen(w), why = wpWhy(w) + ' first', wo = open ? Mt.wonOf(mst, 'w', w.id) : null;
      if (w.secret && !open) {   // v1.94.0: a locked secret card: ? art, the hint and won n/16; a tap lists the weapons still to win
        var nw = Mt.ARMS_NEED.length - Mt.armsMissing(mst).length;
        return '<button type="button" role="radio" class="secret" data-wp="' + w.id + '" data-secret="1" aria-checked="false" aria-disabled="true" aria-label="' + esc('A secret subclass, locked. ' + ARMS_HINT + '. Won ' + nw + ' of 16. Tap to see the weapons still to win.') + '">' +
          '<span class="qmark" aria-hidden="true">?</span><span>Secret</span><small class="won-n">won ' + nw + '/16</small></button>';
      }
      return '<button type="button" role="radio" data-wp="' + w.id + '" aria-checked="' + (w.id === pick) + '"' + (open ? '' : ' disabled') + wonAttr(wo) +
        ' aria-label="' + esc(w.name + (open ? '' : ', locked: ' + why) + wonWords(wo)) + '">' + ic(open ? D.CARDS[w.id].icon : 'lock', open ? w.cls : '') + '<span>' + esc(w.name) + '</span>' + wonMark(wo) + '</button>';
    }).join('');
    var w = D.weapon(pick);
    $('weapon-rule').innerHTML = '<b>' + esc(w.name) + '.</b> ' + (wH(w.rule) || esc(w.rule)) +   // v1.137.0 Icon text
      D.cls(clsPick()).weapons.filter(function (x) { return !wpOpen(x); }).map(function (x) { return x.secret ? ' A secret subclass: ' + esc(ARMS_HINT.toLowerCase()) + '.' : ' ' + esc(x.name) + ': ' + wpWhy(x) + ' to open.'; }).join('');
  }
  var COVER_LINE = { warrior: 'Roll your dice. Put them on your gear. Beat one foe a room.', archer: 'Aim true. Keep a die for next turn.',
    mage: 'Fill your wells. Cast your spells.', guardian: 'Raise your shield. Hit back.', druid: 'Fill the Grove. Become the beast.',
    magician: 'Roll ten d10. Make two hands of five.' };
  function renderCover() {
    renderRec();
    // v1.79.0: the sketch and the line under it follow the picked class and weapon (a locked pick falls back already).
    // v1.81.0: the die shows the picked level.
    if (window.DiceArt) DiceArt.cover($('art-cover'), wpPick(), true, lvPick());
    $('cover-intro').textContent = COVER_LINE[clsPick()] || COVER_LINE.warrior;
    renderLevels();
    renderClasses();
    renderWeapons();
    renderPerksBtn();
    renderHowto('cover');
    var today = D.dailyCode(undefined, lvPick(), wpPick(), D.RULES_NOW), dt = D.codeDate(today);
    $('daily-day').textContent = D.dayLabel(dt);
    $('daily-code').textContent = today;
    var mst = metaRead(), mopen = Mt.treeOpen(lvRead());
    $('tree-sub').textContent = mst.pips + ' Pips' + (mopen ? '' : ' \u00b7 win a run to open');
    var pw = 0; D.CLASSES.forEach(function (k) { k.weapons.forEach(function (w) { if (Mt.wonOf(mst, 'w', w.id).any) pw++; }); });   // v1.154.0
    $('prog-sub').textContent = (mst.own || []).length + ' of ' + Mt.NODES.length + ' boxes \u00b7 ' + pw + ' weapons won';
    $('prog-open').hidden = !REC;
    $('shop-sub').textContent = !mopen ? 'win a run to open' : Mt.kitN(mst) ? kitWords(mst) : 'one-run items \u00b7 ' + mst.pips + ' Pips';
    var c = $('continue');
    c.hidden = !live();
    if (live()) $('continue-sub').textContent = S.code + ' \u00b7 floor ' + S.floor;
    $('new').classList.toggle('primary', !live());
    $('old-note').textContent = oldNote;
    var mine = R.results('dice', today).filter(function (r) { return r.who === 'You'; });
    var best = mine.length ? R.sortRows(mine)[0] : null;
    var sum = window.Stats ? Stats.summary('dice') : { played: 0, won: 0, best: {} };
    var bs = sum.best && sum.best.all && sum.best.all.score;
    $('myruns').innerHTML =
      '<li><span>Today <span class="tag">Daily</span> <span class="code">' + today + '</span></span><span' + (best ? '' : ' class="muted"') + '>' +
        (best ? (best.won ? 'won' : 'floor ' + best.reached) + ' \u00b7 <b>' + D.num(best.score) + '</b>' : 'not played') + '</span></li>' +
      '<li><span>Best</span><span>' + (bs ? '<b>' + D.num(bs) + '</b>' : '<span class="muted">none yet</span>') + '</span></li>' +
      '<li><span>Runs won</span><span>' + sum.won + ' of ' + sum.played + '</span></li>' +
      '<li><span>Best level won</span><span>' + (lvRead().won >= 0 ? 'Level ' + lvRead().won : '<span class="muted">none yet</span>') + '</span></li>';
  }

  function startRun(code) {
    var c = D.parseCode(code);
    if (!c) return false;
    if (c.weapon === 'arms' && !Mt.armsCheck(metaRead())) { toast('That code is for a secret subclass you have not opened yet.'); return false; }   // v1.94.0
    if (live() && S.code !== c.code && !window.confirm('Start run ' + c.code + '? Your run ' + S.code + ' will be lost.')) return false;
    if (live() && S.code === c.code) { S.paused = false; save(); render(); return true; }
    if (!tutDone() && c.cls === 'warrior') { startTutorial(c.code); return true; }   // the practice fight is the Warrior's
    if (live()) recHook(function () { return DS.quit(REC, S); });   // the run left behind counts as quit
    S = D.newRun(c.code, Date.now());
    applyMeta(S);   // v1.29.0: the hero tree and threats are the player's, never in the code
    mapSel = 0;
    save();
    lastTick = Date.now();
    render();
    window.scrollTo(0, 0);
    return true;
  }

  // ---- floor map ----
  var TYPE_IC = { fight: 'sword', elite: 'skull', chest: 'chest', rest: 'fire', boss: 'crown', event: 'event', gold: 'gold' };   // gold: floor 4's Gold Camp
  // Map art (map-art.js): one stage per floor, drawn once per floor and put back after each
  // innerHTML write (renderMap runs on every tap). Static, light mode only, pointer-events none.
  // v1.40.0: each floor has its own shape, so the art is kept per run seed and floor.
  var ART_STAGE = { 1: '1', 2: '2', 3: '3b' }, artG = null, artFloor = '';
  function mapArt(svg, floor, m, key) {
    var st = ART_STAGE[floor];
    if (!st || !window.MapArt) return;
    if (artFloor !== key || !artG) { artG = MapArt.draw(svg, st, m.pos, m.edges, m.boss); artFloor = key; if (artG) artG.setAttribute('data-stage', st); }
    else svg.insertBefore(artG, svg.firstChild);
    var bossG = svg.querySelector('.node.boss');
    if (artG && bossG) MapArt.gate(bossG, st);
  }
  // v1.153.0 the tapped map room, kept for this run, floor and step (a key of its own, not in the run save)
  var MS_KEY = 'og.dice.mapsel.v1';
  function msAt(s) { return s.code + '|' + s.floor + '|' + s.path[s.floor - 1].length; }
  function msRead(s) { try { var o = JSON.parse(localStorage.getItem(MS_KEY)); return o && o.at === msAt(s) && typeof o.n === 'number' ? o.n : -1; } catch (e) { return -1; } }
  function msWrite(s, n) { try { if (n >= 0) localStorage.setItem(MS_KEY, JSON.stringify({ at: msAt(s), n: n })); else localStorage.removeItem(MS_KEY); } catch (e) { /* ignore */ } }
  function renderMap() {
    var s = S, m = D.mapOf(s), path = s.path[s.floor - 1], ch = D.choices(s);
    if (mapSel < 0) mapSel = msRead(s);   // v1.153.0 the room you tapped comes back after a reload (review bug 10)
    if (ch.indexOf(mapSel) < 0) mapSel = ch.length === 1 ? ch[0] : -1;
    msWrite(s, mapSel);
    var h = '';
    m.edges.forEach(function (e) {
      var a = m.pos[e[0]], b = m.pos[e[1]], cls = 'edge';
      var ia = path.indexOf(e[0]);
      if (ia >= 0 && path[ia + 1] === e[1]) cls += ' done';
      else if (e[0] === s.at && ch.indexOf(e[1]) >= 0) cls += ' next';
      // Floor 4 (secret): the line is drawn as stairs.
      var dy = (b[1] - a[1]) / 3;
      h += '<path class="' + cls + '" d="M' + a[0] + ' ' + a[1] + (m.deep ? ' V' + (a[1] + dy) + ' H' + (a[0] + 22) + ' V' + (a[1] + 2 * dy) + ' H' + b[0] + ' V' + b[1] : ' L' + b[0] + ' ' + b[1]) + '"/>';
    });
    var dl = '';
    if (m.deep) m.pos.forEach(function (p, n) { var t = m.types[n]; dl += '<text class="dlab" x="' + (p[0] + 32) + '" y="' + (p[1] - 2) + '">' + (t === 'gold' ? 'Gold Camp' : t === 'rest' ? 'Camp' : esc(foeName(m.foes[n]))) + '</text><text class="dsub" x="' + (p[0] + 32) + '" y="' + (p[1] + 14) + '">' + (t === 'gold' ? 'gold only' : t === 'rest' ? 'sleep or 1 upgrade' : 'the secret boss') + '</text>'; });   // drawn after the rooms (below)
    m.pos.forEach(function (p, n) {
      var t = m.types[n], boss = n === m.boss, w = boss ? 48 : 40, cls = 'node';
      if (n === s.at) cls += ' here'; else if (path.indexOf(n) >= 0) cls += ' done';
      var shut = D.shut(s, n);
      if (ch.indexOf(n) >= 0) cls += ' can';
      else if (shut) cls += ' shut';
      if (n === mapSel) cls += ' sel';
      if (boss) cls += ' boss';
      if (t === 'elite') cls += ' elite';
      var fog = D.fogHid(s, n);   // v1.63.0 Fog Path: a ? until you stand next to it
      if (fog) cls += ' fog';
      if (t === 'chest' && !D.chestOpen(s) && path.indexOf(n) < 0 && !fog) cls += ' locked';
      var label = fog ? 'A room in the fog (Fog Path)' : roomLabel(m, n);
      h += '<g class="' + cls + '" data-n="' + n + '"' + (ch.indexOf(n) >= 0 ? ' role="button" tabindex="0" aria-pressed="' + (n === mapSel) + '"' : shut ? ' role="button" tabindex="0" aria-disabled="true"' : ' role="img"') +
        ' aria-label="' + esc(label + (n === s.at ? ', you are here' : path.indexOf(n) >= 0 ? ', done' : shut ? ', shut: ' + shut : '')) + '">' +
        '<rect class="hit" x="' + (p[0] - 30) + '" y="' + (p[1] - 27) + '" width="60" height="54"/>' +   // v1.47.0: 54 tall, so rows 55+ apart (issue #12 offsets) never overlap
        '<rect x="' + (p[0] - w / 2) + '" y="' + (p[1] - w / 2) + '" width="' + w + '" height="' + w + '" rx="4"/>' +
        (fog ? '<text class="fogq" x="' + p[0] + '" y="' + (p[1] + 7) + '" aria-hidden="true">?</text>' : '<g class="g" transform="translate(' + (p[0] - 12) + ' ' + (p[1] - 12) + ')"><use href="#i-' + TYPE_IC[t] + '" width="24" height="24"/></g>') +
        (m.keys[n] && path.indexOf(n) < 0 && !fog ? '<g class="kmark" transform="translate(' + (p[0] + w / 2 - 8) + ' ' + (p[1] - w / 2 - 8) + ')"><circle cx="8" cy="8" r="9"/><use href="#i-key" x="1" y="1" width="14" height="14"/></g>' : '') + '</g>';
    });
    if (!m.deep) h += '<text x="' + m.pos[0][0] + '" y="' + (m.pos[0][1] + 31) + '">' + (s.at === 0 ? '' : 'Start') + '</text>';   // v1.47.0: under the start room (issue #12 offsets)
    // v1.86.0 XP (no boss door): the line over the boss says how far the next weapon step is.
    var xn = D.xpNext(s);
    if (m.deep) h = '<text class="dtitle" x="8" y="22">Floor 4 \u00b7 Secret</text><text class="dsub" x="8" y="40">A dark stair. One way down.</text>' + h;
    else h += '<text class="gate open" id="gate" x="150" y="68">' + (s.at === m.boss || !xn ? 'Boss' : esc(xn.to) + ' at ' + xn.left + ' more XP') + '</text>';
    h += dl;
    if (s.at >= 0) { var y = m.pos[s.at]; h += '<text class="you" x="' + y[0] + '" y="' + (y[1] + (s.at === 0 ? 31 : 33)) + '">You</text>'; }
    $('fmap').innerHTML = h;
    $('fmap').classList.toggle('deep', !!m.deep);   // floor 4: dark ink paper
    mapArt($('fmap'), s.floor, m, s.seed + ':' + s.floor);
    $('fmap').setAttribute('aria-label', m.deep ? 'Floor 4, secret: Gold Camp, Camp, ' + foeName(m.foes[2]) : 'Floor ' + s.floor + ' map');
    $('map-msg').textContent = s.at < 0 ? (s.floor === 1 ? 'Floor 1. Your first room is a fight.' : 'Floor ' + s.floor + '. Your Herbs grew back: ' + D.herbLeft(s) + ' uses.') : 'Pick the next room. Paths only go up.';
    $('map-msg').textContent += ' Battles give XP: a fight ' + D.XP.fight + ', an elite or boss ' + D.XP.elite + '.';   // v1.86.0
    if (m.deep) $('map-msg').textContent = 'Floor 4 \u00b7 Secret. The run is won already. Win here for +' + D.DEEP_PIPS + ' Pips and a Deep mark; lose and it still counts as won.';
    renderMe('map');
    $('map-bag').innerHTML = bag(s, true);
    $('map-arts').innerHTML = artsRow(s);
    $('map-gifts').innerHTML = giftsRow(s);
    xpBar(s, 'map-xp');
    $('gearline').innerHTML = D.gearOrder(s).map(function (i) { var g = s.gear[i], c = D.card(g); return '<span class="chip">' + ic(c.icon, D.cardCls(g.id)) + esc(c.name) + '</span>'; }).join('');
    var go = $('go');
    go.disabled = mapSel < 0;
    go.innerHTML = mapSel < 0 ? 'Pick a room' : goLabel(m, mapSel);
  }
  // v1.86.0 the XP bar by the weapon (map and fight): 'Sword 5 / 8 XP -> Sword+'. Gone once no step is left.
  function xpBar(s, id) {
    var el = $(id); if (!el) return;
    var x = D.xpNext(s);
    el.hidden = !x;
    if (!x) { el.innerHTML = ''; return; }
    var g = s.gear[0], c = D.card(g), pc = Math.max(0, Math.min(100, Math.round(100 * (x.xp - x.prev) / (x.at - x.prev))));
    el.setAttribute('aria-label', c.name + ': ' + x.xp + ' of ' + x.at + ' XP. At ' + x.at + ' XP it becomes ' + x.to + '.');
    el.innerHTML = '<span class="xpw">' + ic(c.icon, D.cardCls(g.id)) + esc(c.name) + '</span><span class="xpt" aria-hidden="true"><b style="width:' + pc + '%"></b></span>' +
      '<span class="xpv" aria-hidden="true"><b>' + x.xp + '</b> / ' + x.at + ' XP \u2192 ' + esc(x.to) + '</span>';
  }
  function artsRow(s) {
    return (s.arts || []).map(function (id) {
      var a = D.ARTS[id], used = id === 'bone' && s.boneUsed;
      return '<button type="button" data-art="' + id + '"' + (used ? ' class="used"' : a.curse ? ' class="curse"' : '') + ' aria-label="' + esc(a.name + ': ' + a.text + (used ? ' Used.' : '')) + '" title="' + esc(a.name) + '">' + ic('art-' + id) + (a.curse ? '<i class="curse-mark" aria-hidden="true">\u2715</i>' : '') + '</button>';
    }).join('');
  }
  // v1.63.0 Trail Gifts: their own row by the artifacts (a tag, not a round artifact slot); a tap opens the same sheet.
  // v1.69.0: in a fight (fight true) the Flip Coin tag is where a lifted die flips: lit when it can (tap it, or drop the
  // die on it), greyed while the coin rests. No die lifted: a tap opens the sheet, as every tag does.
  // v1.75.0: only (an id) draws just that gift (the Flip Coin in the kit row's middle).
  function giftsRow(s, fight, only) {
    return D.giftList(s).filter(function (x) { return !only || x.id === only; }).map(function (x) {
      var lab = 'Trail Gift ' + x.g.name + ': ' + x.up + (x.down ? ' But: ' + x.down : ''), cls = 'gtag', fl = '', tag = '';
      if (fight && x.id === 'flip' && !T && s.fight) {
        var f = s.fight, rest = f.flipT != null && f.turn - f.flipT <= D.FLIP_REST, can = sel >= 0 && !D.cantFlip(s, sel);
        fl = ' data-flip="1"';
        cls += ' flipslot' + (rest ? ' used' : '') + (can ? ' target' : sel >= 0 && !rest ? ' nofit' : '');
        lab = can ? 'Flip Coin: turn the ' + f.dice[sel].v + ' over (it becomes a ' + (D.dieSides(s, f.dice[sel]) + 1 - f.dice[sel].v) + '). Then the coin rests 1 turn.' :
          rest ? D.cantFlip(s, 0) + ' ' + lab : sel >= 0 ? 'Flip Coin: ' + D.cantFlip(s, sel) : lab + ' Lift a die, then tap here to flip it.';
        if (rest) tag = '<i class="usetag" aria-hidden="true">rests</i>';
      }
      return '<button type="button" class="' + cls + '" data-gift="' + x.id + '"' + fl + ' aria-label="' + esc(lab) + '" title="' + esc(x.g.name) + '">' + ic(x.g.icon) + '<i class="gtag-bow" aria-hidden="true">' + ic('gift') + '</i>' + tag + '</button>';
    }).join('');
  }
  // v1.75.0 the kit row's middle: the items you tap in a fight (Sly Die, Flip Coin). They light up for a lifted die
  // (tap them or drop the die on them). The Magician uses them through its hand buttons, so it has none here.
  function useRow(s) {
    var f = s.fight, h = '';
    if (T || !f || f.hands) return '';
    if (D.has(s, 'sly')) {
      var used = !!f.slyUsed, can = sel >= 0 && !D.cantSly(s, sel);
      h += '<button type="button" class="useart slyslot' + (used ? ' used' : can ? ' target' : sel >= 0 ? ' nofit' : '') + '" data-sly="1" title="Sly Die" aria-label="' +
        esc(used ? 'Sly Die: used this fight.' : can ? 'Sly Die: turn the ' + f.dice[sel].v + ' to ' + (D.sides(s) === 4 ? '4' : '6') + '. Once a fight.' : 'Sly Die: lift a die, then tap here to turn it to ' + (D.sides(s) === 4 ? '4' : '6') + '. Once a fight.') + '">' +
        ic('art-sly') + '<i class="usetag" aria-hidden="true">' + (used ? 'used' : '1\u00d7') + '</i></button>';
    }
    if (D.hasGift(s, 'flip')) h += giftsRow(s, true, 'flip');
    return h;
  }
  function useItem(kind, id) { return kind === 'art' ? id === 'sly' : id === 'flip'; }
  // Every artifact and gift you carry: the bag's count, the same as its sheet.
  function bagCount(s) { return (s.arts || []).length + D.giftList(s).length; }
  // v1.75.0: in a fight, a tap-to-use item's sheet line says where it is.
  function whereLine(s, kind, id) { return s.fight && !s.fight.hands && s.phase === 'fight' && useItem(kind, id) ? '<small class="where">Tap it in the row by your bag.</small>' : ''; }
  function giftItems(s) {
    return D.giftList(s).map(function (x) {
      return '<li class="gift" data-gift="' + x.id + '"><span class="gtag sm" aria-hidden="true">' + ic(x.g.icon) + '</span><span><b>' + esc(x.g.name) + '</b><br>' + bH(x.up) + (x.down ? '<br><em class="gdown">But: ' + bH(x.down) + '</em>' : '') + whereLine(s, 'gift', x.id) + '</span></li>';
    }).join('');
  }
  // v1.34.0 (#2): tap the artifact row: a sheet with every artifact you carry and its text (the tapped one marked).
  function artItems(s) {
    return (s.arts || []).map(function (id) {
      var a = D.ARTS[id], used = (id === 'bone' && s.boneUsed) || ((id === 'sly' || id === 'loose') && s.fight && s.fight[id + 'Used']);   // v1.95.0 Loose Knot
      return '<li data-art="' + id + '"' + (a.curse ? ' class="curse"' : '') + '>' + ic('art-' + id) + '<span><b>' + esc(a.name) + '</b>' + (used ? ' <small>used</small>' : '') + '<br>' + bH(a.text) + whereLine(s, 'art', id) + '</span></li>';   // v1.35.0 (#6): Short text
    }).join('');
  }
  var artFrom = null;
  function openArts(id, from) {
    var s = cur();
    if (!s || !((s.arts || []).length || (s.gifts || []).length)) return;
    $('ash-list').innerHTML = artItems(s);
    $('ash-list').hidden = !(s.arts || []).length;
    $('ash-h').hidden = !(s.arts || []).length;
    $('ash-glist').innerHTML = giftItems(s);   // v1.63.0
    $('ash-gifts').hidden = !(s.gifts || []).length;
    var li = document.querySelector('#asheet [data-art="' + id + '"], #asheet [data-gift="' + id + '"]');
    if (li) li.classList.add('on');
    artFrom = from || null;
    $('asheet').hidden = false; $('ash-back').hidden = false;
    $('ash-close').focus();
    if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
  }
  function closeArts() {
    if ($('asheet').hidden) return;
    $('asheet').hidden = true; $('ash-back').hidden = true;
    if (artFrom && artFrom.isConnected) artFrom.focus();
    artFrom = null;
  }
  function artTap(e) {
    var b = e.target.closest('[data-art], [data-gift]');
    if (b) openArts(b.dataset.art || b.dataset.gift, b);
  }
  // Pause screen (v1.34.0, #2): the Short text switch and the artifact list.
  function renderPauseExtras() {
    var on = shortOn(), b = $('pz-short');
    $('pz-perks').hidden = !(S && Mt.treeOpen(lvRead()));   // v1.74.0
    b.setAttribute('aria-pressed', String(on));
    b.textContent = 'Short text: ' + (on ? 'on' : 'off');
    var ib = $('pz-icons'); ib.setAttribute('aria-pressed', String(iconsOn())); ib.textContent = 'Icon text: ' + (iconsOn() ? 'on' : 'off');   // v1.137.0
    $('pz-arts').hidden = !(S && (S.arts || []).length);
    $('pz-alist').innerHTML = S ? artItems(S) : '';
    $('pz-gifts').hidden = !(S && (S.gifts || []).length);   // v1.63.0 Trail Gifts
    $('pz-glist').innerHTML = S ? giftItems(S) : '';
    var ql = S ? D.questList(S) : [];   // v1.39.0 quests: open, done, failed
    $('pz-quests').hidden = !ql.length;
    $('pz-qlist').innerHTML = ql.map(function (x) { return '<li class="q-' + x.state + '">' + ic('quest') + '<span><b>' + esc(x.q.name) + '</b> <small>' + (x.state === 'open' ? 'Quest ' + x.n + '/' + x.of : x.state === 'done' ? 'Quest done' : 'Quest failed') + '</small><br>' + bH(x.q.goal) + '</span></li>'; }).join('');   // v1.137.1 icon line
  }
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
    var run = !!(from && from.id === 'pz-perks' && S), st = metaRead();
    var cls = run ? S.cls : clsPick(), w = run ? S.weapon : wpPick(), own = run ? (S.perkOwn || st.own) : Mt.activeOwn(st);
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
    if (T) return;
    if (why || (fight && rr)) { var m = why || 'Finish the re-roll first.'; if (fight) say(m); else toast(m); shake(document.querySelector(fight ? '#me-herb' : '#map-bag .herb')); return; }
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
    var s = cur(); if (!s || T || s.phase !== 'fight') return;
    var el = document.querySelector('#me-kbelt [data-item="' + id + '"]');
    if (rr) { say('Finish the re-roll first.'); shake(el); return; }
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
    var t = m.types[n], s = S;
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
      lastMe = [s.hp, s.maxHp];
      $('me-fx').innerHTML = statusChips(s);
      xpBar(s, 'me-xp');   // v1.86.0
      // v1.75.0 the kit row: the bag (every artifact and gift) | the items you tap in a fight | the belt (Herbs).
      $('me-belt').hidden = !!T;
      if (!T) {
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
    if (!D.enter(S, n)) return;
    mapSel = -1;
    sel = -1;
    save();
    if (S.phase === 'over') { finish(); return; }   // a run that ended on entering (guard)
    render();
    if (S.phase === 'fight') turnHello(true);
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
      (T ? '' : ' <button type="button" class="btn lb-go" data-lib="' + (id === 'guard' ? 's:Guard' : id === 'crown' ? 't:crown' : 'r:' + id) + '">Library</button>');   // v1.107.1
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

  // ---- fight ----
  var INTENT_IC = { hit: 'bite', guard: 'guard', rage: 'up', heal: 'heart', hex: 'hex', call: 'up', fester: 'hex' };
  // ---- foe dice (curse and summon dice): the "On you" strip, its tip, clearing (tap or drop a die on one) ----
  var fdTipJ = -1, kFdJ = -1, sdSel = false;   // sdSel: the Sentry Die is lifted
  var FD_IC = {
    ves: '<path d="M6 1.5 C3 5 2.5 7 2.5 8 a3.5 3.5 0 0 0 7 0 C9.5 7 9 5 6 1.5 Z"/>',
    frost: '<path d="M6 1 V11 M1.7 3.5 L10.3 8.5 M1.7 8.5 L10.3 3.5"/>',
    rust: '<path d="M2 4 L5 2 L7 5 L10 3 M2 9 L5 7 L7 10 L10 8"/>',
    web: '<path d="M6 1 V11 M1 6 H11 M2.5 2.5 L9.5 9.5 M9.5 2.5 L2.5 9.5"/><circle cx="6" cy="6" r="2.6"/>',
    ooze: '<path d="M2 9 C2 5 4 3 6 3 C8 3 10 5 10 9 Z"/>',
    weight: '<path d="M3.5 4 H8.5 L10.5 10.5 H1.5 Z M5 4 a1 1 0 0 1 2 0"/>',
    splint: '<path d="M2.5 9.5 L9.5 2.5 M1.5 8.5 a1.2 1.2 0 1 0 2 2 M8.5 1.5 a1.2 1.2 0 1 1 2 2"/>',
    bomb: '<circle cx="5.5" cy="7.2" r="3.6"/><path d="M8 4.4 L9.6 2.6 M9.6 2.6 l1.2 .3 M9.6 2.6 l.2 -1.2"/>',
    face: '<circle cx="4" cy="5" r=".9" fill="currentColor"/><circle cx="8" cy="5" r=".9" fill="currentColor"/><path d="M3.8 8.3 q2.2 1.4 4.4 0"/>'
  };
  function fdList(s) { return (s && s.fight && s.fight.fd) || []; }
  function fdName(id) { return D.FDICE[id].name; }
  function fdEl(j) { return document.querySelector('#fdice [data-fd="' + j + '"]'); }
  function overFd(x, y) { var el = document.elementFromPoint(x, y), b = el && el.closest && el.closest('[data-fd]'); return b ? +b.dataset.fd : -1; }
  // Where a foe die came from (the move of this fight's foe that brings it), for the tip.
  function fdFrom(f, id) {
    var mv = D.FD_MOVES[f.foe], foe = D.FOES[f.foe];
    if (id === 'mote') return 'Waste Not: a die you left unused.';
    if (id === 'bomb') return 'Planted by the ' + foe.name + '.';
    for (var i in mv) if (mv[i].id === id) return 'From the ' + foe.name + '\u2019s ' + foe.moves[i].name + '.';
    return D.FDICE[id].k === 'summon' ? 'Called by the Goblin Bugler.' : 'From the Foe Dice threat.';
  }
  function fdTipHtml(s, o) {
    var x = D.FDICE[o.id], f = s.fight, mg = !!f.hands;
    var how = o.id === 'weight' ? (o.hit ? 'One more die: die \u2265 its number clears it. Lower: it drops by your die.' : 'The first die only chips it (by your die, 1 at least). A 2nd die can clear it.')
      : o.id === 'splint' ? 'Any one die clears it, but you roll 1 die fewer next turn.'
      : o.id === 'bomb' ? (o.damp ? 'A Damp Bomb: it never blows. Leave it, or clear it with a 1 to free its slot.' : 'Needs a die of exactly ' + o.v + '. It blows in ' + o.t + (o.t === 1 ? ' turn' : ' turns') + ' (end of your turn): ' + D.FDT.bombX * o.v + ', past your block.')
      : (x.k === 'summon' ? 'Kill it: drop a die \u2265 its number. Lower dice chip it down.' : 'Drop a die on it. Die \u2265 its number: gone. Lower: it drops by your die.');
    // v1.137.2 icon lines for what it does and how it clears (the long text for a screen reader and in the title)
    var hw = o.id === 'weight' ? (o.hit ? 'One more die: \u2265 its number clears it \u00b7 lower: it drops by your die' : 'First die only chips it (by your die, min 1) \u00b7 a 2nd die can clear it')
      : o.id === 'splint' ? 'Any die clears it \u00b7 next turn: roll 1 die fewer'
      : o.id === 'bomb' ? (o.damp ? 'Damp: never blows \u00b7 a 1 clears it (frees its slot)' : 'Only exactly ' + o.v + ' clears it \u00b7 blows in ' + o.t + ' {turns}: ' + D.FDT.bombX * o.v + ' {fist} past {shield}')
      : (x.k === 'summon' ? 'A die \u2265 its number kills it \u00b7 lower chips it' : 'A die \u2265 its number: gone \u00b7 lower: it drops by your die');
    return '<h3>' + esc(x.name) + ' ' + o.v + ' <small class="' + (x.k === 'summon' ? 's' : '') + '">' + (x.k === 'curse' ? 'Curse die' : x.k === 'bomb' ? 'Foe die' : 'Summon die') + ' \u00b7 d' + x.sz + '</small></h3>' +
      '<p class="fd-from">' + esc(fdFrom(f, o.id)) + '</p><p>' + (lH(wordsOf(x.text), x.text, { any: 1 }) || esc(x.text)) + '</p><p>' + (lH(hw, how) || esc(how)) + (mg ? ' The Magician: mark one zone to clear it before Play (its top die counts; that zone plays at half).' + (o.id === 'web' ? ' Cobweb locks one of your 10 dice instead.' : o.id === 'bomb' ? ' A Time Bomb: a die of exactly its number in that zone.' : o.id === 'splint' ? ' Bone Splinter locks a die next turn instead.' : '') : '') + '</p>' +
      '<p class="fd-from">It never re-rolls. ' + (x.k === 'summon' ? 'It falls with the foe.' : x.k === 'bomb' ? 'Gone at the end of the fight; it stays when a level 3 boss gets up.' : 'Gone at the end of the fight.') + (D.has(s, 'lancet') ? ' Lancet: your first die on a foe die each turn counts 2 more.' : '') + '</p>';
  }
  function renderFd() {
    var s = cur(), f = s && s.fight, list = fdList(s), w = $('fdwrap'), tip = $('fd-tip');
    if (!w) return;
    w.hidden = !list.length || !f;
    // v1.78.0: in the sticky dice row (above your dice, always in view); the Magician: above the hand.
    var home = f && f.hands ? $('hand') : $('trayrow');
    if (f && f.hands) { if (w.nextElementSibling !== home) home.parentNode.insertBefore(w, home); } else if (home.firstElementChild !== w) home.insertBefore(w, home.firstChild);
    $('trayrow').classList.toggle('has-fd', !w.hidden && !(f && f.hands));
    if (w.hidden) { tip.hidden = true; fdTipJ = -1; kFdJ = -1; return; }
    if (fdTipJ >= list.length) fdTipJ = -1;
    var lift = !f.hands && sel >= 0 ? sel : -1;
    $('fdice').innerHTML = '<small>On you</small>' + list.map(function (o, j) {
      var x = D.FDICE[o.id], lf = sdSel ? D.SD : lift, can = lf !== -2 && (sdSel || lift >= 0) && !D.cantFd(s, lf, j), kt = f.hands && f.kt && f.ktj === j && f.hn < 2;
      return '<button type="button" class="fdie ' + x.k + (o.damp ? ' damp' : '') + (fdTipJ === j || kFdJ === j || kt ? ' target' : '') + (can ? ' can' : '') + '" data-fd="' + j + '" aria-pressed="' + (fdTipJ === j || kFdJ === j || !!kt) + '" aria-label="' +
        esc(x.name + ' ' + o.v + ', ' + (x.k === 'curse' ? 'a curse die' : x.k === 'bomb' ? (o.damp ? 'a Damp Bomb, it never blows' : 'blows in ' + o.t) : 'a summon die') + '. ' + x.text + (can ? ' Tap to drop your ' + (sdSel ? s.fight.sd.v : s.fight.dice[lift].v) + ' on it.' : '')) + '">' +
        '<span class="ic" aria-hidden="true"><svg viewBox="0 0 12 12">' + FD_IC[x.k === 'summon' ? 'face' : o.id] + '</svg></span><b>' + o.v + '</b><span class="sz" aria-hidden="true">d' + x.sz + '</span>' +
        (o.id === 'bomb' ? '<span class="bt" aria-hidden="true">' + (o.damp ? '\u2013' : o.t) + '</span>' : '') + '</button>';
    }).join('');
    tip.hidden = fdTipJ < 0;
    if (fdTipJ >= 0) tip.innerHTML = fdTipHtml(s, list[fdTipJ]);
  }
  // A tap on foe die j: with a die lifted, drop it there; the Magician picks it, then a hand die; else its tip.
  function fdTap(j) {
    var s = cur(), f = s && s.fight;
    if (!f || T || PF.busy()) return;
    var o = f.fd && f.fd[j];
    if (!o) return;
    if (rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (sdSel) { fdPlace(D.SD, j); return; }   // the Sentry Die
    if (f.hands) {   // v1.82.0: with a zone marked to clear, a tap aims it at this foe die; else its tip
      if (f.kt && f.hn < 2 && f.ktj !== j) { D.kTrade(s, f.kt, j); save(); renderHand(); renderFd(); say('Zone ' + f.kt + ' clears the ' + fdName(o.id) + ' ' + o.v + ' now.'); return; }
      fdTipJ = fdTipJ === j ? -1 : j; renderFd();
      if (fdTipJ >= 0 && f.hn < 2 && !f.kt) say(fdName(o.id) + ' ' + o.v + ': tap Clear a foe die on a zone to go for it. That zone plays at half.');
      return;
    }
    if (sel >= 0) { fdPlace(sel, j); return; }
    fdTipJ = fdTipJ === j ? -1 : j;
    renderFd();
    if (fdTipJ >= 0) say(fdName(o.id) + ' ' + o.v + ': lift a die, then tap the foe die to clear it.');
  }
  // Die d onto foe die j.
  function fdPlace(d, j) {
    var s = cur(), f = s.fight, o = f.fd && f.fd[j], tile = fdEl(j);
    if (!o) return;
    var rect = tile && tile.getBoundingClientRect(), html = tile && tile.outerHTML, dv = d === D.SD ? f.sd && f.sd.v : f.dice[d] && f.dice[d].v;
    var r = D.fdHit(s, d, j);
    if (!r.ok) { say(r.msg, 'spot'); shake(tile); return; }
    sel = -1; sdSel = false; kMode = null; kFdJ = -1; fdTipJ = -1;
    var words = [], last = r.ev[r.ev.length - 1];
    r.ev.forEach(function (e) {
      if (e.k === 'lancet') words.push('Lancet: your ' + dv + ' counts ' + (dv + e.n) + '.');
      else if (e.k === 'fdclear') words.push((e.sd ? 'Sentry Die: ' : '') + fdName(e.id) + ' is gone.' + (e.id === 'bomb' ? ' Defused.' : '') + (e.id === 'frost' ? ' Your die is back up.' : e.id === 'splint' ? ' You roll 1 die fewer next turn.' : ''));
      else if (e.k === 'fdblock') words.push('Clean Hands: ' + (s.fight.aura != null ? 'Aura +' : 'block +') + e.n + '.');
      else if (e.k === 'fdchip') words.push(fdName(e.id) + ' ' + e.from + ', your ' + e.n + ': it drops to ' + e.to + '.' + (e.id === 'weight' && e.from <= e.n ? ' One more die clears it.' : ''));
    });
    save();
    renderFight();
    if (last.k === 'fdclear') PF.fdGone(rect, html);
    else PF.fdTick(fdEl(j), e2t(last), 'fdtag', 0);
    if (s.fight && s.fight.hands) renderHand();
    var left = !s.fight.hands && s.fight.dice.some(function (x, i) { return x.on < 0 && (s.gear.some(function (g, k) { return !D.why(s, i, k); }) || (fdList(s).length && !D.cantFd(s, i, 0))); });
    say(words.join(' ') + (s.fight.hands || left ? '' : ' Nothing else fits: End turn.'));
  }
  function e2t(e) { return e.from + ' \u2192 ' + e.to; }
  // The foe turn's foe dice events: words, and a step each for the fight effects (dice-fx.js).
  function fdWords(e, foe, words, fx) {
    var nm = D.FDICE[e.id] ? fdName(e.id) : '';
    var at = function (fn) { fx.push(fn); };
    if (e.k === 'fdnew' && e.id === 'bomb') { words.push(e.damp ? 'A Damp Bomb (1) is on you: it never blows.' : 'A Time Bomb ' + e.n + ' is on you: it blows in ' + e.t + ' turns. Clear it with an exact ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), 'New', 'fdtag', 0); }); }
    else if (e.k === 'fdnew') { words.push((D.FDICE[e.id].k === 'summon' ? 'A ' + nm + ' ' + e.n + ' joins the fight.' : 'A ' + nm + ' ' + e.n + ' is on you.')); at(function () { PF.fdTick(fdEl(e.j), 'New', 'fdtag', 0); }); }
    else if (e.k === 'fdup') words.push('No room for the ' + fdName(e.from) + ': your ' + nm + ' goes up to ' + e.n + '.');
    else if (e.k === 'fdfull') words.push('No room for the ' + nm + '.');
    else if (e.k === 'fdstop') words.push((e.by === 'clean' ? 'Clean Hands' : 'Catch Knot') + ': no ' + nm + '.');
    else if (e.k === 'fdtick' && e.id === 'ves') { words.push('Vesicle: \u2212' + e.n + ' health.'); at(function () { PF.fdTick(fdEl(e.j), '\u22121', 'hurt small', 0); hitMe(e.n, 120); }); }
    else if (e.k === 'fdtick' && e.id === 'leech') { words.push('Leech: ' + foe + ' heals ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), '+' + e.n, 'heal small', 0); if (e.n) floatText($('foe-art'), '+' + e.n, 'heal', 120); }); }
    else if (e.k === 'fdtick' && e.id === 'imp') { words.push('Gravel Imp: ' + foe + ' Guard +' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), '+' + e.n + ' guard', 'fdtag', 0); }); }
    else if (e.k === 'fdsplit') { words.push('The Ooze splits: two ' + e.n + 's.'); at(function () { PF.fdTick(fdEl(e.j), 'Split', 'fdtag', 0); }); }
    else if (e.k === 'fdgrow') { words.push('Skull Pup grows to ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), '+1', 'fdtag', 0); }); }
    else if (e.k === 'fdbite') {
      words.push(e.dodged ? nm + ' misses.' : nm + ' bites ' + (e.n + e.blocked) + ': ' + (e.blocked ? 'you block ' + e.blocked + (e.n ? ', you lose ' + e.n + '.' : '.') : 'you lose ' + e.n + '.'));
      var hs = function () { if (e.blocked) blockMe(e.blocked, 0); if (e.n) hitMe(e.n, e.blocked ? 300 : 0); };
      if (!e.dodged) at(hs);
    }
    else if (e.k === 'fdcall') words.push('The Goblin Bugler calls a ' + fdName(e.call) + '.');
    else if (e.k === 'fdfester') words.push(e.dice ? 'Fester: your curse dice +' + e.n + '.' : 'Fester: no curse die to grow.');
    else if (e.k === 'fdnorev') words.push('Nothing to bring back.');
    else if (e.k === 'fdcount') at(function () { PF.fdTick(fdEl(e.j), e.t + ' left', 'fdtag', 0); });
    else if (e.k === 'fdboom') { words.push('The Time Bomb ' + e.v + ' blows: \u2212' + e.n + ' health.'); at(function () { hitMe(e.n, 0); }); }
    else if (e.k === 'fdbombfull') words.push('No room for a 3rd bomb: ' + foe + ' Guard +' + e.n + '.');
    else if (e.k === 'fdtick' && e.id === 'mote') { words.push('Mote: ' + foe + ' Guard +' + e.n + (e.heal ? ', heals ' + e.heal : '') + '.'); at(function () { PF.fdTick(fdEl(e.j), '+1', 'fdtag', 0); }); }
    else if (e.k === 'fdrevive') { words.push(foe + ' brings back the ' + nm + ' ' + e.n + '.'); at(function () { PF.fdTick(fdEl(e.j), 'Back', 'fdtag', 0); }); }
  }


  // v1.166.0 the fight backdrop (fight-bg.js): the floor's place behind the foe row; built again only when the floor,
  // the boss look or the row's size changes (PCBack.paint keeps a key).
  function fightBg(s, foe) {
    if (!window.PCBack) return;
    var row = document.querySelector('#fight .foe');
    if (row && !row.clientWidth) { requestAnimationFrame(function () { if (row.clientWidth && cur() && cur().fight) fightBg(cur(), D.FOES[cur().fight.foe]); }); return; }   // drawn before the screen shows
    PCBack.paint(document.querySelector('#fight .foe'), T ? 1 : Math.max(1, Math.min(4, s.floor || 1)), { boss: !T && !!foe.boss, seed: s.floor || 1 });
  }
  // v1.168.2 fight fit (offline-apps-design/pip-layout): the fight never scrolls the page. Too tall: 1 tighter cards,
  // 2 card rows (the slot left, the name and words right; CSS only, the same card), 3 a tighter head (You and your bar on one line, smaller hint). Only steps up within a fight; a resize or leaving the fight starts at 0.
  var fitLv = 0;
  function fitSet(n) {
    if (n === fitLv) return;
    fitLv = n;
    for (var k = 1; k <= 3; k++) dd.classList.toggle('fit' + k, n >= k);
  }
  function fitTall() { return document.documentElement.scrollHeight > window.innerHeight + 1; }
  function fitFight() {
    if (dd.dataset.screen !== 'fight' || dd.classList.contains('paused')) return;
    while (fitLv < 3 && fitTall()) fitSet(fitLv + 1);
  }
  // A hint or a card line that grows after a render (a long tip, a quest line) is caught here too.
  if (window.ResizeObserver) { var fitRO = new ResizeObserver(function () { fitFight(); }); fitRO.observe($('fight')); fitRO.observe($('trayrow')); }
  window.addEventListener('resize', function () { var s = cur(); if (s && s.fight && $('fight').classList.contains('on')) { fightBg(s, D.FOES[s.fight.foe]); fitSet(0); fitFight(); } });
  function renderFight() {
    var s = cur(), f = s.fight, foe = D.FOES[f.foe];
    var art = $('foe-art');
    PF.apply();
    if (art.dataset.foe !== f.foe) { art.dataset.foe = f.foe; art.setAttribute('aria-label', foe.name); if (window.DiceArt) DiceArt.foe(art, f.foe); }
    fightBg(s, foe);
    $('foe-name').textContent = foe.name;
    $('foe-marks').innerHTML = foeMarks(f);
    $('foe-where').innerHTML = T ? 'Practice' : foe.boss ? 'Boss' : f.elite ? '<span class="tag">Elite</span> Floor ' + s.floor : 'Floor ' + s.floor;
    art.classList.toggle('elite', !!f.elite);
    $('foe-hpbar').style.width = (100 * f.hp / f.max) + '%';
    $('foe-lag').style.width = (100 * f.hp / f.max) + '%';
    var cut = $('foe-cut'), dealt = f.turnHp - f.hp;
    cut.hidden = dealt <= 0;
    cut.style.left = (100 * f.hp / f.max) + '%';
    cut.style.width = (100 * Math.max(0, dealt) / f.max) + '%';
    $('foe-hp').innerHTML = '<b>' + f.hp + '</b> / ' + f.max + (dealt > 0 ? ' <span class="minus">\u2212' + dealt + '</span>' : '');
    // v1.75.0: the foe's block now (its Guard) is drawn on its bar with a shield + number by its health (the Guard
    // chip is gone; the shield mark by its name is the Guard trait: block back each turn).
    var fb = $('foe-blk'), fk = $('foe-bk');
    fb.hidden = fk.hidden = !(f.block > 0);
    if (f.block > 0) {
      fb.style.width = (100 * Math.min(f.block, f.hp) / f.max) + '%';
      fk.innerHTML = ic('shield') + f.block;
      fk.setAttribute('aria-label', 'Guard ' + f.block + ': your hits break it first');
      fk.title = 'Guard ' + f.block + ': your hits break it first';
    }
    trackFoe(s, f);
    $('foe-fx').innerHTML = (f.burn ? '<span' + lb('s:Burn') + ' class="fx-chip burn">Burn ' + f.burn + '</span>' : '') +
      (f.corrode ? '<span' + lb('s:Corrode') + ' class="fx-chip corrode" title="Corrode: +' + f.corrode + ' on every hit it takes, drops ' + D.CORRODE_FADE + ' a turn" aria-label="Corrode ' + f.corrode + ': each hit it takes deals ' + f.corrode + ' more">' + ic('corrode') + 'Corrode ' + f.corrode + '</span>' : '') +
      (f.fweak ? '<span' + lb('s:Dazed') + ' class="fx-chip fweak" title="Dazed ' + f.fweak + ': its hits deal ' + D.FOE_WEAK + '% less for ' + f.fweak + (f.fweak === 1 ? ' move' : ' moves') + '" aria-label="Foe Dazed ' + f.fweak + ': its hits deal ' + D.FOE_WEAK + '% less for ' + f.fweak + (f.fweak === 1 ? ' move' : ' moves') + '">' + ic('weak') + 'Dazed ' + f.fweak + ' <small>\u2212' + D.FOE_WEAK + '%</small></span>' : '') +   // v1.92.0 foe Weak: 30% a hit
      (f.drk ? (function () { var k = D.drinkSplit(f.drk.x); return '<span' + lb('s:drink') + ' class="fx-chip drink" title="Drink: your damage this turn splits" aria-label="Drink: ' + f.drk.x + ' damage so far splits: ' + k.back + ' back at you, it heals ' + k.heal + ', blocks ' + k.guard + ', ' + k.through + ' gets through. Each third ' + D.FDT.drinkCap + ' at most.">' + ic('heart') + 'Drink ' + f.drk.x + ' \u2192 ' + k.back + '/' + k.heal + '/' + k.guard + (k.through ? ' +' + k.through : '') + '</span>'; })() : '') +   // foe dice round 2
      (f.pin ? '<span' + lb('s:burr') + ' class="fx-chip fweak" title="Burr: its next attack hits once fewer" aria-label="Burr Arrow: its next attack hits once fewer">Burr</span>' : '') +
      (f.taunt ? '<span' + lb('s:Taunted') + ' class="fx-chip taunt" aria-label="Taunted: its next move is an attack">' + ic('taunt') + 'Taunted</span>' : '') +
      b3Chips(s, f) +
      (f.chill ? '<span' + lb('s:Chill') + ' class="fx-chip chill" title="Chill: each attack uses 1: a hit fewer, or 2 less" aria-label="Chill ' + f.chill + ' of ' + D.chillMax(s) + ': each of its attacks uses 1 and hits once fewer, or a single hit deals 2 less">' + ic('chill') + 'Chill ' + f.chill + '</span>' : '');
    var it = D.intent(f), iel = $('intent');
    iel.classList.toggle('calm', !!it.stun || it.k === 'guard');
    $('intent-ic').setAttribute('href', '#i-' + (it.stun ? 'net' : INTENT_IC[it.k]));
    var dg = f.dodge && it.k === 'hit' && !it.stun, nt = 'Next: ' + D.intentText(f) + (dg ? ' (you dodge it)' : ''), ns = D.intentShort(f);
    var nh = ns && lH('Next: ' + ns + (dg ? ' ({dodge})' : ''), nt);   // v1.137.2 icon line ('Next: 3 {fist} ×2'); a tap says it long
    if (nh) $('intent-t').innerHTML = nh; else $('intent-t').textContent = nt;
    iel.dataset.long = nh ? nt : '';
    var spy = !T && D.has(s, 'spyglass');
    $('intent-then').hidden = !spy;
    if (spy) $('intent-then').textContent = 'Spyglass, then: ' + D.intentAfterText(f);
    renderMe('fight');
    var tk = $('tut-key');   // v1.153.0 the icon key, in the practice fight only
    tk.hidden = !T || !iconsOn() || !window.DiceIcons;
    if (!tk.hidden && !tk.firstChild) tk.innerHTML = '<b>Card icons:</b> ' + [['v', 'your die'], ['fist', 'damage'], ['shield', 'block'], ['heart', 'health']].map(function (x) { return '<span class="tk">' + DiceIcons.html('{' + x[0] + '}') + ' ' + x[1] + '</span>'; }).join(' ');
    var kh = !!f.hands;   // v1.70.0 the Magician: the hand, not gear and a tray
    $('gear').hidden = kh; $('trayrow').hidden = kh; $('hand').hidden = !kh;
    // v1.153.0 the hint sits in the sticky dice row; the Magician has no dice row, so it goes above the hand.
    var mg = $('msg'), mh = kh ? $('hand') : $('trayrow');
    if (kh ? mg.nextElementSibling !== mh : mg.parentNode !== mh) { if (kh) mh.parentNode.insertBefore(mg, mh); else mh.insertBefore(mg, $('tray')); }
    if (kh) renderHand(); else { renderGear(); renderTray(); }
    renderFd();
    renderStatus(s);
    fitFight();
  }
  // The re-roll button and, in re-roll mode, End turn as "Roll N".
  function renderReroll() {
    var s = cur(), f = s.fight, b = $('reroll'), end = $('end'), step = T ? TUT[tutStep] : null;
    if (!f) return;
    // v1.33.0 All to Well (the Mage): shown while the well can take a die.
    $('allwell').hidden = !!T || s.cls !== 'mage' || !!rr || !D.canAllWell(s);
    if ((T && !tutRolled) || D.isArms(s)) { b.hidden = true; return; }   // v1.94.0 the Armsmaster: no re-roll
    b.hidden = false;
    b.classList.toggle('tut-on', !!(step && step.need === 'reroll' && !rr));
    if (rr) {
      b.innerHTML = 'Cancel';
      b.disabled = false;
      end.textContent = rr.length ? 'Roll ' + rr.length : 'Pick dice';
      end.disabled = !rr.length;
      end.classList.toggle('tut-on', !!(step && step.need === 'reroll' && rr.length === 2));
    } else {
      var rn = f.rrLeft + (f.trr || 0);   // v1.29.0: + the tree's Lucky Roll
      b.innerHTML = ic('reroll') + 'Re-roll <b>' + rn + '</b>';
      b.disabled = !D.canReroll(s);
      b.setAttribute('aria-label', 'Re-roll dice, ' + rn + ' left this fight');
      end.disabled = false;
      if (!T) end.classList.toggle('tut-on', !D.canAct(s));   // v1.30.1: nothing else to do: End turn is lit
    }
  }

  // v1.108.0 the Armsmaster's paged board: one page a box (Swords, Bows, Shields, Spells), its 4 forms 2 x 2. A big Left and
  // Right (wrap) and a strip of 4 tabs (tap to jump) change the page; it only changes what you see. A new turn stays on the
  // page; a placed value goes on to the next page that still has a move (armsNext). Reduced motion: the page changes at once.
  var ARMS_PG = ['Swords', 'Bows', 'Shields', 'Spells'];
  var armsPage = 0, armsPageF = null, armsSlide = 0;
  function armsCur(s) { if (armsPageF !== s.fight) { armsPageF = s.fight; armsPage = 0; } return armsPage; }
  // A page with a move this turn: its box has no value yet and a value left fits one of its forms.
  function armsLive(s, bx) {
    if (D.armsBoxUsed(s, bx)) return false;
    return D.armsForms(s, bx).some(function (c) { return s.fight.dice.some(function (x, i) { return x.on < 0 && !D.why(s, i, c); }); });
  }
  function armsNext(s) {
    for (var k = 1; k < 4; k++) { var bx = (armsPage + k) % 4; if (armsLive(s, bx)) return bx; }
    return armsPage;
  }
  function armsGo(bx, dir) {
    var s = cur(); if (!s || !s.fight) return;
    armsCur(s);
    bx = (bx + 4) % 4;
    if (bx === armsPage) return;
    armsSlide = still() ? 0 : dir || (bx > armsPage ? 1 : -1);
    armsPage = bx;
    renderGear();
    armsSlide = 0;
    var lv = $('apage-live'); if (lv) lv.textContent = armsTitle(s, bx);
  }
  function armsAuto(s) {
    var nx = armsNext(s), f = s.fight, at = armsPage;
    if (nx === at) return;
    if (still()) { armsGo(nx, 1); return; }
    setTimeout(function () { if (S === s && s.fight === f && s.phase === 'fight' && armsPage === at) armsGo(nx, 1); }, Math.round(420 * PF.k()));
  }
  function armsTitle(s, bx) { return ARMS_PG[bx] + ', page ' + (bx + 1) + ' of 4, ' + (4 - D.armsLeft(s, bx)) + ' of 4 used'; }
  // The bar (big Left, the page name, big Right) and the strip (each page: the value placed there this turn, its cycle dots).
  function armsHead(s) {
    var f = s.fight, pg = armsPage, l = (pg + 3) % 4, r = (pg + 1) % 4, k = D.cardCls(s.gear[D.armsForms(s, pg)[0]].id);
    var bic = function (bx) { var g = s.gear[D.armsForms(s, bx)[0]]; return ic(D.card(g).icon, D.cardCls(g.id)); };
    var h = '<div class="apbar"><button type="button" class="abig l" data-ap="' + l + '" data-ad="-1" aria-label="' + esc('Left: the ' + ARMS_PG[l] + ' page') + '"><span class="ar" aria-hidden="true">\u2039</span>' + D.ARMS_BOXN[l] + '</button>' +
      '<div class="aptitle k-' + k + '"><b>' + bic(pg) + ARMS_PG[pg] + '</b><small>Page ' + (pg + 1) + '/4 \u00b7 ' + (4 - D.armsLeft(s, pg)) + ' of 4 used</small></div>' +
      '<button type="button" class="abig r" data-ap="' + r + '" data-ad="1" aria-label="' + esc('Right: the ' + ARMS_PG[r] + ' page') + '">' + D.ARMS_BOXN[r] + '<span class="ar" aria-hidden="true">\u203a</span></button></div><div class="astrip">';
    for (var bx = 0; bx < 4; bx++) {
      var fs = D.armsForms(s, bx), on = null;
      f.dice.forEach(function (x) { if (x.on >= 0 && fs.indexOf(x.on) >= 0) on = x; });
      var pips = fs.map(function (c) { return '<i' + (D.armsUsed(s, c) ? ' class="used"' : '') + '></i>'; }).join(''), nu = 4 - D.armsLeft(s, bx);
      h += '<button type="button" class="atab' + (bx === pg ? ' on' : '') + (on ? ' full' : '') + '" data-ap="' + bx + '"' + (bx === pg ? ' aria-current="page"' : '') +
        ' aria-label="' + esc(ARMS_PG[bx] + ' page: ' + (on ? 'a ' + on.v + ' placed this turn' : 'no value this turn') + ', ' + nu + ' of 4 used this cycle') + '">' +
        '<span class="tn">' + bic(bx) + D.ARMS_BOXN[bx] + '</span><span class="tv">' + (on ? '<span class="die' + triCls(s, on) + '">' + face(on.v, s, on) + '</span>' : '<i class="empty"></i>') + '</span>' +
        '<span class="apips" aria-hidden="true">' + pips + '</span></button>';
    }
    return h + '</div>';
  }
  function renderGear() {
    if (cur().fight && cur().fight.hands) return;   // v1.70.0 the Magician has no gear
    var s = cur(), f = s.fight, h = '', am = D.isArms(s);
    var step = T ? TUT[tutStep] : null;
    if (am) h = armsHead(s) + '<div class="apage' + (armsSlide ? ' sl' + (armsSlide > 0 ? 'r' : 'l') : '') + '">';
    (am ? D.armsForms(s, armsCur(s)) : D.gearOrder(s)).forEach(function (c) {
      var g = s.gear[c], cd = D.card(g, s), uses = f.uses[c] || 0, rest = D.coolLeft(f, c), spent = (cd.once && f.spent[c]) || uses >= cd.per || rest > 0;
      var on = null, ons = [];
      f.dice.forEach(function (x) { if (x.on === c) { on = x; ons.push(x); } });
      // v1.26.0: a thrown Long Sword is back in a few turns (back); the turn it is thrown it says what it did.
      var frozen = f.frozen === c, back = D.thrownLeft(f, c), thrown = back > 0, justThrown = thrown && back >= D.throwBack(s, c);
      var aUsed = am && !on && D.armsUsed(s, c), aBox = am && !on && !aUsed && D.armsBoxUsed(s, g.box);   // v1.94.0: used this cycle / the box has a value this turn (v1.108.0: not the form holding it)
      if (am) { spent = aUsed || aBox; cd = Object.assign({}, cd, { name: D.armsName(g), text: g.t && D.ARMS_UP[g.id] ? D.ARMS_UP[g.id][g.t - 1] : (D.ARMS_TEXT[g.id] || cd.text) + (g.t ? ' \u00b7 ' + D.temperLine(g.id, g.t) : '') }); }   // v1.134.0: a tempered form's own text
      var cls = 'eq k-' + cd.kind + ' ty-' + cd.types.join(' ty-') + (spent ? ' spent' : '') + (frozen ? ' frozen' : '') + (thrown ? ' thrown' : '') + (aUsed ? ' aused' : '');
      if (cd.name.length >= 11) cls += ' mk-r';   // v1.25.0: a long name puts its type mark under the need box
      // v1.26.0 Mage: a spell is cast with a tap (grey with the reason when you cannot).
      var noCast = cd.spell ? D.cantCast(s, c) : '';
      if (cd.spell) { cls += ' spell' + (noCast ? ' nomana' : ''); spent = false; }
      if (cd.well) cls += ' well';
      // v1.58.0 Druid: the Grove card (pips, its rest, the Owl) and the cards that hold a boost.
      var grv = cd.grove && f.grove != null, rl = grv ? D.restLeft(f) : 0, bo = f.boost && f.boost[c] > 0;
      if (grv) cls += ' grove' + (rl ? ' resting spent' : '') + (f.owl ? ' owlon spent' : '');
      if (bo) cls += ' boosted';
      // v1.153.0 a screen reader hears what the eye sees: fits / does not fit the lifted die (review rank 11)
      var nofit = sel >= 0 && D.why(s, sel, c), fitT = sel >= 0 ? (nofit ? ', does not fit the ' + f.dice[sel].v + ': ' + String(nofit).replace(/\.$/, '') : ', fits the ' + f.dice[sel].v) : '';
      if (sel >= 0) cls += nofit ? ' nofit' : ' target';
      var pv = sel >= 0 && !T ? D.preview(s, sel, c) : cd.spell && !noCast && sel < 0 ? D.castPreview(s, c) : '';
      // v1.75.0 Shift Step: say which of its two it does now.
      if (g.id === 'shiftstep' && sel >= 0 && !T && f.grove != null && !D.why(s, sel, c)) pv = D.restLeft(f) ? 'Ends the rest: the Grove opens now' : 'Grove +' + (4 + cd.add);
      if (cd.spell && pv === cd.text) pv = '';   // only when it says more than the card (Weak, Blood Price, a kill...)
      if (step && step.card === g.id && tutRolled) cls += ' tut-on';
      var slot;
      if (g.id === 'cleaver' || g.id === 'split') {
        var kids = f.dice.filter(function (x) { return x.from != null && on && f.dice[x.from] === on; });
        slot = '<div class="slot two">' + (kids.length ? kids.map(function (x) { return '<span class="v">' + x.v + '</span>'; }).join('') : '<span>?</span><span>?</span>') + '</div>';
      } else if (cd.many) {
        // Long Bow (v1.24.0; v1.25.0: up to cd.per dice) make one shot; one empty box for the next while there is room.
        slot = '<div class="slot two many">' + ons.map(function (x) { return '<span class="v">' + x.v + '</span>'; }).join('') + (ons.length < cd.per ? '<span>' + (ons.length ? '+?' : '?') + '</span>' : '') + '</div>';
        if (ons.length) on = ons[0];
      } else if (cd.two) {
        // Volley: 2 dice.
        slot = '<div class="slot two">' + [0, 1].map(function (k) { return ons[k] ? '<span class="v">' + ons[k].v + '</span>' : '<span>' + (k ? '+?' : '?') + '</span>'; }).join('') + '</div>';
        if (ons.length) on = ons[0];
      } else if (cd.well) {
        // The well (v1.30.0: the Mage's card 1): the mana you have now.
        slot = '<div class="slot mana"><span class="mana-n">' + ic('mana') + '<b>' + f.mana + '</b><small>/' + D.manaMax(f) + '</small></span></div>';
      } else if (grv) {
        // v1.58.0 the Grove: the dice in it this turn, then its pips (out of the need) or its rest / the Owl.
        var gn = D.groveNeed(s), gp = Math.min(gn, f.grove), gfl = groveFull && groveFull.c === c ? groveFull : null;
        slot = '<div class="slot grove-s"><span class="gdice">' + [0, 1].concat(cd.per > 2 ? [2] : []).map(function (k) { return ons[k] ? '<span class="v">' + ons[k].v + '</span>' : '<span>?</span>'; }).join('') + '</span>' +
          '<span class="gbar" role="img" aria-label="' + esc(gfl ? 'Full: ' + gfl.n + ' of ' + gfl.need + ' pips' : f.owl ? 'You are the Owl' : rl ? 'Resting' : gp + ' of ' + gn + ' pips') + '"><i style="width:' + Math.round(100 * (gfl || f.owl ? 1 : gp / gn)) + '%"></i></span>' +
          '<span class="gnum">' + (gfl ? '<b>' + gfl.n + '</b>/' + gfl.need : f.owl ? 'Owl' : rl ? 'Rests ' + rl : '<b>' + f.grove + '</b>/' + gn) + '</span></div>';
        if (ons.length) on = ons[0];
      } else if (cd.spell) slot = '';
      else if (cd.duo) {
        // v1.33.0 two-dice cards: the 1st die waits in the left box (tap the card to take it back), the 2nd box waits for its partner.
        var wd = D.waiting(f, c);
        slot = '<div class="slot two duo">' + (wd >= 0 ? '<span class="v wait">' + f.dice[wd].v + '</span><span>+?</span>' : uses ? '<span>\u2713</span><span>\u2713</span>' : '<span>?</span><span>?</span>') + '</div>';
        if (wd >= 0) cls += ' waiting';
        on = null;
      }
      else slot = on ? '<div class="slot full"><span class="die' + triCls(s, on) + '" aria-hidden="true">' + face(on.v, s, on) + '</span></div>' : '<div class="slot"></div>';
      // v1.32.1 Quick Return: the throw turn is a leap (a quarter of each hit, block does not help).
      var text = justThrown ? bH(f.leap ? 'Thrown. Leap: each hit this turn deals \u00bc (round up), block does not help.' : 'Thrown. You dodge every hit this turn.') : wH(cd.text, on && !cd.well ? on.v : null) || esc(brief(cd.text)).replace(/\{v\}/g, on && !cd.well ? '<b>' + on.v + '</b>' : 'X');   // v1.137.0 Icon text
      var body = '<p>' + text + '</p>';
      // v1.33.0 split cards: two short lines; the line the lifted (or placed) die picks is lit.
      if (cd.lines) {
        var lv0 = sel >= 0 && f.dice[sel] ? f.dice[sel].v : on ? on.v : 0, pick = lv0 ? D.splitLine(g.id, lv0) : -1;
        // v1.35.0 (#6): Short text: only one line (the lit one, or the first).
        var one = shortOn() ? (pick >= 0 ? pick : 0) : -1;
        body = '<ul class="mq split' + (one >= 0 ? ' one' : '') + '" aria-hidden="true">' + cd.lines.map(function (t, i) { if (one >= 0 && i !== one) return ''; return '<li' + (i === pick ? ' class="on"' : '') + '><span>' + (wH(t, lv0 && i === pick ? lv0 : null) || esc(t).replace(/\{v\}/g, lv0 && i === pick ? '<b>' + lv0 + '</b>' : 'X')) + '</span></li>'; }).join('') + '</ul>';
      }
      if (g.id === 'magic') body = magicRows(cd, sel >= 0 && f.dice[sel] ? f.dice[sel].v : on ? on.v : 0);
      if (g.id === 'shiftstep' && f.grove != null && !spent) body = shiftRows(f, cd);
      body += qLine(s, g);   // v1.39.0 quest line, weapon mod
      if (am && !aUsed && !aBox && D.armsLeft(s, g.box) === 1) body += '<span class="afin">Finale +' + D.ARMS.finale + '</span>';   // v1.108.0 the last form of the cycle
      // v1.75.0 Ripe Grove / Early Owl: a small tag on the Grove card, the die x2 ready or used this fight.
      var x2 = grv && D.groveX2(s);
      if (x2) { var x2u = !!f.ripeUsed || (x2 === 'first' && f.gdAll > 0); body += '<span class="qline x2' + (x2u ? ' used' : '') + '" aria-label="' + (x2 === 'ripe' ? 'Ripe Grove' : 'First Grove die') + ' counts double: ' + (x2u ? 'used this fight' : 'ready') + '">\u00d72 ' + (x2u ? 'used' : 'ready') + '</span>'; }
      // v1.166.0 (F8) a bow's hidden extras for its next shot ('+4 this shot': Opening Shot +2, Nock +2), while no die is lifted.
      var bx = sel < 0 && !T && !spent ? D.bowParts(s, c) : null;
      if (bx && bx.add) { var bxw = bx.parts.map(function (p) { return p[0] + ' ' + (p[1] < 0 ? '\u2212' : '+') + Math.abs(p[1]); }).join(', '), bxo = bx.parts.some(function (p) { return p[2]; });
        body += '<span class="qline bowx" title="' + esc(bxw) + '" aria-label="Next shot ' + (bx.add < 0 ? '\u2212' : '+') + Math.abs(bx.add) + ': ' + esc(bxw) + '">' + (bx.add < 0 ? '\u2212' : '+') + Math.abs(bx.add) + (shortOn() ? '' : bxo ? ' this shot' : ' each shot') + '</span>'; }
      if (bo) body += '<span class="bline">' + ic(D.CARDS[s.weapon].icon, 'druid') + esc(D.weapon(s.weapon).name + ' boost' + (f.boost[c] > 1 ? ' \u00d7' + f.boost[c] : '')) + '</span>';
      var noFire = g.id === 'fan' && !(f.burn > 0);   // v1.39.0 Ember Fan: only while the foe burns
      if (noFire) cls += ' nofire';
      if (shortOn()) cls += ' srow';   // v1.39.0: Short text: a compact row (die slot + need badge left, name + text right)
      var usesT = cd.well || g.id === 'fan' ? (uses ? uses + (uses === 1 ? ' die' : ' dice') + ' this turn' : 'takes any number of dice') : cd.spell ? (noCast ? '' : cd.per === 1 ? 'tap to cast, once a turn' : cd.per < 99 ? uses + ' of ' + cd.per + ' this turn' : 'tap to cast') : cd.cool ? (rest ? '' : cd.duo && D.waiting(f, c) >= 0 ? 'tap to take back' : (cd.duo ? '2 dice, then rests ' : 'then rests ') + cd.rest + (cd.rest === 1 ? ' turn' : ' turns')) : cd.once ? (f.spent[c] ? 'used this fight' : 'once a fight') : cd.many ? (uses ? uses + (uses === 1 ? ' die' : ' dice') + ' in this shot' : 'takes 1 to ' + cd.per + ' dice') : cd.two ? uses + ' of 2 dice this turn' : cd.duo ? (D.waiting(f, c) >= 0 ? 'tap to take back' : '2 dice, once a turn') : cd.per > 1 ? uses + ' of ' + cd.per + ' this turn' : '';
      if (am) usesT = aUsed && !on ? '\u2713 used this cycle' : aBox && !on ? 'box used this turn' : '';
      var tagT = noFire ? '<span class="tagline nocast">Needs burn</span>' : cd.spell && noCast ? '<span class="tagline nocast">' + esc(noCast.replace(cd.name + ' ', '').replace(/^is /, '')) + '</span>' : thrown ? '<span class="tagline">' + (am ? 'Thrown: back on reset' : back > D.THROW_BACK ? 'Thrown: gone this fight' : 'Back in ' + back) + '</span>' : rest ? '<span class="tagline rest">Ready in ' + rest + '</span>' : frozen ? '<span class="tagline">' + ic('freeze') + 'Frozen this turn</span>' : '';
      var need = D.needOf(s, c), box = cd.spell ? D.costBox(s, c) : cd.duo ? D.duoText(cd.duo) : D.needText(need);
      var takes = cd.spell ? ', a spell, costs ' + box + (noCast ? ' (' + noCast + ')' : ', tap to cast') : cd.duo ? ', takes 2 dice: ' + D.duoWords(cd.duo) + (D.waiting(f, c) >= 0 ? ', a ' + f.dice[D.waiting(f, c)].v + ' waits, tap to take it back' : '') : ', takes ' + D.needText(need) + (cd.well ? ', mana ' + f.mana + ' of ' + D.manaMax(f) : '');
      h += '<button type="button" class="' + cls + '" data-c="' + c + '" aria-label="' + esc(cd.name + fitT + ' (' + D.typesText(g) + ')' + takes + ': ' + (g.id === 'magic' ? cd.text + ': ' + D.MAGIC.map(function (x) { return x.lo + ' to ' + x.hi + ' ' + x.name + ', ' + x.text.toLowerCase() + (cd.add ? ' +' + cd.add : ''); }).join('; ') : cd.text.replace(/\{v\}/g, 'the die') + D.cardExtra(s, g)) + (rest ? ', ready in ' + rest + (rest === 1 ? ' turn' : ' turns') : spent ? ', used' : '') + (frozen ? ', frozen this turn' : '') + (thrown ? ', thrown' + (back > D.THROW_BACK ? '' : ', back in ' + back + (back === 1 ? ' turn' : ' turns')) : '') + (pv ? ', ' + pv : '')) + '">' +
        (shortOn() ? shortCard(cd, g, box, slot, body + (pv ? '<span class="pv">' + esc(pv) + '</span>' : '') + tagT) :
        tyStrip(cd.types) + '<span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + esc(cd.name) + tyMark(cd.types) + '</b><span class="eq-r"><span class="need' + (cd.spell ? ' cost' : '') + '">' + box + '</span>' + tyMark(cd.types).replace('class="tym"', 'class="tym tym-r"') + '</span></span>' +
        slot + body + (pv ? '<span class="pv">' + esc(pv) + '</span>' : '') + tagT + (usesT ? '<span class="uses">' + usesT + '</span>' : '')) + '</button>';
    });
    if (am) h += '</div>';
    if (am) h += '<div class="eq k-def ty-def aguard" role="note" aria-label="' + esc('Tower Guard: every turn, block ' + D.ARMS.guard + ' and Thorns +' + D.ARMS.guardThorns + '. It takes no value.') + '">' +
      tyStrip(['def']) + '<span class="eq-h">' + ic('tower', 'guardian') + '<b>Tower Guard</b></span><p>Every turn: block ' + D.ARMS.guard + ', Thorns +' + D.ARMS.guardThorns + '</p><span class="uses">always on</span></div>';
    $('gear').innerHTML = h;
  }

  // v1.39.0 Short text: a fight card as a row. Left: the die slot with the need badge inside it (two-dice, Volley,
  // Cleaver and Long Bow slots: their boxes stacked on a slant, the badge over them; a placed die hides the badge;
  // the well keeps its mana box, a spell shows its cost badge alone). Right: icon + name, then the short text.
  function shortCard(cd, g, box, slot, rest) {
    var stack = slot.indexOf('slot two') >= 0, die = slot.indexOf('slot full') >= 0 || slot.indexOf('class="v') >= 0;
    // A two-dice card's badge keeps its first word ('7+ total' -> '7+'): it sits over the small stacked slots.
    var badge = cd.well ? '' : '<span class="sbadge"><span class="need' + (cd.spell ? ' cost' : '') + '">' + (cd.duo ? String(box).split(' ')[0] : box) + '</span></span>';
    return tyStrip(cd.types) + '<span class="s-left' + (stack ? ' stack' : '') + (die ? ' has-die' : '') + (slot ? '' : ' noslot') + '">' + slot + badge + '</span>' +
      '<span class="s-right"><span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + esc(cd.name) + tyMark(cd.types) + '</b></span>' + rest + '</span>';
  }
  // v1.39.0: a fight card's quest line (open: 'Quest 3/8', the goal in its long-press text and Pause; failed: greyed
  // 'Quest failed') and the weapon's mods ('Lit').
  function qLine(s, g) {
    var q = D.questOfGear(s, g.id), out = '';
    if (q) out += '<span class="qline' + (q.state === 'failed' ? ' failed' : '') + '"' + (q.state === 'open' ? ' data-q="' + q.q.id + '" data-n="' + q.n + '"' : '') + '>' + ic('quest') + esc(q.state === 'open' ? 'Quest ' + q.n + '/' + q.of : D.questLine(q)) + '</span>';
    if (g === s.gear[0] && D.locked(s, 0)) (s.wmod || []).forEach(function (m) { var w = D.WMODS[m]; if (w) out += '<span class="qline wmod">' + ic(w.icon) + esc(w.name) + '</span>'; });
    out += notchChip(g);
    return out;
  }
  // v1.62.0: a notched card's chip (its long-press text and the card text say what it does).
  function notchChip(g) {
    var n = g.n && D.NOTCHES[g.n];
    return n ? '<span class="qline notch' + (n.tw ? ' tw' : '') + '">' + ic(n.tw ? 'notch2' : 'notch') + esc(n.name) + '</span>' : '';
  }
  // v1.75.0 Shift Step does one of two things: its two lines, the one the Grove picks now lit (resting: end the rest;
  // open: add pips). Short text: the short lines.
  function shiftRows(f, cd) {
    var n = 4 + cd.add, pick = f.owl ? -1 : D.restLeft(f) ? 0 : 1;
    var ll = ['Grove resting: end the rest now', 'Grove open: add ' + n + ' to it'], ls = shortOn() ? ['Rest: end it', 'Open: +' + n] : ll;
    return '<ul class="mq split" aria-hidden="true">' + ls.map(function (t, i) { return '<li' + (i === pick ? ' class="on"' : '') + '><span>' + (wH(ll[i]) || esc(t)) + '</span></li>'; }).join('') + '</ul>';   // v1.137.1 icon line
  }
  // Magic Quiver (v1.23.0): one short row per arrow; the row the lifted (or placed) die picks is lit.
  function magicRows(cd, v) {
    var hit = v ? D.magicRow(v) : -1;
    return '<ul class="mq" aria-hidden="true">' + D.MAGIC.map(function (a, i) {
      var n = a.dmg == null ? 'half +' + ((a.plus || 0) + cd.add) : String(a.dmg + cd.add);
      var t = a.lo === 1 ? n + ', past Guard' : a.burn ? n + ', burn ' + a.burn : n + ', Corrode +' + a.corrode;
      return '<li' + (i === hit ? ' class="on"' : '') + '><span class="r">' + a.lo + '\u2013' + a.hi + '</span><span><b>' + esc(a.name.split(' ')[0]) + '</b>' + (wH(t) || esc(t)) + '</span></li>';   // v1.137.1 icon line
    }).join('') + '</ul>';
  }
  function renderTray(rolled) {
    if (cur().fight && cur().fight.hands) { renderHand(rolled); return; }   // v1.70.0
    var s = cur(), f = s.fight, items = [], tray = $('tray');
    var step = T ? TUT[tutStep] : null, endBtn = $('end');
    if (T && !tutRolled) {
      for (var g = 0; g < f.dice.length; g++) items.push('<span class="die-gap"></span>');
      tray.innerHTML = items.join('');
      endBtn.textContent = 'Roll';
      endBtn.classList.add('tut-on');
      renderReroll();
      return;
    }
    endBtn.textContent = 'End turn';
    endBtn.classList.toggle('tut-on', !!(step && step.need === 'end'));
    var gaps = [];
    f.dice.forEach(function (x, d) {
      if (x.on >= 0) { if (x.from == null) gaps.push(items.length); items.push('gap'); return; }
      var tut = step && (step.die === x.v && firstDie(f, step.die) === d || (rr && step.need === 'reroll' && x.v === 1));
      var marked = rr && rr.indexOf(d) >= 0;
      var pc = D.prismChoices(s, d);
      var db = '<button type="button" class="die' + triCls(s, x) + (d === sel ? ' lift' : '') + (marked ? ' mark' : '') + (tut ? ' tut-on' : '') + (x.aim ? ' aimed' : '') + (pc.length ? ' prism' : '') + (x.stuck ? ' stuck' : '') + (x.sly ? ' sly' : '') + (x.flip ? ' flip' : '') + '" data-d="' + d + '" aria-pressed="' + (d === sel || !!marked) + '" aria-label="' + (D.dieSides(s, x) === 4 && D.sides(s) !== 4 ? 'd4 ' : '') + 'Die ' + x.v + (x.sly ? ', set by the Sly Die' : '') + (x.flip ? ', turned over by the Flip Coin' : '') + (x.stuck ? ', ' + D.STUCK[x.stuck] + ' this turn' : '') + (x.aim ? ', aimed last turn: use it this turn' : '') + (pc.length ? '. Prism Quiver: lift it to make it ' + pc.join(', ') : '') + (marked ? ', to re-roll' : '') + (x.frost ? ', Hoarfrost: ' + x.frost + ' less' : '') + '">' + face(x.v, s, x) + (x.frost ? '<span class="fminus" aria-hidden="true">\u2212' + x.frost + '</span>' : '') + '</button>';
      // v1.25.0 Prism Quiver: a lifted aimed die opens 3 small numbers above it (1 down, its own, 1 up).
      if (pc.length && d === sel && !rr) db = '<span class="prism-wrap">' + db + '<span class="prism-pick" role="group" aria-label="Prism Quiver: pick its number">' +
        pc.map(function (v) { return '<button type="button" class="pv-b' + (v === x.v ? ' on' : '') + '" data-pv="' + v + '" aria-pressed="' + (v === x.v) + '" aria-label="Make it a ' + v + '">' + v + '</button>'; }).join('') + '</span></span>';
      items.push(db);
    });
    // Keep a gap for each used rolled die while the row has room; drop the rest.
    var max = Math.max(4, s.dice), out = [];
    var extra = items.length - max;
    items.forEach(function (it) {
      if (it === 'gap') { if (extra > 0) { extra--; return; } out.push('<span class="die-gap" aria-hidden="true"></span>'); }
      else out.push(it);
    });
    tray.innerHTML = aimSlot(s) + out.join('') + sdHtml(s);
    useRefresh(s);   // v1.69.0 / v1.75.0: the Sly Die and Flip Coin light up for a lifted die
    // Prism Quiver: keep the 3 numbers on screen (a die at the row's edge shifts them in).
    var pk = tray.querySelector('.prism-pick');
    if (pk) { var pr = pk.getBoundingClientRect(), vw = document.documentElement.clientWidth, sh = pr.left < 6 ? 6 - pr.left : pr.right > vw - 6 ? vw - 6 - pr.right : 0; if (sh) pk.style.setProperty('--px', Math.round(sh) + 'px'); }
    tray.classList.toggle('rolled', !!rolled && fxOn());
    tray.classList.toggle('rr', !!rr);
    renderReroll();
  }
  // Foe dice round 2: the Sentry Die, last in the row (a d4, hatched, a shield badge); foe dice only. Tap it, then a foe die.
  function sdHtml(s) {
    var f = s.fight, x = f && f.sd;
    if (T || !x) return '';
    if (x.on >= 0) return '<span class="die-gap" aria-hidden="true"></span>';
    var none = !fdList(s).length;
    if (none && sdSel) sdSel = false;
    return '<button type="button" class="die tri sentry' + (sdSel ? ' lift' : '') + (none ? ' dim' : '') + '" data-sd="1" aria-pressed="' + sdSel + '" aria-label="' +
      esc('Sentry Die ' + x.v + ', a d4: it only goes on foe dice.' + (none ? ' No foe dice now.' : ' Tap it, then a foe die.')) + '">' + triFace(x.v) +
      '<svg class="sbadge" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-shield"/></svg>' + (none ? '<span class="stag" aria-hidden="true">no foe dice</span>' : '') + '</button>';
  }
  function tapSd() {
    var s = cur(), f = s && s.fight;
    if (!f || !f.sd || rr) return;
    if (!fdList(s).length) { say('The Sentry Die only goes on foe dice. None are on you now.'); return; }
    sdSel = !sdSel; sel = -1; fdTipJ = -1;
    if (sdSel) say('Sentry Die ' + f.sd.v + ': tap a foe die to clear it.');
    renderGear(); renderTray(); renderFd();
  }
  // The Archer's Aim slot (v1.23.0): first in the tray. Holds the die kept for next turn.
  function aimSlot(s) {
    if (T || !D.cls(s.cls).aim) return '';
    var f = s.fight, can = sel >= 0 && !D.cantAim(s, sel), held = f.aimed && f.aimV != null;
    return '<button type="button" class="aimslot' + (held ? ' held' : '') + (can ? ' target' : sel >= 0 ? ' nofit' : '') + '" data-aim="1" aria-label="' +
      esc(held ? 'Aim: a ' + f.aimV + ' kept for next turn. Tap to take it back.' : 'Aim: keep one die for next turn. ' + (f.aimed ? 'Used this turn.' : 'Lift a die, then tap here.')) + '">' +
      (held ? '<span class="die sm" aria-hidden="true">' + pips(f.aimV) + '</span>' : ic('aim')) + '<small>' + (held ? 'next turn' : 'Aim') + '</small></button>';
  }
  // v1.75.0: redraw the kit row's middle (Sly Die, Flip Coin; v1.41.0 the Sly Die was a slot in the tray). Focus
  // on one of its buttons stays on it.
  function useRefresh(s) {
    var u = $('me-use'); if (!u || T) return;
    var ae = document.activeElement, k = ae && u.contains(ae) ? (ae.dataset.sly ? '[data-sly]' : '[data-flip]') : '';
    u.innerHTML = useRow(s);
    if (k) { var nb = u.querySelector(k); if (nb) nb.focus(); }
  }
  // v1.63.0 Flip Coin (Trail Gift): lift a die and tap the coin's tag by your bag (v1.69.0; was a slot in the tray).
  function tapFlip() {
    var s = cur();
    if (rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (sel < 0) { say(D.cantFlip(s, 0) && /rests|used/.test(D.cantFlip(s, 0)) ? D.cantFlip(s, 0) : 'Flip Coin: lift a die, then tap the coin. It turns over: a 2 becomes a 5. Then the coin rests 1 turn.'); return; }
    var was = s.fight.dice[sel].v, why = D.cantFlip(s, sel);
    if (why) { say(why, 'spot'); shake(document.querySelector('#me-use .flipslot')); return; }
    D.flip(s, sel);
    save();
    renderGear(); renderTray();
    var v = s.fight.dice[sel].v, fit = s.gear.filter(function (g, c) { return !D.why(s, sel, c); }).length;
    say('Flip Coin: the ' + was + ' is now a ' + v + '. ' + (fit ? 'Tap a card that fits: it lights up.' : 'No card takes a ' + v + ' now.'));
  }
  function tapSly() {
    var s = cur();
    if (rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (sel < 0) { say(s.fight.slyUsed ? 'Sly Die: used this fight.' : 'Sly Die: lift a die, then tap Sly. It turns to its top face. Once a fight.'); return; }
    var why = D.cantSly(s, sel);
    if (why) { say(why, 'spot'); shake(document.querySelector('.slyslot')); return; }
    D.sly(s, sel);
    save();
    renderGear(); renderTray();
    var v = s.fight.dice[sel].v, fit = s.gear.filter(function (g, c) { return !D.why(s, sel, c); }).length;
    say('Sly Die: now a ' + v + '. ' + (fit ? 'Tap a card that fits: it lights up.' : 'No card takes a ' + v + ' now.'));
  }
  function tapAim() {
    var s = cur();
    if (rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    if (sel >= 0) {
      var why = D.cantAim(s, sel);
      if (why) { say(why, 'spot'); shake(document.querySelector('.aimslot')); return; }
      var v = s.fight.dice[sel].v;
      D.aim(s, sel);
      sel = -1;
      save();
      renderGear(); renderTray();
      say('Aimed: the ' + v + ' waits for next turn. Use it then, or it is lost.');
      return;
    }
    if (s.fight.aimed && D.unaim(s)) { save(); renderGear(); renderTray(); say('Aim taken back. The die is in your tray.'); return; }
    say(s.fight.aimed ? 'You aimed a die this turn already.' : 'Aim: lift a die, then tap Aim. It comes back next turn with the same number. Once a turn.');
  }
  // ---- v1.82.0 the Magician 2: 10 d10 a turn, Zone A and Zone B of exactly 5 (D.kPlace, D.kSwap, D.kTrade, D.playHand). ----
  // kAim: the zone a tapped die goes to; kSel: a placed die picked to swap (-1: none); kMode: null, or 'magic' / 'sly' /
  // 'flip' (the next die tapped gets it); kPick: the die picked for the Magic die. The dice are drawn as d10s (DiceLib.D10).
  var kMode = null, kSel = -1, kPick = -1, kAim = 'A', kDrag = null, kDragged = false;
  function kDie(s, x, d, live) {
    var lock = x.lock ? D.LOCK[x.lock] : '';
    var tgt = live && kMode && (kMode === 'magic' ? !D.cantMagic(s, d) : kMode === 'sly' ? !D.cantSly(s, d) : !D.cantFlip(s, d));
    var al = 'A ' + x.v + (lock ? ', locked by ' + lock + ': it never re-rolls' : '') + (x.magic ? ', a Magic die' : '') + (x.z ? ', in Zone ' + x.z : ', not placed') +
      (!live ? '' : kMode ? '. Tap to use ' + kMode : d === kSel ? '. Picked: tap a die somewhere else to swap, or tap it again to take it out' : x.z ? '. Tap to pick it' : '. Tap to put it in Zone ' + kAim);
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
    if (!live) { kMode = null; kSel = -1; kPick = -1; }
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
    pk2.hidden = !(live && kMode === 'magic' && kPick >= 0);
    pk2.innerHTML = pk2.hidden ? '' : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<button type="button" data-kv="' + v + '" aria-label="Make it a ' + v + '">' + v + '</button>'; }).join('');
    var why = D.cantPlay(s);
    $('hand-pv').textContent = !live ? 'Tap End turn: the foe moves.' : why ? why + (fd.length ? ' One zone may clear a foe die: it plays at half.' : '') : 'Both zones hold 5: swap dice, or Play both.';
    var rb = $('hand-reroll'), rw = D.cantHandReroll(s), free = f.dice.filter(D.kFree).length;
    rb.innerHTML = ic('reroll') + 'Re-roll ' + (live ? free : '');
    rb.disabled = !live || !!rw;
    rb.setAttribute('aria-label', rw || 'Re-roll the ' + free + ' dice not placed');
    var mg = $('hand-magic'), ml = D.magicLeft(s);
    mg.hidden = !D.wperk(s, 'kWild') && !f.smag;   // v1.82.0 a Showman roll gives one too
    mg.textContent = 'Magic ' + ml; mg.disabled = !live || !ml; mg.classList.toggle('on', kMode === 'magic');
    var sl = $('hand-sly');
    sl.hidden = !D.has(s, 'sly'); sl.disabled = !live || !!f.slyUsed; sl.classList.toggle('on', kMode === 'sly');
    var fl = $('hand-flip');
    fl.hidden = !D.hasGift(s, 'flip'); fl.disabled = !live || (f.flipT != null && f.turn - f.flipT <= D.FLIP_REST); fl.classList.toggle('on', kMode === 'flip');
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
    if (kMode === 'magic') {
      var mw = D.cantMagic(s, d);
      if (mw) { say(mw, 'spot'); return; }
      kPick = d; renderHand(); say('Magic die: pick its number.'); return;
    }
    if (kMode === 'sly' || kMode === 'flip') {
      var was = x.v, w = kMode === 'sly' ? D.cantSly(s, d) : D.cantFlip(s, d);
      if (w) { say(w, 'spot'); return; }
      if (kMode === 'sly') D.sly(s, d); else D.flip(s, d);
      var nm = kMode === 'sly' ? 'Sly Die' : 'Flip Coin';
      kMode = null; save(); renderHand();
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
    kMode = null; kPick = -1;
    save(); renderHand();
    say('Magic die: a ' + v + '. ' + kSay(s));
  }
  function handMode(m) {
    var s = cur();
    if (!s.fight || s.fight.hn >= 2) return;
    kMode = kMode === m ? null : m; kPick = -1; kSel = -1; fdTipJ = -1; renderFd();
    renderHand();
    if (kMode) say(m === 'magic' ? 'Magic die: tap a die, then pick its number. It never re-rolls.' : m === 'sly' ? 'Sly Die: tap a die to turn it to 10. Once a fight.' : 'Flip Coin: tap a die to turn it over (11 minus it). Then it rests a turn.');
  }
  function handReroll() {
    var s = cur(), out = D.handReroll(s);
    kMode = null; kPick = -1; kSel = -1;
    if (!out) { say(D.cantHandReroll(s) || 'No re-roll.', 'spot'); return; }
    save(); renderFight();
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
    kMode = null; kPick = -1; kSel = -1;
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
    var big = r.hands.filter(function (h) { return KBANNER[h.id]; }).pop();
    if (r.ev.some(function (e) { return e.k === 'won'; })) { if (big && window.PF) PF.banner(big.name + '!', 0); won(); return; }
    if (s.phase === 'over') { finish(); return; }
    save();
    renderFight();
    if (big && window.PF) PF.banner(big.name + '!', 40);
    else if (shows.length && window.PF) PF.banner('Showman: ' + D.showText(D.SHOW.filter(function (x) { return x.id === shows[0].id; })[0]), 40);   // v1.82.0 the stamp
    if (quests.length) toast(quests.map(function (q) { return q.msg; }).join(' '), qToast(quests));
    post(s, b0, hits, heals, 120);
    if (blk) blockMe(blk, 120);
    say(words.join(' ') + ' End turn: the foe moves.');
  }
  // Drag a die (pointer): drop it on a zone to place it, on the dice not placed to take it out, on a die elsewhere to swap.
  function kDragStart(e) {
    var el = e.target.closest('.kdie');
    if (!el || el.disabled || kMode || e.button > 0) return;
    kDrag = { d: +el.dataset.kd, x: e.clientX, y: e.clientY, el: el, ghost: null };
  }
  function kDragMove(e) {
    if (!kDrag) return;
    if (!kDrag.ghost && Math.abs(e.clientX - kDrag.x) + Math.abs(e.clientY - kDrag.y) < 10) return;
    if (!kDrag.ghost) {
      var r = kDrag.el.getBoundingClientRect(), g = kDrag.el.cloneNode(true);
      g.classList.add('kghost'); g.removeAttribute('data-kd'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
      document.body.appendChild(g); kDrag.ghost = g; kDrag.el.classList.add('kgone');
    }
    kDrag.ghost.style.left = (e.clientX - kDrag.ghost.offsetWidth / 2) + 'px'; kDrag.ghost.style.top = (e.clientY - kDrag.ghost.offsetHeight / 2) + 'px';
    var t = document.elementFromPoint(e.clientX, e.clientY), zn = t && t.closest('.kzone');
    ['A', 'B'].forEach(function (z) { $('kz-' + z).classList.toggle('over', !!zn && zn.dataset.z === z); });
  }
  function kDragEnd(e) {
    var g = kDrag; kDrag = null;
    if (!g || !g.ghost) return;
    g.ghost.remove(); g.el.classList.remove('kgone');
    ['A', 'B'].forEach(function (z) { $('kz-' + z).classList.remove('over'); });
    kDragged = true; setTimeout(function () { kDragged = false; }, 0);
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
  function turnHello(first) {
    var s = cur(), f = s.fight;
    if (T) return;
    var n = f.dice.length;
    if (first && D.hasTrait(f, 'swift')) {
      // v1.91.1 Swift (issue #16): half your dice this turn (was: the foe moved first).
      if (window.PF) PF.banner('Swift: half dice this turn', 40);
      say('Swift: half dice this turn. ' + foeName(f.foe) + ' is fast: ' + (f.hands ? 'half of your 10 dice are locked (no re-roll).' : 'you roll ' + n + ' di' + (n === 1 ? 'e' : 'ce') + ' now, all of them next turn.'));
    } else if (first && s.cls === 'archer' && !tipSeen()) {
      setTipSeen();
      say('Archer tip: lift a die and tap Aim to keep it for next turn. Duck (a 6) makes one hit of the next move miss; Trap (1\u20132) makes the foe Dazed. Both rest ' + D.COOL.dodge + ' turns after use. Nock adds to your next shot.');
    } else if (first && s.cls === 'guardian' && !tipGSeen()) {
      setTipGSeen();
      say('Guardian tip: each foe hit gives 1 Grudge, 2 if it gets past your block. Thorns hurt the foe each time it hits you, then drop by 1 a turn. Taunt makes the foe attack. Spite Strike spends your Grudge.');
    } else if (D.isArms(s)) {   // v1.108.0: the Armsmaster had the Cardician's words ('5 in Zone A ... (undefined this turn)')
      say((first ? (D.FOES[f.foe].boss ? 'The boss! ' : f.elite ? 'An elite: tougher, better loot. ' : '') + foeName(f.foe) + ' waits. ' : 'Your turn: ') + 'Your values: 1, 2, 3 and 4, one a box. Left, Right or a tab changes the page. Then End turn.');
    } else if (first && s.cls === 'magician') {
      say((D.FOES[f.foe].boss ? 'The boss! ' : f.elite ? 'An elite: tougher, better loot. ' : '') + foeName(f.foe) + ' waits. Tap dice to put 5 in Zone A and 5 in Zone B. Re-roll the ones not placed (' + f.hrr + ' this turn). Then Play both.');
    } else if (!first && s.cls === 'magician') {
      say('Your turn: 10 dice, ' + f.hrr + ' re-roll' + (f.hrr === 1 ? '' : 's') + '.' + (f.dice.some(function (x) { return x.lock; }) ? ' A locked die never re-rolls.' : '') + (f.chainHurt ? ' Chain Roll: \u2212' + f.chainHurt + ' health for the 1s.' : ''));
    } else if (first && s.cls === 'mage' && !tipMSeen()) {
      setTipMSeen();
      say('Mage tip: your dice are 1\u20134. Put them in your well (card 1) for mana. Tap a spell to cast it (it takes no die). Mana and Aura stay between turns, and go back to 0 each fight.');
    } else if (first) say((D.FOES[f.foe].boss ? 'The boss! ' : f.elite ? 'An elite: tougher, better loot. ' : '') + foeName(f.foe) + (f.traits && f.traits.length ? ' (tap its marks to see what they do)' : '') + ' waits. Put dice on your gear, then End turn.');
    else say('Your turn: ' + n + (n === 1 ? ' die.' : ' dice.') + (f.chainHurt ? ' Chain Roll: \u2212' + f.chainHurt + ' health for the 1s.' : ''));
    // v1.153.0 the first real fight: say why the start weapon has a − and that XP lifts it (once a phone).
    var g0 = s.gear && s.gear[0];
    if (first && g0 && g0.dn && D.minusText(g0.id) && !minusSeen()) { setMinusSeen(); say($('msg').textContent + ' Your ' + D.card(g0, s).name + ' is a step down (' + D.minusText(g0.id).replace(/\.$/, '') + '). At ' + D.XP_AT[0] + ' XP it is back to plain.'); }
    if (f.looseT === f.turn && f.looseHow && !T) say($('msg').textContent + ' Loose Knot: ' + freeWords(f.looseHow));
    if (first && f.fdStart && f.fdStart.length && !T) { var fw = []; f.fdStart.forEach(function (e) { fdWords(e, foeName(f.foe), fw, []); }); say($('msg').textContent + ' Foe Dice: ' + fw.join(' ')); }
    renderTray(true);
  }

  // Lift / drop a die, or place the lifted die on a card.
  // Prism Quiver: the lifted aimed die becomes the number tapped; it stays lifted, ready to place.
  function prismPick(v) {
    var s = cur();
    if (sel < 0 || !D.prismSet(s, sel, v)) return;
    save();
    renderGear();
    renderTray();
    var fit = s.gear.filter(function (g, c) { return !D.why(s, sel, c); }).length;
    say('Prism Quiver: now a ' + v + '. ' + (fit ? 'Tap a card that fits, or drag it.' : 'No card takes a ' + v + ' now.'));
  }
  function tapDie(d) {
    if (T && !tutRolled) return;
    var sd = cur().fight.dice[d];
    if (sd && sd.stuck) { say('That ' + sd.v + ' is ' + D.STUCK[sd.stuck] + ' this turn.', 'spot'); return; }   // v1.31.0 traits
    if (rr) {
      if (T && cur().fight.dice[d].v !== 1) { say('Follow the hint: tap the two 1s, then Roll.', 'tut'); return; }
      var k = rr.indexOf(d);
      if (k >= 0) rr.splice(k, 1); else rr.push(d);
      if (!T) say(rr.length ? rr.length + (rr.length === 1 ? ' die' : ' dice') + ' to roll again. Tap Roll ' + rr.length + '.' : 'Tap the dice to roll again. The rest stay.');
      renderTray();
      return;
    }
    sel = sel === d ? -1 : d;
    sdSel = false;
    fdTipJ = -1;
    if (sel >= 0 && !T) {
      var v = cur().fight.dice[d].v, fit = cur().gear.filter(function (g, c) { return !D.why(cur(), d, c); }).length, fdl = fdList(cur()).length;
      say((fit ? 'A ' + v + ': tap a card that fits.' : 'No card takes this ' + v + ' now.') + (fdl ? ' Or tap a foe die to clear it.' : ''));
    }
    renderGear();
    renderTray();
    renderFd();
  }
  function tapCard(c) {
    var s = cur();
    if (rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    var tc = D.card(s.gear[c]);
    if (tc.spell) {
      // v1.26.0: a spell takes no die. With a die lifted, the first tap only drops the die.
      if (sel >= 0) { sel = -1; renderGear(); renderTray(); say(tc.name + ' is a spell: it takes no die. Tap it again to cast.'); return; }
      cast(c);
      return;
    }
    if (sel < 0 && D.waiting(s.fight, c) >= 0) {
      // v1.33.0: take back the die waiting on a two-dice card.
      var wv = s.fight.dice[D.waiting(s.fight, c)].v;
      D.unwait(s, c);
      save(); renderGear(); renderTray();
      say('Took back the ' + wv + '.');
      return;
    }
    if (sel < 0) {
      var cd = D.card(s.gear[c], s);
      if (cd.duo) { say(cd.name + ' takes 2 dice: ' + D.duoWords(cd.duo) + '. ' + cd.text + '. Lift a die first.'); return; }
      say(cd.name + ' takes ' + D.needText(D.needOf(s, c)) + ': ' + cd.text.replace(/\{v\}/g, 'X') + '. Lift a die first.');
      return;
    }
    place(sel, c);
  }
  function place(d, c) {
    var s = cur(), cardEl = document.querySelector('.eq[data-c="' + c + '"]');
    if (T) {
      var st = TUT[tutStep];
      if (!st || st.need || s.gear[c].id !== st.card || s.fight.dice[d].v !== st.die) {
        say('Follow the hint: ' + (st ? st.msg : ''), 'tut');
        shake(cardEl);
        return;
      }
    }
    var dieEl = document.querySelector('#tray .die[data-d="' + d + '"]');
    var from = drag0 || (dieEl && dieEl.getBoundingClientRect());
    drag0 = null;
    var dv = s.fight.dice[d] && s.fight.dice[d].v;
    var b0 = pre(s);
    // v1.69.0: the card as it was. A win that finishes a quest uses its item up (questReward splices s.gear), so
    // s.gear[c] can be another card or gone after D.place; reading it threw and the reward never showed.
    var pg = s.gear[c], pname = pg && D.card(pg).name;
    var bpp = s.fight && dv != null && !T ? D.bowParts(s, c, dv) : null;   // v1.166.0 (F8) the shot's parts, read before it is made
    if (bpp && !bpp.parts.length) bpp = null;
    var r = D.place(s, d, c);
    if (!r.ok) { say(r.msg, 'spot'); shake(cardEl); return; }
    // v1.75.0: a die that fills the Grove: its count reads full (12/12, Ripe Grove's double too) for a moment, then the rest.
    r.ev.forEach(function (e) { if (e.k === 'grove' && e.n > 0 && !e.rest && e.total >= e.need) {
      var gf = groveFull = { c: c, n: e.total, need: e.need };
      setTimeout(function () { if (groveFull === gf) { groveFull = null; if (S && S.fight && S.phase === 'fight') renderGear(); } }, 900 * Math.max(PF.k(), 0.5));
    } });
    if (r.wait) {
      // v1.33.0 two-dice card: the 1st die waits.
      sel = -1;
      save(); renderFight(); flyIn(c, from);
      var wc = D.card(s.gear[c], s);
      say('The ' + dv + ' waits on ' + wc.name + '. Add a 2nd die: ' + D.duoWords(wc.duo) + '. Or tap the card to take it back.');
      return;
    }
    if (!T) recHook(function () { return DS.played(REC, S, c); });
    sel = -1;
    var words = [], hits = [], heals = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') {
        var nm = pname;
        if (e.spill) words.push('Burn is full: ' + nm + ' hits for ' + e.n + '.'); else
        words.push(e.lb > 1 ? nm + ': +' + e.plus + ', a shot of ' + e.shot + ' (' + e.lb + ' dice).' : nm + (e.hits === 2 ? ' hits twice: ' : e.hits === 3 ? ' hits three times: ' : ' hits for ') + e.n + (e.pierce ? ', through Guard.' : e.lb === 1 ? '. Each more die adds ' + D.lbMoreText(s, c) + '.' : '.'));
        hits.push(e.n);
        if (bpp && !(e.lb > 1)) { words[words.length - 1] = words[words.length - 1].replace(' hits for ' + e.n, ' hits for ' + e.n + ' (' + D.bowSum(bpp) + ')'); bpp = null; }
      }
      else if (e.k === 'nock') words.push('Nocked: your next bow shot this turn deals ' + e.n + ' more.');
      else if (e.k === 'nocked') words.push('Nock +' + e.n + '.');
      else if (e.k === 'evade') words.push((e.side ? 'Sidestep! ' : '') + (e.beast ? (e.half ? 'Wyvern: the foe\u2019s next hit deals half.' : 'Wyvern: the foe\u2019s next hit misses.') : 'Duck ready: one hit of the foe\u2019s next move misses.'));
      // v1.58.0 Druid
      else if (e.k === 'grove') words.push(e.n < 0 ? 'The Grove gives ' + (-e.n) + ' pips: ' + e.total + ' left.' : 'Grove +' + e.n + ': ' + e.total + ' of ' + e.need + (e.rest ? ' (it opens soon).' : '.'));
      else if (e.k === 'transform') words.push(formWords(s, e));
      else if (e.k === 'boosted') words.push(D.weapon(s.weapon).name + ' boost on ' + e.name + '!');
      else if (e.k === 'groveopen') words.push('The Grove is open again.');
      else if (e.k === 'groverest') words.push(e.left ? 'The Grove opens 1 turn sooner: ' + e.left + ' to go.' : 'The Grove opens.');
      else if (e.k === 'ripe') words.push('Ripe: that die counts double (+' + e.n + ').');
      else if (e.k === 'immune') words.push('No Weak or Clumsy on you ' + (e.until >= 999 ? 'this fight.' : 'until the Grove opens.'));
      else if (e.k === 'trap') words.push(e.n <= 0 ? 'The foe is not Dazed now.' : (pg.id === 'trap' ? 'Trap! ' : e.knotted ? 'Knotted Arrow! ' : '') + 'The foe is Dazed for ' + e.n + (e.n === 1 ? ' move' : ' moves') + ': its hits deal ' + D.FOE_WEAK + '% less.');   // v1.37.0: e.n is the stack (6 at most)
      else if (e.k === 'pin') words.push('Burr Arrow: its next attack hits once fewer.');   // v1.32.0: weapon trees make foes Weak too
      else if (e.k === 'corrode') words.push((e.barbs ? 'Barbs: ' : '') + 'Corrode ' + e.total + ': every hit it takes deals ' + e.total + ' more.');
      else if (e.k === 'block') words.push('Block ' + e.total + '.');
      else if (e.k === 'nhurt') words.push(e.name + ': \u2212' + e.n + ' health.');   // v1.62.0 notches
      else if (e.k === 'again') words.push('Again: the ' + e.n + ' comes back.');
      else if (e.k === 'grip') words.push('Lead Hilt: 1 fewer die next turn.');
      else if (e.k === 'broke') words.push(e.name + ': it breaks for this fight.');
      else if (e.k === 'lit') words.push('Lit: ' + e.n + ' guard broken' + (e.left ? ', ' + e.left + ' left.' : '.'));   // v1.42.0 Kindle Steel (the foe's block: its Guard chip)
      else if (e.k === 'split') words.push('Cut into a ' + e.a + ' and a ' + e.b + '.');
      else if (e.k === 'copy') words.push('Split! You have a ' + e.a + ' and a ' + e.b + '.');
      else if (e.k === 'sling') words.push('One more die next turn.');
      else if (e.k === 'mark' && e.x) words.push('Marked: your next hit deals double.');   // v1.36.0
      else if (e.k === 'mark') words.push(e.two ? 'Marked: your next 2 hits deal ' + e.n + ' more each.' : 'Marked: your next hit deals ' + e.n + ' more.');
      else if (e.k === 'smoke') words.push('Smoke! Every hit of the foe\u2019s next move misses.');
      else if (e.k === 'keep') words.push('In the Big Quiver: a ' + e.n + ' comes back next turn.');
      else if (e.k === 'arrow') words.push(e.name + '!');
      else if (e.k === 'fury') words.push('Fury +' + e.n + '!');
      else if (e.k === 'furyup') words.push('Fury ' + e.total + ': your next attack deals ' + e.total + ' more.');
      else if (e.k === 'thorns') words.push('Thorns ' + e.total + '.');
      else if (e.k === 'taunt') words.push('Taunt! The foe must attack next.');
      else if (e.k === 'grudge') words.push(e.n >= 0 ? 'Grudge +' + e.n + ': ' + e.total + '.' : 'Grudge spent: ' + (-e.n) + '.');
      else if (e.k === 'tkeep') words.push('Your Thorns stop fading this fight.');   // v1.36.0 Bramble Wall
      else if (e.k === 'hold') words.push('The block you keep stays for next turn (' + (e.n || 6) + ' at most).');
      else if (e.k === 'unbreak') words.push('Unbreakable: each hit of the next move deals 1 at most.');
      else if (e.k === 'mana') words.push('Mana +' + e.n + (e.mute ? ' (Mute: half)' : '') + ': you have ' + e.total + '.' + (e.n < e.got ? ' 15 is the most.' : ''));
      else if (e.k === 'aura') words.push('Aura ' + e.total + '.');
      else if (e.k === 'burn') words.push('Burn +' + e.n + ': the foe burns ' + e.total + ' each turn.');
      else if (e.k === 'throw') words.push('Thrown! ' + (e.leap ? 'Leap: each hit this turn deals a quarter (round up), and block does not help.' : 'You dodge every hit this turn.') + ' The Long Sword is back in ' + (e.back || D.THROW_BACK) + ' turns.');
      else if (e.k === 'heal') { words.push('You heal ' + e.n + '.'); heals += e.n; }
      else if (e.k === 'reroll') words.push('Rolled again: a ' + e.n + '.');
      else if (e.k === 'freed') words.push(freeWords(e.how));   // v1.95.0 Slip Free
      else if (e.k === 'slate') words.push(e.n ? 'Your statuses are gone.' : 'No statuses to clear.');   // v1.95.0 Shake Off
      else if (e.k === 'grow') words.push('Now it is a ' + e.n + '.');
      else if (e.k === 'stun') words.push('Caught in the net: the foe skips its next move.');
      // v1.56.0 weapon paths
      else if (e.k === 'held') words.push('Stall Shot! The foe\u2019s next move waits a turn.');
      else if (e.k === 'reload') words.push('Spare Bolt: a ' + e.n + ' comes back as a new die.');
      else if (e.k === 'stepback') words.push('Fresh Pull: the die comes back as a ' + e.n + '.');
      else if (e.k === 'bleed') words.push('Bleed ' + e.total + ': the foe takes ' + e.total + ' each time it attacks.');
      else if (e.k === 'numb') words.push('Dull Sting: its next attack deals ' + e.n + ' less a hit.');
      else if (e.k === 'root') words.push('Slow Root: ' + e.n + ' more mana next turn.');
      else if (e.k === 'stack') words.push('Shove Stack: later shoves this fight deal ' + e.n + ' more.');
      else if (e.k === 'chill') words.push('Chill ' + e.total + '.');
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'trait') words.push(traitWords(e, foeName(s.fight ? s.fight.foe : s.won.foe)));
    });
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    if (T) tutStep++;
    save();
    renderFight();
    flyIn(c, from);
    post(s, b0, hits, heals, 120);
    if (!T && D.isArms(s)) armsAuto(s);   // v1.108.0 on to the next page with a move
    if (T) tutHint(); else {
      var left = s.fight.dice.some(function (x, i) { return x.on < 0 && s.gear.some(function (g, k) { return !D.why(s, i, k); }); });
      var canCast = s.gear.some(function (g, k) { return D.card(g).spell && !D.cantCast(s, k); });
      say(words.join(' ') + (left ? '' : canCast ? ' Tap a spell to cast it, or End turn.' : ' Nothing else fits: End turn.'));
    }
  }

  function formWords(s, e) { return e.owl ? 'You are the Owl for this fight! Your used cards are fresh again, and your statuses are gone. Roll 1 more die, and every card takes 1 more die a turn.' : 'You are the ' + D.weapon(s.weapon).name + '! ' + e.boosts + (e.boosts === 1 ? ' card gets' : ' cards get') + ' a boost. The Grove rests ' + D.groveRest(s) + ' turns.'; }
  // Cast spell c (v1.26.0, the Mage).
  function cast(c) {
    var s = cur(), cardEl = document.querySelector('.eq[data-c="' + c + '"]'), b0 = pre(s), r = D.cast(s, c);
    if (!r.ok) { say(r.msg, 'spot'); shake(cardEl); return; }
    if (!T) recHook(function () { return DS.played(REC, S, c); });
    var words = [], hits = [], heals = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'cast') words.push(e.name + (e.cost ? ' (' + e.cost + ' mana)' : '') + '.');
      else if (e.k === 'echo') words.push('Again: ' + e.name + '.');
      else if (e.k === 'dmg') { words.push(e.hits === 2 ? 'Hits twice: ' + e.n + '.' : 'Hits for ' + e.n + '.'); hits.push(e.n); }
      else if (e.k === 'aura') words.push('Aura ' + e.total + '.');
      else if (e.k === 'burn') words.push('Burn +' + e.n + ': the foe burns ' + e.total + ' each turn.');
      else if (e.k === 'heal') { words.push('You heal ' + e.n + '.'); heals += e.n; }
      else if (e.k === 'sap') words.push('Sapped! The foe is Dazed for ' + e.n + ' moves: its hits deal ' + D.FOE_WEAK + '% less.');
      else if (e.k === 'chill') words.push('Chill ' + e.total + (e.n ? '' : ' (the most)') + ': each attack uses 1 and hits once fewer, or 2 less.');
      else if (e.k === 'shock') words.push('Shock ' + e.n + '.');
      else if (e.k === 'shatter') words.push('Cold Crack: ' + e.n + ' Chill broke' + (e.total ? ', 1 stays.' : '.'));
      else if (e.k === 'burned') { words.push('It burns now: \u2212' + e.n + '. Burn ' + e.left + '.'); hits.push(e.n); }
      else if (e.k === 'flame') words.push('If it attacks: burn +' + e.n + '.');
      else if (e.k === 'mirror') words.push('Mirror: its next hit goes back at it.');
      else if (e.k === 'blood') words.push('Blood Price: \u2212' + e.n + ' health.');
      else if (e.k === 'block') words.push('Block ' + e.total + '.');
      else if (e.k === 'nhurt') words.push(e.name + ': \u2212' + e.n + ' health.');   // v1.62.0 notches
      else if (e.k === 'again') words.push('Again: the ' + e.n + ' comes back.');
      else if (e.k === 'grip') words.push('Lead Hilt: 1 fewer die next turn.');
      else if (e.k === 'broke') words.push(e.name + ': it breaks for this fight.');
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'trait') words.push(traitWords(e, foeName(s.fight ? s.fight.foe : s.won.foe)));
    });
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    save();
    renderFight();
    var el = document.querySelector('.eq[data-c="' + c + '"]');
    play(el, [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 4px var(--cls-mage)', offset: 0.3 }, { boxShadow: '0 0 0 0 transparent' }], 360);
    post(s, b0, hits, heals, 80);
    if (r.ev.some(function (e) { return e.k === 'blood' || (e.k === 'nhurt' && e.n); })) floatText($('me-hp'), '\u22121', 'hurt', 60);
    say(words.join(' '));
  }

  // Re-roll: the button starts the mode (or cancels it); End turn becomes Roll N.
  function rerollTap() {
    var s = cur();
    if (rr) { rr = null; if (T) tutHint(); else say('No re-roll. Put dice on your gear.'); renderTray(); return; }
    if (!D.canReroll(s)) return;
    if (T && !(TUT[tutStep] && TUT[tutStep].need === 'reroll')) { say('Follow the hint: ' + TUT[tutStep].msg, 'tut'); shake($('reroll')); return; }
    sel = -1;
    rr = [];
    if (T) say('Tap both 1s, then Roll 2.', 'tut'); else say('Tap the dice to roll again. The rest stay. ' + (s.fight.rrLeft + (s.fight.trr || 0)) + ' re-roll left this fight.');
    renderGear();
    renderTray();
  }
  function doReroll() {
    var s = cur(), list = rr;
    if (T && (list.length !== 2 || list.some(function (d) { return s.fight.dice[d].v !== 1; }))) { say('Follow the hint: tap the two 1s, then Roll.', 'tut'); return; }
    var out = D.reroll(s, list);
    rr = null;
    if (!out) { renderTray(); return; }
    if (T) tutStep++;
    save();
    renderFight();
    out.forEach(function (o) {
      var el = document.querySelector('#tray .die[data-d="' + o.d + '"]');
      move(el, [{ transform: 'translateY(-18px) rotate(-120deg)', opacity: 0.3 }, { transform: 'translateY(2px) rotate(8deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 320);
    });
    if (T) tutHint();
    else say('Rolled again: ' + out.map(function (o) { return o.from + ' \u2192 ' + o.v; }).join(', ') + '.' + (out.hurt ? ' Paid Rolls: \u2212' + out.hurt + ' health.' : '') + (s.fight.rrLeft || s.fight.trr ? '' : ' No re-roll left this fight.'));
  }

  function endTurn() {
    var s = cur();
    if (rr) { doReroll(); return; }
    if (T && !tutRolled) { tutRolled = true; tutStep++; renderFight(); renderTray(true); tutHint(); return; }
    if (T && !(TUT[tutStep] && TUT[tutStep].need === 'end')) { say('Follow the hint: ' + TUT[tutStep].msg, 'tut'); shake($('end')); return; }
    var hp = { me: [s.hp, s.maxHp], foe: [s.fight.hp, s.fight.max] };
    PF.snap();
    var foe = foeName(s.fight.foe), ev = D.endTurn(s), words = [], fx = [];
    sel = -1;
    foeWords(ev, foe, words, fx);
    if (ev.some(function (e) { return e.k === 'won'; })) { won(words.join(' ')); return; }
    if (s.phase === 'over') { finish(); return; }
    if (T) tutStep++;
    save();
    renderFight();
    // v1.68.0: the foe's move one step at a time (dice-fx.js); the dice roll in at the end.
    if (fx.length && PF.k()) PF.seq(fx, hp, function () { renderFight(); renderTray(true); });
    else { renderTray(true); PF.seq(fx); }
    if (T) tutHint(); else say(words.join(' ') + ' Your turn.' + (s.fight && s.fight.frozen >= 0 ? ' ' + D.card(s.gear[s.fight.frozen]).name + ' is frozen.' : '') + (s.fight && s.fight.looseT === s.fight.turn && s.fight.looseHow ? ' Loose Knot: ' + freeWords(s.fight.looseHow) : '') + (D.canAct(s) ? '' : ' Nothing fits now: tap End turn.'));
  }
  // v1.68.0 your own move: what the effects need from before it (health, the foe's guard, the status marks).
  function pre(s) { PF.snap(); return { hp: s.hp, fhp: s.fight.hp, g: s.fight.block || 0 }; }
  // After it: the foe's guard soaks first (grey, struck through), then the rest hits; heals fill green. No wait.
  function post(s, b0, hits, heals, delay) {
    var f = s.fight, gs = b0.g - (f.block || 0), d = delay;
    if (hits.length && gs > 0) { floatText($('foe-hpbox'), gs + ' guard', 'guard', delay); d += 300; PF.bar('foe', b0.fhp, f.hp, f.max, d); }
    hits.forEach(function (n) { hitFoe(n, d); });
    if (heals > 0) { healMe(heals, delay); PF.bar('me', b0.hp, s.hp, s.maxHp, delay); }
    PF.rings();
  }
  // The words and effects for the end of a turn (the foe's move).
  function foeWords(ev, foe, words, fx) {
    ev.forEach(function (e) {
      if (e.k === 'burned') { words.push(foe + ' burns: \u2212' + e.n + '.' + (e.left != null ? ' Burn drops to ' + e.left + '.' : '')); fx.push(function () { hitFoe(e.n, 0, true); PF.pop(document.querySelector('#foe-fx .burn')); }); }
      else if (e.k === 'hurt') {
        var soak = e.blocked || e.aura, sw = e.aura ? 'Aura takes ' + e.aura : 'You block ' + e.blocked;
        if (e.leap) words.push(foe + ': ' + e.name + '. ' + (e.dodged ? 'Dodged! One hit misses. ' : '') + 'Leap: took ' + e.n + '.');
        else words.push(foe + ': ' + e.name + '. ' + (e.dodged ? 'Dodged!' + (e.x > 1 ? ' One hit misses.' : '') + ' ' : '') +
          (e.n ? (soak ? sw + ', you lose ' + e.n + '.' : 'You lose ' + e.n + '.') : e.dodged && e.x === 1 ? 'It misses you.' : e.back && !soak ? '' : e.aura ? 'Aura takes it all.' : 'You block it all.'));
        // v1.68.0: block first, then only the rest hits, 300 ms later.
        var hs = function () {
          foeLean();
          // v1.166.0 the tell: its next-move chip flashes red as it winds up, before the hit lands (170 ms).
          move($('intent'), [{ boxShadow: '0 0 0 0 transparent', transform: 'none' }, { boxShadow: '0 0 0 3px var(--spot)', transform: 'scale(1.06)', offset: 0.5 }, { boxShadow: '0 0 0 0 transparent', transform: 'none' }], 240);
          if (e.dodged) dodgeMe();
          if (soak) blockMe(e.blocked + (e.aura || 0), 170);
          if (e.n) { hitMe(e.n, soak ? 470 : 170); if (window.FX) FX.vibrate(15); }
        };
        hs.ms = soak && e.n ? 650 : 400;
        fx.push(hs);
      } else if (e.k === 'guard') words.push(foe + ' guards ' + e.n + '.');
      else if (e.k === 'rage') words.push(foe + ' gets angry: hits +' + e.n + '.');
      else if (e.k === 'fheal') { words.push(foe + ' heals ' + e.n + '.'); fx.push(function () { if (e.n) floatText($('foe-art'), '+' + e.n, 'heal', 0); }); }
      else if (e.k === 'hex') words.push('Hex! Next turn you roll one die less.');
      else if (e.k === 'stunned') words.push(foe + ' is stuck in the net.');
      else if (e.k === 'heldup') words.push('Stalled: ' + foe + '\u2019s ' + e.name + ' waits a turn.');   // v1.56.0
      else if (e.k === 'bled') { words.push('Bleed: ' + foe + ' loses ' + e.n + '.'); fx.push(function () { hitFoe(e.n, 0); }); }
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'saved') words.push('Bone Charm: you hang on at 1 health.');
      else if (e.k === 'upagain') { words.push('Up Again: you get back up with ' + e.n + ' health.'); fx.push(function () { healMe(e.n, 100); }); }
      else if (e.k === 'dodged') words.push(foe + ': ' + e.name + '. You dodge it all.');
      else if (e.k === 'status') words.push(e.s === 'freeze' ? 'A card will be frozen next turn.' : e.s === 'mute' ? 'Mute next turn: ' + muteText(cur()) + '.' : (e.s === 'weak' ? 'Weak +' + e.n + (cur().fight ? ' (now ' + cur().fight.weak + ': your hits \u2212' + D.weakCut(cur().fight.weak) + ')' : '') + '.' : 'You are ' + D.STATUS[e.s].name + ' for ' + e.n + ' turns: ' + D.STATUS[e.s].text.toLowerCase()));
      else if (e.k === 'zen') words.push('Zen: you cannot fall. Keep going.');
      else if (e.k === 'brace') words.push('Brace: ' + e.dice + (e.dice === 1 ? ' die' : ' dice') + ' left, ' + (e.aura ? 'Aura +' : 'block ') + e.n + '.');
      else if (e.k === 'mirrored') { words.push('Mirror! Its ' + e.name + ' goes back at it: \u2212' + e.n + '.'); fx.push(function () { hitFoe(e.n, 100); }); }
      else if (e.k === 'burn') words.push('Fire Coat: ' + foe + ' attacked, burn +' + e.n + '.');
      else if (e.k === 'furyup') { words.push('Fury +' + e.total + ': your next attack deals ' + e.total + ' more.'); fx.push(furyPop); }
      else if (e.k === 'thorned') { words.push('Thorns! ' + foe + ' loses ' + e.n + '.'); fx.push(function () { hitFoe(e.n, 220); }); }
      else if (e.k === 'parried') { words.push('Parry! ' + foe + ' loses ' + e.n + '.'); fx.push(function () { hitFoe(e.n, 220); }); }   // v1.32.0
      else if (e.k === 'zap') { words.push(e.name + ': ' + foe + ' loses ' + e.n + '.'); fx.push(function () { hitFoe(e.n, 0); }); }   // v1.32.0 Cold Bite, Acid Pool
      else if (e.k === 'chill') words.push('Cold Aura: Chill ' + e.total + '.');
      else if (e.k === 'aura' && e.store) words.push('Rune Hoard: Aura ' + e.total + '.');   // v1.56.0
      else if (e.k === 'grudgeup') { words.push('Grudge ' + e.total + '.'); fx.push(grudgePop); }
      else if (e.k === 'kept') words.push('Hold Fast: block ' + e.n + ' stays.');
      else if (e.k === 'shell') words.push('Snail Shell: block ' + e.n + ' stays.');   // v1.41.0
      else if (e.k === 'blocked') { words.push(wardBy(cur(), e.by) + ': no ' + (e.s === 'hex' ? 'Hex' : D.STATUS[e.s].name) + (e.trait ? ' from Hex Touch' : '') + '.'); fx.push(function () { floatText($('me-fx'), 'Blocked', 'ward', 0); }); }
      else if (e.k === 'thornsfade' && e.total) words.push('Thorns drop to ' + e.total + '.');
      else if (e.k === 'corrodefade') words.push(e.total ? 'Corrode drops to ' + e.total + '.' : 'Corrode is gone.');   // v1.132.0
      else if (e.k === 'trait') { words.push(traitWords(e, foe)); if (e.id === 'sting' || e.id === 'gasp') fx.push(function () { hitMe(e.n, 120); });
        if (e.id === 'fuse' && !e.up) { var bm = function () { floatText($('foe-art'), 'BOOM ' + e.n, 'hurt big', 0); hitMe(e.n, 200); if (window.FX) FX.vibrate(30); }; bm.ms = 650; fx.push(bm); }
        if (e.id === 'windup' && e.broke) fx.push(function () { floatText($('foe-art'), 'Stunned!', 'ward', 0); });
        if (e.id === 'wane' && !e.end) fx.push(function () { floatText($('me-fx'), 'Max \u2212' + e.n, 'hurt small', 0); }); }
      else if (e.k === 'drink') { words.push('Drink: ' + e.x + ' damage splits. Back at you ' + e.back + ', ' + foe + ' heals ' + e.heal + ' and blocks ' + e.guard + (e.through ? '; ' + e.through + ' gets through.' : '.')); fx.push(function () { if (e.through) hitFoe(e.through, 0); if (e.back) hitMe(e.back, 200); if (e.heal) floatText($('foe-art'), '+' + e.heal, 'heal', 300); }); }   // foe dice round 2
      else if (e.k === 'waste') words.push('Waste Not: ' + e.n + (e.n === 1 ? ' die' : ' dice') + ' left unused ' + (e.n === 1 ? 'becomes a Mote.' : 'become Motes.'));
      else if (/^fd/.test(e.k)) fdWords(e, foe, words, fx);   // foe dice
    });
  }

  // Grudge rose (v1.28.0): the meter pops once.
  function grudgePop() {
    var el = document.querySelector('#me-fx .grudge');
    if (el) move(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.5 }, { transform: 'none' }], 300);
  }
  // Fury rose: the chip by your health pops once (none with reduced motion).
  function furyPop() {
    var el = document.querySelector('#me-fx .fury');
    if (el) move(el, [{ transform: 'scale(.6)', opacity: 0.2 }, { transform: 'scale(1.18)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 360);
  }

  // A fight is won (s.won holds the foe, turns and points).
  function won(prefix) {
    var s = cur();
    if (T) {
      T.phase = 'tutdone';
      setTutDone();
      if (window.FX) FX.confetti && FX.confetti();
      render();
      return;
    }
    pickSel = -1; dropSel = -1;
    save();
    var go = function (slide) {
      if (s.phase === 'over') finish();
      else { render(); window.scrollTo(0, 0); if (window.FX) FX.pop($('pk-banner'), 0.06); }
      var on = slide && PF.k() && document.querySelector('.screen.on');
      if (on && on.animate) on.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 280 * PF.k(), easing: 'cubic-bezier(.16, 1, .3, 1)' });
    };
    if (!winMoment(s, go)) go(false);
    void prefix;
  }
  // v1.75.0 the win moment (design you-row/mock2.html): the last hit's stamp and the foe's bar to 0; a pencil X and
  // the card goes grey; 'Beaten!' (a boss: 'Boss down!'); one tally line (turns, damage dealt, health left); then
  // the rewards slide up. 1.2 s at Normal, half at Fast; none at Speed Off or with reduced motion. A tap, Space,
  // Enter or Esc skips to the rewards (PF.seq in dice-fx.js). UI only: the win is already in the state and saved.
  var groveFull = null, lastMe = null, wTrack = { key: '', hp: 0, dealt: 0, f: null };
  // The damage you dealt this fight, from the foe's health drops between draws.
  // shortcut: a heal and a hit inside one move net out (counted short by the heal); a counter in the fight state would be exact.
  function trackFoe(s, f) {
    var key = s.code + ':' + s.foes;
    if (wTrack.key !== key) wTrack = { key: key, hp: f.hp, dealt: Math.max(0, f.max - f.hp), f: f };
    else { if (f.hp < wTrack.hp) wTrack.dealt += wTrack.hp - f.hp; wTrack.hp = f.hp; wTrack.f = f; }
  }
  var XMARK = '<svg class="xmark" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 16 C 38 40, 60 62, 88 86"/><path d="M86 12 C 64 38, 40 60, 12 88"/></svg>';
  function winMoment(s, go) {
    var w = s.won, f = wTrack.f, scr = $('fight');
    if (T || !window.PF || !PF.k() || !w || !f || f.foe !== w.foe || !scr.classList.contains('on')) return false;
    var foe = D.FOES[w.foe], boss = !!foe.boss, from = Math.max(0, wTrack.hp), card = scr.querySelector('.foe'), me = lastMe || [s.hp, s.maxHp];
    var dealt = wTrack.dealt + from, word = boss ? 'Boss down!' : 'Beaten!';
    winClear();
    sel = -1;
    scr.querySelectorAll('.lift, .target').forEach(function (e) { e.classList.remove('lift', 'target'); });
    var s1 = function () { if (from > 0) hitFoe(from, 0); };
    var s2 = function () { card.querySelector('.foe-pic').insertAdjacentHTML('beforeend', XMARK); card.classList.add('fallen'); };
    var s3 = function () { card.insertAdjacentHTML('beforeend', '<span class="wstamp' + (boss ? ' boss' : '') + '" aria-hidden="true">' + word + '</span>'); };
    var s4 = function () {
      card.insertAdjacentHTML('afterend', '<p class="tally" id="win-tally"><b>' + w.turns + '</b> ' + (w.turns === 1 ? 'turn' : 'turns') + ' \u00b7 <b>' + dealt + '</b> dealt \u00b7 <b>' + me[0] + ' / ' + me[1] + '</b> health left</p>');
      say(foe.name + ': ' + word + ' ' + w.turns + (w.turns === 1 ? ' turn, ' : ' turns, ') + dealt + ' damage dealt, ' + me[0] + ' of ' + me[1] + ' health left.');
    };
    s1.ms = 300; s2.ms = 400; s3.ms = 300; s4.ms = 200;
    qBump(s, scr);
    scr.classList.add('pf-win');
    PF.seq([s1, s2, s3, s4], { foe: [from, f.max] }, function () { winClear(); go(true); });
    return true;
  }
  // v1.115.2: the win moment keeps the fight's cards, so an item's quest line shows its count after this win at
  // once ('Quest 3/18' + 'Quest +3'; the last one: 'Quest done'), not at the next fight.
  function qBump(s, scr) {
    scr.querySelectorAll('#gear .qline[data-q]').forEach(function (e) {
      var id = e.getAttribute('data-q'), was = +e.getAttribute('data-n'), v = D.questState(s, id), q = D.quest(id), n = v === 'done' ? q.on.count : v;
      if (typeof n !== 'number' || n <= was) return;
      var line = v === 'done' ? 'Quest done' : 'Quest ' + n + '/' + q.on.count, card = e.closest('.eq');
      e.innerHTML = ic('quest') + esc(line) + '<span class="qplus">Quest +' + (n - was) + '</span>';
      if (card && card.hasAttribute('aria-label')) card.setAttribute('aria-label', card.getAttribute('aria-label').replace(/Quest \d+\/\d+/, line));
    });
  }
  function winClear() {
    var scr = $('fight'), card = scr.querySelector('.foe');
    scr.classList.remove('pf-win'); card.classList.remove('fallen');
    scr.querySelectorAll('.xmark, .wstamp, #win-tally').forEach(function (e) { e.remove(); });
  }

  // ---- pick (reward, chest, rest) ----
  // v1.62.0 the notch screen (phase 'notch'): the notches (pickSel), then the card (dropSel); Cut, or Back to the picks.
  function renderNotch() {
    var s = S, no = s.nOffer;
    $('pk-banner').innerHTML = 'Cut a notch<small>One lasting change to one card. ' + D.notchLeft(s) + ' of ' + D.NOTCH_MAX + ' left this run' + (no.cost ? '. Costs ' + no.cost + ' gold; you have ' + s.gold : '') + (no.hp ? '. Costs ' + no.hp + ' health (Cold Forge)' : '') + '.</small>';
    $('pk-h').textContent = 'Pick a notch';
    $('pk-sub').textContent = 'then a card';
    $('picks').innerHTML = no.list.map(function (id, i) {
      var n = D.NOTCHES[id], none = D.notchAny(s, id);
      return '<button type="button" class="pick notchpick' + (none ? ' poor' : '') + (n.tw ? ' tw' : '') + '" data-i="' + i + '" aria-pressed="' + (i === pickSel) + '"' + (none ? ' aria-disabled="true"' : '') + '>' +
        '<span class="kind">' + (n.tw ? 'Twisted' : 'Notch') + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + (n.tw ? 'notch2' : 'notch') + '"/></svg>' +
        '<span><b>' + esc(n.name) + '</b><span>' + esc(none || n.text) + '</span></span></button>';
    }).join('');
    $('drop').hidden = pickSel < 0;
    $('drop-h').innerHTML = 'Pick a card <small>one notch a card</small>';
    if (pickSel >= 0) {
      $('drop-list').innerHTML = D.gearOrder(s).map(function (i) {
        var g = s.gear[i], c = D.card(g, s), why = D.notchWhy(s, i, no.list[pickSel]), on = i === dropSel, full = D.cardText(g, null, s);
        return '<button type="button" class="eq gcard ty-' + c.types.join(' ty-') + (why ? ' nofit' : '') + '" data-drop="' + i + '" aria-pressed="' + on + '"' + (why ? ' aria-disabled="true"' : '') +
          ' aria-label="' + esc(c.name + ': ' + (why || full)) + '">' + cardHead(s, i) + '<p>' + (why ? esc(why) : on ? esc(full) : bH(full)) + '</p>' + notchChip(g) + '</button>';
      }).join('');
    }
    $('pk-note').textContent = 'A notch stays on its card for the run. Drop the card and the notch goes with it.';
    $('pk-bag').innerHTML = bag(s);
    var take = $('take'), ok = pickSel >= 0 && dropSel >= 0 && !D.cantNotch(s, pickSel, dropSel);
    take.hidden = false;
    take.disabled = !ok;
    take.innerHTML = pickSel < 0 ? 'Pick a notch' : !ok ? 'Pick a card' : 'Cut ' + esc(D.NOTCHES[no.list[pickSel]].name) + ' into ' + esc(D.card(s.gear[dropSel], s).name) + (no.cost ? ' <span class="sub">' + no.cost + ' gold</span>' : '');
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
    var s = S, to = s.tOffer, can = D.temperCan(s);
    $('pk-banner').innerHTML = 'Temper a form<small>Each step grows the form\u2019s own thing (its line says what). Two steps at most: + then ++.' + (to.cost ? ' Costs ' + to.cost + ' gold; you have ' + s.gold + '.' : '') + '</small>';
    $('pk-h').textContent = 'Pick a form';
    $('pk-sub').textContent = to.n === 2 ? 'it gets two steps' : 'it gets one step';
    $('picks').classList.remove('paths');
    $('picks').innerHTML = D.gearOrder(s).map(function (i) {
      var g = s.gear[i], cd = D.card(g, s), ok = can.indexOf(i) >= 0, tt = D.temperText(s, i, to.n);
      return '<button type="button" class="pick temperpick' + (ok ? '' : ' poor') + '" data-i="' + i + '" aria-pressed="' + (i === pickSel) + '"' + (ok ? '' : ' aria-disabled="true"') +
        ' aria-label="' + esc(D.ARMS_BOXN[g.box] + ' box: ' + (ok ? tt.now + '. Tempered: ' + tt.name + ', ' + tt.next : D.armsName(g) + ' is ++ already')) + '">' +
        '<span class="kind">' + esc(D.ARMS_BOXN[g.box]) + '</span><svg viewBox="0 0 24 24" aria-hidden="true" data-tint="' + D.cardCls(g.id) + '"><use href="#i-' + cd.icon + '"/></svg>' +
        '<span><b>' + esc(ok ? D.armsName(g) + ' \u2192 ' + tt.name : D.armsName(g)) + '</b><span>' + esc(ok ? tt.next : 'Already ++.') + '</span></span></button>';
    }).join('');
    $('drop').hidden = true;
    $('pk-note').textContent = 'A Temper stays on its form for the run.';
    $('pk-bag').innerHTML = bag(s);
    var take = $('take'), ok = pickSel >= 0 && can.indexOf(pickSel) >= 0;
    take.hidden = false;
    take.disabled = !ok;
    take.innerHTML = !ok ? 'Pick a form' : 'Temper ' + esc(D.armsName(s.gear[pickSel])) + (to.cost ? ' <span class="sub">' + to.cost + ' gold</span>' : '');
    $('pk-gear').hidden = true;
    $('pass').textContent = 'Back';
    $('pass').classList.remove('primary');
    $('pass').classList.add('ghost');
  }
  function temperGo() {
    if (pickSel < 0 || !D.temperForm(S, pickSel)) return;
    pickSel = -1; dropSel = -1; mapSel = -1;
    save(); render(); window.scrollTo(0, 0);
  }
  function temperBack() { if (!D.temperBack(S)) return; pickSel = -1; dropSel = -1; save(); render(); window.scrollTo(0, 0); }
  function renderPick() {
    if (S.phase === 'notch') { renderNotch(); return; }
    if (S.phase === 'temper') { renderTemper(); return; }
    $('drop-h').innerHTML = 'Drop one card <small>you carry up to ' + D.maxGear(s) + '</small>';
    var s = S, b = $('pk-banner'), locked = s.phase === 'chest' && s.locked;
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
      return '<button type="button" class="pick' + (no ? ' poor' : '') + (o.t === 'art' ? ' art' : '') + (card ? ' typed' : '') + '" data-i="' + i + '" aria-pressed="' + (i === pickSel) + '"' + (no ? ' aria-disabled="true"' : '') +
        (card ? ' aria-label="' + esc(t.kind + ': ' + t.name + ' (' + D.typesText(card) + '). ' + (no || t.text) + (hn.say ? ' ' + hn.say : '')) + '"' : '') + '>' + (card ? tyStrip(D.cardTypes(card)) : '') + '<span class="kind">' + esc(t.kind) + '</span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"' + ((o.t === 'gear' || o.t === 'up' || bt) && D.cardCls(o.id) ? ' data-tint="' + D.cardCls(o.id) + '"' : '') + '><use href="#i-' + (o.t === 'up' ? D.CARDS[o.id].icon : t.icon) + '"/></svg>' +
        '<span><b>' + esc(t.name) + (card ? tyMark(D.cardTypes(card)) : '') + '</b><span>' + (no ? esc(no) : i === pickSel ? esc(t.text) : bH(t.text)) + '</span>' + (hn ? hn.html : '') + '</span></button>';
    }).join('');
    var needDrop = pickSel >= 0 && D.needsDrop(s, pickSel);
    $('drop').hidden = !needDrop;
    if (needDrop) {
      // v1.34.0 (#2): your gear as the fight shows it (2 a row, the same order), each card with what it does.
      $('drop-list').innerHTML = D.gearOrder(s).map(function (i) {
        var g = s.gear[i], c = D.card(g, s), full = D.cardText(g, null, s), on = i === dropSel;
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
    if (pickSel < 0) { take.disabled = true; take.innerHTML = 'Pick one'; }
    else {
      take.disabled = needDrop && dropSel < 0;
      take.innerHTML = (needDrop && dropSel < 0 ? 'Pick a card to drop' : 'Take ' + esc(D.offerText(s.offer[pickSel], s).name)) + ' <span class="sub">' + where + '</span>';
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
      return '<button type="button" class="pick path" data-i="' + i + '" data-path="' + x.k + '" aria-pressed="' + (i === pickSel) + '" aria-label="' + esc('Path ' + x.k + (br ? ', ' + br : '') + ': ' + x.name + '. ' + cn + ': ' + t + '.' + (t2 ? ' ' + nf + ' ' + t2 + '.' : '')) + '">' +
        '<span class="kind">Path ' + x.k + (br ? ' \u00b7 ' + esc(br) : '') + '</span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" data-tint="' + D.cardCls(g.id) + '"><use href="#i-' + D.CARDS[g.id].icon + '"/></svg>' +
        '<span><b>' + esc(x.name) + '</b><span>' + esc(t) + '.</span>' +
        (t2 ? '<span class="pp"><i>' + esc(nf) + '</i> ' + esc(t2) + '.</span>' : '') + '</span></button>';
    }).join('');
    $('drop').hidden = true; $('pk-gear').hidden = true; $('pass').hidden = true;
    $('pk-note').hidden = true; $('pk-bag').hidden = true;
    var take = $('take');
    take.hidden = false;
    if (pickSel < 0) { take.disabled = true; take.innerHTML = 'Pick a path'; }
    else { take.disabled = false; take.innerHTML = 'Take ' + esc(ch[pickSel].name) + ' <span class="sub">' + esc(cn) + '</span>'; }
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
    var k = pickSel, c = dropSel, no = S.nOffer;
    if (!no || k < 0 || c < 0) return;
    var id = no.list[k], nm = D.card(S.gear[c], S).name;
    if (!D.cutNotch(S, k, c)) { toast(D.cantNotch(S, k, c)); return; }
    pickSel = -1; dropSel = -1; mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
    toast(D.NOTCHES[id].name + ' is cut into your ' + nm + '.');
  }
  function notchBack() {
    if (!D.notchBack(S)) return;
    pickSel = -1; dropSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
  }
  // ---- Trail Gifts (v1.63.0): the pick at the start of floors 2 and 3 ----
  var giftSel = -1;
  function renderGift() {
    var s = S, o = s.giftOffer || [];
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
    if (!S || giftSel < 0) return;
    var id = S.giftOffer[giftSel];
    if (!D.takeGift(S, giftSel)) return;
    giftSel = -1; mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
    toast(D.GIFTS[id].name + ': yours for the run.');
  }
  // ---- event room (v1.47.0): the scene, then one button a choice (a card step: one a card, then Back) ----
  function renderEvent() {
    var s = S, e = D.eventOf(s);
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
    var ok = window.PCEvent && PCEvent.draw($('ev-art'), id, S.floor || 1);
    $('ev-artbox').hidden = !ok;
  }
  // Foe dice round 2: 'A dark stair' after the floor 3 boss (level 3 with a threat), on the event screen.
  function renderStair() {
    $('ev-h').textContent = 'A dark stair';
    evArt('stair');
    $('ev-scene').textContent = 'The ' + foeName('king') + ' is beaten: the run is won. Behind its throne, steps go down into the dark. Go down?';
    var lines = [{ say: 'Go down', sub: 'Floor 4 \u00b7 Secret: a Gold Camp, a camp, then the ' + foeName(D.deepBoss(cur().seed)) + '. Win: +' + D.DEEP_PIPS + ' Pips and a Deep mark. Lose: still won.' }, { say: 'End the run', sub: 'Keep the win as it is.' }];
    $('ev-lines').innerHTML = lines.map(function (l, i) { return '<button type="button" class="pick" data-ev="' + i + '" aria-label="' + esc(l.say + ': ' + l.sub) + '"><span><b>' + esc(l.say) + '</b><span>' + esc(l.sub) + '</span></span></button>'; }).join('');
    $('ev-bag').innerHTML = bag(S);
  }
  function eventTap(i) {
    if (S && S.phase === 'stair') { if (!D.stair(S, i === 0)) return; mapSel = -1; save(); if (S.phase === 'over') { finish(); return; } render(); window.scrollTo(0, 0); return; }
    if (!S || S.phase !== 'event') return;
    var l = D.eventLines(S)[i], b = document.querySelector('#ev-lines [data-ev="' + i + '"]');
    if (l && l.why) { toast(l.why); shake(b); return; }
    var out = D.eventPick(S, i);
    if (out === false) return;
    mapSel = -1;
    save();
    if (S.phase === 'over') { finish(); return; }
    render();
    if (out) { if (S.phase === 'fight') say(out); else toast(out); }
    if (S.phase === 'fight') turnHello(true);
    window.scrollTo(0, 0);
  }
  function take(i) {
    if (S && S.phase === 'path') {
      if (i < 0 || !D.pickPath(S, i ? 'B' : 'A')) return;
      pickSel = -1; save(); render(); window.scrollTo(0, 0);
      return;
    }
    if (!S || !D.take(S, i, dropSel)) return;
    recHook(function () { return DS.picked(REC, i); });
    pickSel = -1; dropSel = -1; mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
  }

  // ---- gear order (v1.24.0): a list of your cards; drag by the dots, or the up / down buttons ----
  function openGear() { if (!S || D.cantMoveGear(S)) return; gearOpen = true; render(); window.scrollTo(0, 0); $('gs-done').focus(); }
  function closeGear() {
    var back = S && S.phase === 'map' ? 'map-gear' : 'pk-gear';
    gearOpen = false; gearDrag = null; render();
    if ($(back) && !$(back).hidden) $(back).focus();
  }
  function renderGearSheet() {
    var s = S, o = D.gearOrder(s), n = o.length;
    // v1.34.0 (#2): 2 a row, the order and look of the fight (1 2 / 3 4 / 5 6); arrows move a card earlier or later.
    $('gorder').innerHTML = o.map(function (c, p) {
      var g = s.gear[c], cd = D.card(g), nm = esc(cd.name), lock = D.locked(s, c), top = D.locked(s, 0) ? 1 : 0;
      var head = '<span class="gi-main"><span class="eq-h">' + ic(cd.icon, D.cardCls(g.id)) + '<b>' + nm + tyMark(cd.types) + '</b><span class="need">' + (cd.spell ? D.costText(g) : D.needText(D.needOf(s, c))) + '</span></span>' +
        '<span class="gi-t"><span class="sr-only">' + (p + 1) + ' of ' + n + ', ' + esc(D.typesText(g)) + (lock ? ', your starting weapon, locked first' : '') + '. </span>' + bH(D.cardText(g, null, s)) + '</span></span>';
      // v1.25.0: the starting weapon is locked first: a lock instead of the dots, no move buttons.
      if (lock) return '<li class="gitem locked" data-p="' + p + '" data-id="' + g.id + '">' + tyStrip(cd.types) +
        '<span class="gi-lock" aria-hidden="true">' + ic('lock') + '</span>' + head + '<span class="gi-mv"><span class="gi-lockt">Locked</span></span></li>';
      return '<li class="gitem' + (gearDrag && gearDrag.p === p ? ' dragging' : '') + '" data-p="' + p + '" data-id="' + g.id + '">' + tyStrip(cd.types) +
        '<span class="grip" data-grip="' + p + '" aria-hidden="true">' + ic('grip') + '</span>' + head +
        '<span class="gi-mv">' +
        '<button type="button" class="btn mv" data-mv="' + p + '" data-dir="up"' + (p <= top ? ' disabled' : '') + ' aria-label="Move ' + nm + ' earlier">' + ic('left') + '</button>' +
        '<button type="button" class="btn mv" data-mv="' + p + '" data-dir="down"' + (p === n - 1 ? ' disabled' : '') + ' aria-label="Move ' + nm + ' later">' + ic('right') + '</button>' +
        '</span></li>';
    }).join('');
  }
  // Move the card at place `from` to `to`; dir: the button used (focus stays on it, or its pair at an end).
  function moveGear(from, to, dir) {
    if (!D.moveGear(S, from, to)) return false;
    save();
    if (gearDrag) gearDrag.p = to;
    renderGearSheet();
    var c = D.gearOrder(S)[to];
    $('gorder-live').textContent = D.card(S.gear[c]).name + ': ' + (to + 1) + ' of ' + S.gear.length + '.';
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
  function openShop() { T = null; sel = -1; renderShop(); show('shop'); window.scrollTo(0, 0); }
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
  var treeTab = 'common', treeSub = {}, treeOpenId = null, treeFrom = null, treeCls = '';   // treeCls: the class last shown (v1.58.0)
  function openTree() { T = null; sel = -1; treeOpenId = null; renderTree(); show('tree'); window.scrollTo(0, 0); }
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
      html += '<button type="button" class="tnode ' + s + pon + (n.id === L.cap ? ' cap' : '') + (n.sig ? ' sig' : '') + '" data-node="' + n.id + '" style="left:' + p[0] * 100 + '%;top:' + p[1] * TR_RH + 'px" aria-haspopup="dialog" aria-expanded="' + (treeOpenId === n.id) + '" aria-label="' + esc(say) + '">' +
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
    treeOpenId = id; treeFrom = from || null;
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
    var id = treeOpenId;
    treeOpenId = null; $('tsheet').hidden = true; $('tsh-back').hidden = true;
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
    var s = S;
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
    var s = S, o = s.over, sc = D.score(s);
    var lvl = D.lvl(s.level || 0);
    $('ov-banner').innerHTML = o.deep === 'won' ? 'Deep!<small>' + esc(theName(D.deepBoss(s.seed))) + ' is beaten on the secret floor 4. +' + D.DEEP_PIPS + ' base Pips and a Deep mark.</small>'
      : o.deep === 'lost' ? 'Run won<small>' + esc(theName(D.deepBoss(s.seed))) + ' got you on the secret floor 4. The run still counts as won.</small>'
      : o.won ? 'Run won<small>The ' + esc(foeName('king')) + ' is beaten' + (s.level && !lvl.zen ? ' on level ' + s.level : '') + (o.won && !lvl.zen && s.lvUp ? '. Level ' + s.lvUp + ' is open.' : '') + '</small>'
      : 'Run lost<small>' + (o.cause === 'resigned' ? 'You gave up on floor ' + o.floor : s.fight ? 'Beaten by the ' + esc(foeName(s.fight.foe)) + ' on floor ' + o.floor : 'On floor ' + o.floor) + '</small>';
    $('ov-tag').hidden = !s.daily;
    toffTag($('ov-toff'), s);
    $('ov-next').hidden = !(o.won && s.lvUp);
    if (s.lvUp) $('ov-next').textContent = 'Play level ' + s.lvUp;
    var rt = !T && !D.cantRetry(s);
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
    var rows = R.sortRows(R.results('dice', S.code));
    $('versus').innerHTML = rows.length ? rows.map(function (r) {
      return '<tr' + (r.who === 'You' ? ' class="me"' : '') + '><td>' + esc(r.who) + '</td><td>' + (r.won ? 'won' : r.reached) + (r.restarts ? ' <small class="muted">' + r.restarts + (r.restarts === 1 ? ' restart' : ' restarts') + '</small>' : '') + '</td><td>' + D.num(r.score) + '</td><td>' + esc(r.time || '') + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">No results yet.</td></tr>';
  }
  function share() {
    var text = D.shareText(S);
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
    if (r.code !== S.code) { err.textContent = 'That result is for ' + r.code + ', not ' + S.code + '.'; return false; }
    var n = R.results('dice', S.code).filter(function (x) { return x.who !== 'You'; }).length + 1;
    var row = { who: 'Pasted ' + n, won: r.won, reached: r.won ? D.FLOORS : r.floor, score: r.score, time: r.time, restarts: r.restarts || 0 };
    if (R.hasResult('dice', S.code, row) || !R.addResult('dice', S.code, row)) { err.textContent = 'That result is in the table already.'; return false; }
    $('pastebox').hidden = true;
    renderVersus();
    toast('Added to the table.');
    return true;
  }

  // ---- the practice fight ----
  var TUT = [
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
    T = D.tutorial();
    tutStep = 0; tutRolled = false; tutThen = then || null; sel = -1; rr = null;
    render();
    $('foe-art').dataset.foe = '';
    renderFight();
    tutHint();
    window.scrollTo(0, 0);
  }
  function tutHint() { if (T && TUT[tutStep]) say(TUT[tutStep].msg, 'tut'); }
  function endTutorial() {
    setTutDone();
    rr = null;
    var then = tutThen;
    T = null; tutThen = null;
    if (then) startRun(then); else toCover();
  }

  // ---- Stats (v1.27.0): recorded runs as tables; Export (Save file, Copy), Import, Clear ----
  var statsOpen = false, statsWho = '*', statsFrom = '';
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
  function openStats() { if (!REC) return; statsFrom = dd.dataset.screen; statsOpen = true; sxMsg(''); render(); window.scrollTo(0, 0); }
  function closeStats() { statsOpen = false; if (statsFrom === 'cover' || !S) toCover(); else { render(); window.scrollTo(0, 0); } $('stats-open').focus(); }
  // ---- v1.80.0 Library (dice-lib.js): every entry built from the game's tables; '?' for what you have not met ----
  // seen (cards and artifacts offered or held, gifts, foes fought, foe dice) and Show all live in the meta save.
  var DL = window.DiceLib, libOpen = false, libFrom = '', libBtn = null, libTab = 'basics', libSeen = null;
  function seenGet() { if (!libSeen) libSeen = DL.cleanSeen(metaRead().seen); return libSeen; }
  function seenPut() { var st = metaRead(); st.seen = libSeen; metaWrite(st); }
  function seenSync(s) { if (DL && s && s !== T && DL.mark(seenGet(), s)) seenPut(); }
  function openLib(btn) { if (!DL) return; libFrom = dd.dataset.screen; libBtn = btn; libOpen = true; render(); window.scrollTo(0, 0); $('lib-q').focus(); }
  function closeLib() { libOpen = false; if (libFrom === 'cover' || !S) toCover(); else { render(); window.scrollTo(0, 0); } var kb = libKey && document.querySelector('#fight [data-lib="' + libKey + '"]'); libKey = ''; if (libBtn && libBtn.offsetParent) libBtn.focus(); else if (kb && kb.offsetParent) kb.focus(); }
  function libBuild() { return DL.build({ seen: seenGet(), all: !!metaRead().libAll, clsOpen: clsOpen, wpOpen: wpOpen, sigDone: function (id) { return Mt.achDone(metaRead(), id); } }); }
  // v1.107.1 a fight chip or the foe tip's Library button (data-lib: a row key) opens the Library at that row; Back
  // comes back to the fight. A key with no open row (a '?' row) opens nothing.
  var libKey = '';
  function libAt(key, btn) {
    if (!DL || T) return;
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
    if (!S || T || !live() || S.paused) return;
    tick();
    S.paused = true;
    save();
    if (dd.dataset.screen && dd.dataset.screen !== 'cover') { show(dd.dataset.screen); $('resume').focus(); }
  }
  // Restart turn / battle (Pause menu). Each asks first, and is counted.
  function renderRestart() {
    var s = S, inFight = !!(s && !T && s.phase === 'fight');
    $('pz-restart').hidden = !inFight;
    $('pz-rnote').hidden = !inFight;
    if (!inFight) return;
    var t = D.cantRestart(s, 'turn'), b = D.cantRestart(s, 'fight');
    $('pz-turn').disabled = !!t; $('pz-turn').title = t;
    $('pz-fight').disabled = !!b; $('pz-fight').title = b;
    $('pz-rnote').textContent = 'Same dice come back. Restarts so far: ' + (s.restarts || 0) + ' (shown on your result).' + (t && b ? ' ' + t : '');
  }
  function restart(what) {
    var s = S;
    if (D.cantRestart(s, what)) return;
    if (!window.confirm(what === 'turn' ? 'Go back to the start of this turn? It counts as a restart.' : 'Go back to the start of this fight? It counts as a restart.')) return;
    if (what === 'turn') D.restartTurn(s); else D.restartFight(s);
    recHook(function () { return DS.restarted(REC, s, what); });
    sel = -1; rr = null;
    s.paused = false;
    lastTick = Date.now();
    save();
    render();
    say(what === 'turn' ? 'Back to the start of this turn. Same dice.' : 'Back to the start of this fight. Same dice.');
  }
  // v1.33.0 All to Well: every unused die that fits goes in the well (as one by one).
  function allToWell() {
    var s = cur();
    if (T || !D.canAllWell(s)) return;
    var r = D.allToWell(s);
    if (!r.ok) return;
    sel = -1;
    if (!T) recHook(function () { return DS.played(REC, S, D.wellCard(S)); });
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    save();
    renderFight();
    var got = r.ev.filter(function (e) { return e.k === 'mana'; }).reduce(function (a, e) { return a + e.n; }, 0);
    say('All to Well: ' + r.n + (r.n === 1 ? ' die' : ' dice') + ', mana +' + got + '. You have ' + s.fight.mana + ' of ' + D.manaMax(s.fight) + '.');
  }
  // v1.33.0 Retry fight (run-over screen, after a lost fight): back to that fight's start. The loss's Pips go back
  // (you earn them again when the run ends); Stats keep the lost run. Counted as a restart.
  function retryFight() {
    var s = S;
    if (!s || D.cantRetry(s)) return;
    if (!window.confirm('Go back to the start of this fight? It counts as a restart.')) return;
    if (s.recorded && (s.pipsGot || (s.achGot && s.achGot.length))) { var mst = metaRead(); mst.pips = Math.max(0, mst.pips - (s.pipsGot || 0)); mst.earned = Math.max(0, mst.earned - (s.pipsGot || 0)); Mt.achUndo(mst, s.achGot); metaWrite(mst); }
    D.retryFight(s);
    s.recorded = false; s.pipsGot = 0; s.achGot = null;
    sel = -1; rr = null; s.paused = false;
    lastTick = Date.now();
    save();
    render();
    window.scrollTo(0, 0);
    say('Back to the start of this fight. Same dice. Restarts so far: ' + (s.restarts || 0) + '.');
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    lastTick = Date.now();
    save();
    render();
  }

  // ---- drag a die (pointer) ----
  var drag = null, swallow = false, drag0 = null;
  function overCard(x, y) {
    var el = document.elementFromPoint(x, y);
    var eq = el && el.closest && el.closest('.eq');
    return eq ? +eq.dataset.c : -1;
  }
  $('tray').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.die[data-d]');
    if (!b || e.button || rr || b.classList.contains('stuck')) return;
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
      sel = drag.d;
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
    if (c < 0 && ae && ae.closest && ae.closest('[data-aim]')) { sel = d.d; tapAim(); return; }
    if (c < 0 && ae && ae.closest && ae.closest('[data-sly]')) { sel = d.d; tapSly(); return; }   // v1.41.0
    if (c < 0 && ae && ae.closest && ae.closest('[data-flip]')) { sel = d.d; tapFlip(); return; }   // v1.63.0
    if (c >= 0) { drag0 = { left: e.clientX - 26, top: e.clientY - 60, width: 52, height: 52 }; place(d.d, c); }
    else { sel = -1; renderGear(); renderTray(); }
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
    if (kDragged) return;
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
  document.addEventListener('pointercancel', function () { if (kDrag && kDrag.ghost) { kDrag.ghost.remove(); kDrag.el.classList.remove('kgone'); } kDrag = null; });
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
    if (!S || !D.resign(S)) return;
    S.paused = false;
    finish();
  });
  // A shut room says why (the boss door, or a locked chest).
  function shutTap(g) { var why = D.shut(S, +g.dataset.n); if (why) toast(why); }
  $('fmap').addEventListener('click', function (e) {
    var sh = e.target.closest('.node.shut');
    if (sh) { shutTap(sh); return; }
    var g = e.target.closest('.node.can');
    if (!g) return;
    var n = +g.dataset.n;
    if (n === mapSel) { enterRoom(n); return; }
    mapSel = n;
    renderMap();
  });
  $('fmap').addEventListener('keydown', function (e) {
    var sh = e.target.closest && e.target.closest('.node.shut');
    if (sh && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); shutTap(sh); return; }
    var g = e.target.closest && e.target.closest('.node.can');
    if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    var n = +g.dataset.n;
    if (n === mapSel) enterRoom(n);
    else { mapSel = n; renderMap(); var ng = document.querySelector('.node[data-n="' + n + '"]'); if (ng) ng.focus(); }
  });
  $('go').addEventListener('click', function () { if (mapSel >= 0) enterRoom(mapSel); });
  $('ev-lines').addEventListener('click', function (e) { var b = e.target.closest('[data-ev]'); if (b) eventTap(+b.dataset.ev); });
  $('picks').addEventListener('click', function (e) {
    var b = e.target.closest('.pick');
    if (!b) return;
    if (S.phase === 'temper') {   // v1.94.0
      if (D.temperCan(S).indexOf(+b.dataset.i) < 0) { toast('That form is ++ already.'); shake(b); return; }
      pickSel = +b.dataset.i; renderPick(); return;
    }
    if (S.phase === 'notch') {   // v1.62.0
      var nn = D.notchAny(S, S.nOffer.list[+b.dataset.i]);
      if (nn) { toast(nn); shake(b); return; }
      pickSel = +b.dataset.i;
      if (dropSel >= 0 && D.notchWhy(S, dropSel, S.nOffer.list[pickSel])) dropSel = -1;
      renderPick();
      return;
    }
    var no = S.phase === 'path' ? '' : D.cantTake(S, +b.dataset.i);
    if (no) { toast(no); shake(b); return; }
    pickSel = +b.dataset.i;
    dropSel = -1;
    renderPick();
  });
  $('drop-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-drop]');
    if (!b) return;
    if (S.phase === 'notch') { var nw = D.notchWhy(S, +b.dataset.drop, S.nOffer.list[pickSel]); if (nw) { toast(nw); shake(b); return; } }   // v1.62.0
    dropSel = +b.dataset.drop;
    renderPick();
  });
  $('take').addEventListener('click', function () { if (S && S.phase === 'notch') cutNotch(); else if (S && S.phase === 'temper') temperGo(); else if (pickSel >= 0) take(pickSel); });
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
    if (!g || gearDrag) return;
    e.preventDefault();
    gearDrag = { p: +g.dataset.grip, id: e.pointerId };
    renderGearSheet();
  });
  document.addEventListener('pointermove', function (e) {
    if (!gearDrag || e.pointerId !== gearDrag.id) return;
    var to = gearAt(e.clientX, e.clientY);
    if (to === 0 && D.locked(S, 0)) to = 1;   // v1.25.0: nothing goes above the locked weapon
    if (to >= 0 && to !== gearDrag.p) moveGear(gearDrag.p, to);
  });
  function gearDrop(e) {
    if (!gearDrag || e.pointerId !== gearDrag.id) return;
    gearDrag = null;
    renderGearSheet();
  }
  document.addEventListener('pointerup', gearDrop);
  document.addEventListener('pointercancel', gearDrop);
  $('pass').addEventListener('click', function () { if (S && S.phase === 'notch') notchBack(); else if (S && S.phase === 'temper') temperBack(); else take(-1); });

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
  $('tsh-buy').addEventListener('click', function () { if (treeOpenId) buyNode(treeOpenId); });
  $('tsh-sw').addEventListener('click', function () { if (treeOpenId) switchPact(treeOpenId); });   // v1.88.2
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
    var s = cur(); if (!s || T) return;
    if (bagCount(s)) openArts(null, e.currentTarget); else say('Your bag is empty. Artifacts and gifts you find go here.');
  });
  $('me-use').addEventListener('click', function (e) {
    if (swallow) { swallow = false; return; }
    if (e.target.closest('[data-sly]')) { tapSly(); return; }
    // v1.69.0: a lifted die + the Flip Coin: flip it; else the sheet, at the coin.
    var fb = e.target.closest('[data-flip]');
    if (fb && sel >= 0 && S && S.phase === 'fight' && !T) { tapFlip(); return; }
    artTap(e);
  });
  $('me-kbelt').addEventListener('click', function (e) { var it = e.target.closest('[data-item]'); if (it) { itemTap(it.dataset.item); return; } if (e.target.closest('[data-herb]')) herbTap(); });
  $('continue').addEventListener('click', function () { if (live()) { S.paused = false; lastTick = Date.now(); save(); render(); } });
  $('codeform').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = D.parseCode($('code-in').value);
    $('code-err').textContent = c ? '' : 'That is not a run code. A code looks like R-48213.';
    if (c) startRun(c.code);
  });
  $('howto-other').addEventListener('click', function () { howtoAll = !howtoAll; renderHowto(dd.dataset.screen); });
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
  $('again').addEventListener('click', function () { var c = S.code; S = null; startRun(c); });
  $('tocover').addEventListener('click', toCover);
  $('ov-next').addEventListener('click', function () { var n = S.lvUp; S = null; startRun(D.randomCode(null, n, wpPick(), D.RULES_NOW)); });   // v1.153.0
  // v1.27.0 Record stats and the Stats page.
  $('rec-toggle').addEventListener('click', function () {
    if (!REC) return;
    DS.setOn(REC, !REC.on);
    recSave();
    renderRec();
    toast(REC.on ? 'Record stats is on. It starts with your next new run.' : 'Record stats is off. Runs kept so far stay in Stats.');
    if (statsOpen) renderStats();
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
    if (e.key === 'p' || e.key === 'P') { if (S && S.paused) resume(); else pause(); return; }
    // v1.82.1 Escape on Pause: closes the Resign ask if it is open, else resumes (a sheet on top takes it first).
    if (e.key === 'Escape' && !e.defaultPrevented && !$('pause-ov').hidden) { e.preventDefault(); if (!$('pz-rask').hidden) $('pz-rno').click(); else resume(); return; }
    if (gearOpen && e.key === 'Escape') { closeGear(); return; }
    var s = cur();
    if (!s || s.phase !== 'fight' || (S && S.paused && !T)) return;
    if (e.key === 'Escape' && rr) { rerollTap(); return; }
    if (e.key === 'Escape' && sel >= 0) { sel = -1; renderGear(); renderTray(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && D.isArms(s) && !T && !e.altKey && !e.ctrlKey && !e.metaKey && !libOpen) { e.preventDefault(); armsCur(s); armsGo(armsPage + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1); return; }   // v1.108.0
    if (/^[1-9]$/.test(e.key)) {
      var free = [];
      s.fight.dice.forEach(function (x, i) { if (x.on < 0) free.push(i); });
      var d = free[+e.key - 1];
      if (d != null) tapDie(d);
    }
  });

  // Hidden page, Exit, leaving: save and pause, as every game does.
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else lastTick = Date.now(); });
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
  if (DL) { var nSeen = DL.mark(seenGet(), S) + DL.backfill(seenGet(), REC); if (nSeen) seenPut(); }
  recSync();   // a recorded run that is gone (a new run in another tab, an old save) is kept as quit
  startClock();
  if (live()) {
    render();
    if (S.phase === 'fight') turnHello(false);
  } else toCover();
  if (window.FX) FX.bind();
  // Tests: a peek at the run (no effect on play).
  window.__dice = { get: function () { return S; }, tut: function () { return T; }, step: function () { return tutStep; }, rec: function () { return REC; }, meta: metaRead };
})();
