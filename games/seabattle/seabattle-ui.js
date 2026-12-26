// Sea Battle UI: two players pass one phone. Screens:
//   mode   - New game: Classic or Special weapons, plus the rules (Player 1, before placing)
//   setup  - one player places their fleet (tap or drag, Rotate, Random, Clear, Ready);
//            in Special mode it shows the weapon each ship carries this game
//   cover  - opaque, full screen, no board in the page; the next player holds
//            (or taps twice) "I'm Player N, show my board"
//   battle - the player to move sees the other sea (only their own shots) large,
//            and their own fleet small with the other player's shots
//   over   - the win banner, then both boards revealed on request
// Saved after every change (og.seabattle.v1) and always reopened on a cover.
// The cover also comes up on Pause (button, P, Esc) and whenever the page is
// hidden (app switch, lock, back), so a thumbnail or a return never shows a board.
//
// Screens part 1 of 5 (seabattle-ui*.js, in load order): saved rules, small helpers, the turn band, a sea.
(function () {
  'use strict';
  var priv = window.SeaBattleUI = {};   // names shared between the screen parts (CODE-STRUCTURE.md)
  var sb = priv.st = {};   // values more than one part reads and some part changes
  function defName() { return priv.defName.apply(this, arguments); }   // in a later part
  function defSlots() { return priv.defSlots.apply(this, arguments); }   // in a later part
  function renderBattle() { return priv.renderBattle.apply(this, arguments); }   // in a later part
  function renderSetup() { return priv.renderSetup.apply(this, arguments); }   // in a later part
  function revealBoth() { return priv.revealBoth.apply(this, arguments); }   // in a later part
  function scanBadge() { return priv.scanBadge.apply(this, arguments); }   // in a later part
  function scanText() { return priv.scanText.apply(this, arguments); }   // in a later part
  priv.P = P; priv.applyStyle = applyStyle; priv.arrows = arrows; priv.cellFromPoint = cellFromPoint;
  priv.defIcon = defIcon; priv.esc = esc; priv.inProgress = inProgress; priv.load = load; priv.mk = mk;
  priv.msg = msg; priv.named = named; priv.newSeed = newSeed; priv.nm = nm; priv.paint = paint;
  priv.gameOpts = gameOpts; priv.readRaw = readRaw; priv.readSet = readSet; priv.save = save; priv.saveSet = saveSet; priv.sea = sea;
  priv.setBand = setBand; priv.setStyle = setStyle; priv.shipName = shipName; priv.size = size;
  priv.stylePref = stylePref; priv.sunkLabel = sunkLabel;
  var KEY = 'og.seabattle.v1', SET_KEY = 'og.seabattle.settings';
  var SB = window.SeaBattle;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), band = $('band'), bandText = $('band-text'), pauseBtn = $('pause');
  var cover = $('cover'), revealBtn = $('reveal'), rvLabel = $('rv-label');
  var PASS_MS = 1800, SUNK_MS = 2400, WIN_MS = 1400, HOLD_MS = 650;

  // draft: ships placed so far; ddraft: defenses placed so far, [{ k: 'mine0' | 'aa0' ..., t, at }].
  sb.st = undefined; sb.screen = 'setup'; sb.viewer = 0; sb.draft = []; sb.ddraft = []; sb.sel = null; sb.vert = false; sb.aim = -1;
  sb.rec = false; sb.passTimer = 0; sb.guardUntil = 0; sb.focusIdx = 0; sb.shown = false; sb.cv = null;

  // ---- saved rules for the next new game ----
  // A first game opens on Special weapons with Defenses on; after that, the last choice.
  // New games draw from weapon pool v2. Rules saved before v1.15.0 have no Defenses: on.
  // The saved choices as picked (Defenses and their counts stay saved while Classic is picked).
  function readRaw() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(SET_KEY)); } catch (e) { /* default */ }
    if (!s || typeof s !== 'object') s = { mode: 'special' };
    // mode 'tiny' = 5 x 5 Classic; fleet stays the 10 x 10 or 8 x 8 pick for the other two cards.
    var c = SB.config(s.fleet === 'tiny' ? Object.assign({}, s, { fleet: 'classic' }) : s);
    var o = { fleet: c.fleet, touch: c.touch, mode: s.mode === 'tiny' ? 'tiny' : c.mode, rule: c.rule, draw: c.draw, defenses: s.defenses !== false };
    if (Number.isInteger(s.mines)) o.mines = s.mines;
    if (Number.isInteger(s.aa)) o.aa = s.aa;
    return o;
  }
  function readSet() { return SB.config(gameOpts(readRaw())); }
  // The options SB.create needs for these saved choices (the 5 x 5 card picks the 'tiny' fleet).
  function gameOpts(o) {
    return Object.assign({}, o, { fleet: o.mode === 'tiny' ? 'tiny' : o.fleet, mode: o.mode === 'tiny' ? 'classic' : o.mode, pool: 2, subWalk: SB.SUB_WALK });
  }
  function saveSet(c) { try { localStorage.setItem(SET_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function newSeed() {
    try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.floor(Math.random() * 4294967296); }
  }
  function save() {
    try {
      var o = JSON.parse(JSON.stringify(sb.st));
      o.draft = sb.st.phase === 'setup' ? sb.draft : [];
      o.ddraft = sb.st.phase === 'setup' ? sb.ddraft : [];
      o.rec = sb.rec;
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY)), s = SB.restore(g);
      if (!s) return false;
      sb.st = s; sb.rec = !!g.rec;
      sb.draft = Array.isArray(g.draft) ? g.draft.filter(function (x) {
        var d = x && SB.shipDef(sb.st.cfg, x.id);
        return d && d.len === x.len && Number.isInteger(x.r) && Number.isInteger(x.c);
      }).map(function (x) { return { id: x.id, len: x.len, r: x.r, c: x.c, v: !!x.v }; }) : [];
      if (sb.draft.some(function (x) { return SB.check(sb.draft, x, sb.st.cfg); })) sb.draft = [];
      var slots = defSlots();
      sb.ddraft = Array.isArray(g.ddraft) ? g.ddraft.filter(function (x) {
        return x && slots.some(function (k) { return k.k === x.k && k.t === x.t; });
      }).map(function (x) { return { k: x.k, t: x.t, at: x.at }; }) : [];
      if (sb.ddraft.some(function (x) { return SB.checkDef(sb.st.cfg, sb.draft, sb.ddraft, x); })) sb.ddraft = [];
      return true;
    } catch (e) { return false; }
  }

  // ---- small helpers ----
  function P(p) { return 'Player ' + (p + 1); }
  function mk(p, cls) {
    return '<svg class="mk p' + p + (cls ? ' ' + cls : '') + '" viewBox="0 0 20 20" aria-hidden="true">' +
      (p === 0 ? '<circle cx="10" cy="10" r="7.5"/>' : '<path d="M10 2.2 18.4 17.3H1.6Z"/>') + '</svg>';
  }
  var X_SVG = '<svg class="x" viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 2.2 7.8 7.8M7.8 2.2 2.2 7.8"/></svg>';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function size() { return sb.st.cfg.size; }
  function nm(i) { return SB.name(i, size()); }
  function shipName(id) { var d = SB.shipDef(sb.st.cfg, id); return d ? d.name : ''; }
  function sunkLabel(id) { var d = SB.shipDef(sb.st.cfg, id); return 'Sunk: ' + d.name + ' (' + d.len + ')'; }
  function inProgress() { return sb.st.phase === 'battle' || (sb.st.phase === 'setup' && (sb.draft.length > 0 || sb.ddraft.length > 0 || sb.st.turn === 1)); }

  var toastEl = document.createElement('p'), toastT = 0;
  toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  function toast(msg) {
    toastEl.textContent = msg;
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }
  function msg(t, cls) {
    var m = $('msg');
    if (!m) return;
    m.className = 'msg' + (cls ? ' ' + cls : '');
    m.innerHTML = '<span>' + t + '</span>';   // one inline run, so bold words stay in the sentence
  }

  // Draw the current screen again (ship style or forced colours changed).
  function redraw() {
    if (sb.screen === 'setup') renderSetup();
    else if (sb.screen === 'battle') renderBattle();
    else if (sb.screen === 'over' && $('both') && !$('both').hidden) revealBoth();
  }

  // ---- the turn band: who is playing, in their colour and with their marker ----
  function setBand(p, text) {
    band.hidden = false;
    band.className = 'band p' + p;
    band.dataset.p = String(p);
    $('sb').className = 'sb p' + p;
    bandText.innerHTML = mk(p) + '<span>' + esc(text) + '</span>';
    pauseBtn.hidden = sb.st.phase === 'over' || sb.screen === 'mode';
  }

  // ---- a sea: column letters, row numbers, a square per cell ----
  // kind: 'own' (setup), 'target' (battle, buttons) or 'view' (small or summary, not interactive).
  function sea(kind, label) {
    var n = size(), wrap = document.createElement('div');
    wrap.className = 'sea sea-' + kind;
    wrap.style.setProperty('--n', n);
    var h = '<div class="lab corner" aria-hidden="true"></div><div class="lab cols" aria-hidden="true">';
    for (var c = 0; c < n; c++) h += '<span>' + SB.COLS[c] + '</span>';
    h += '</div><div class="lab rows" aria-hidden="true">';
    for (var r = 0; r < n; r++) h += '<span>' + (r + 1) + '</span>';
    h += '</div>';
    wrap.innerHTML = h;
    var g = document.createElement('div');
    g.className = 'grid';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    var tag = kind === 'view' ? 'span' : 'button';
    for (var i = 0; i < n * n; i++) {
      var b = document.createElement(tag);
      b.className = 'cell';
      b.dataset.i = String(i);
      if (tag === 'button') { b.type = 'button'; b.tabIndex = i === sb.focusIdx ? 0 : -1; }
      g.appendChild(b);
    }
    if (kind === 'view') g.setAttribute('role', 'img');
    wrap.appendChild(g);
    return wrap;
  }
  function cellsOf(wrap) { return Array.prototype.slice.call(wrap.querySelectorAll('.cell')); }
  // Outline sides for each cell of a ship: e (edge) classes where the next cell is not the same ship.
  function edges(ship) {
    var n = size(), cs = SB.cells(ship, n), out = {};
    cs.forEach(function (i, k) {
      var e = [];
      if (ship.v) { e.push('el', 'er'); if (k === 0) e.push('et'); if (k === cs.length - 1) e.push('eb'); }
      else { e.push('et', 'eb'); if (k === 0) e.push('el'); if (k === cs.length - 1) e.push('er'); }
      out[i] = e;
    });
    return out;
  }
  // Defense marks, drawn in a 10 x 10 box: a sea mine (a ball with 4 horns) and an AA turret
  // (a dome with two barrels up). Same stroke as the weapon icons.
  var DEF_SVG = {
    mine: '<circle cx="5" cy="5.4" r="2.6"/><path d="M5 1.2v1.6M5 8v1.4M1 5.4h1.4M7.6 5.4H9M2.3 2.6l1 1M7.7 2.6l-1 1"/>',
    aa: '<path d="M1.6 8.8h6.8M2.6 8.8a2.4 2.4 0 0 1 4.8 0"/><path d="M4.1 6.6 2.8 1.6M5.9 6.6l1.3-5"/>'
  };
  // Sketch style: the hand-drawn marks from sketch.js; Simple (or no Rough.js): the line marks below.
  function defIcon(t, cls) {
    if (typeof sketchOn === 'function' && sketchOn() && SK && SK.def) return SK.def(t, cls || 'dic');
    return '<svg class="' + (cls || 'dic') + '" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' + DEF_SVG[t] + '</svg>';
  }
  var DEF_STATE = { stop: 'used up', null: 'used up', shot: 'destroyed' };
  // Paint a sea from what is known. ships: drawn ships (own fleet, or sunk ones on a target),
  // shots: cells fired at on this sea, by the other player; fleet: the real ships under it (for hit/miss).
  // defs: defenses to draw on it ({ t, at, end? }: the owner's, or the ones the attacker has seen);
  // guard: shade the rows each live AA turret guards (the owner's view only).
  function paint(wrap, o) {
    var n = size(), els = cellsOf(wrap), map = {}, sunk = {}, dmap = {}, guard = {};
    (o.defs || []).forEach(function (d) {
      dmap[d.at] = d;
      if (o.guard && d.t === 'aa' && !d.end) SB.guardCells(sb.st.cfg, d.at).forEach(function (i) { guard[i] = 1; });
    });
    (o.ships || []).forEach(function (s) {
      var e = edges(s);
      for (var i in e) map[i] = { ship: s, e: e[i] };
    });
    (o.sunk || []).forEach(function (s) { SB.cells(s, n).forEach(function (i) { sunk[i] = s; }); });
    // Radar, Sonar and Scout results: the latest per square picked. Salvo picks: number at the picked square.
    var scan = {}, pv = {}, pick = {}, pickAt = {};
    (o.scans || []).forEach(function (x) { scan[x.at] = x; });
    (o.pv || []).forEach(function (i) { pv[i] = 1; });
    (o.picks || []).forEach(function (q, k) {
      SB.area(sb.st.cfg, q.w, q.at, q.dir, q.at2).forEach(function (i) { if (!sb.RUN[q.w] || o.shots.indexOf(i) < 0) pick[i] = 1; });
      pickAt[q.at] = k + 1;
      if (q.w === 'twin') pickAt[q.at2] = k + 1;
    });
    els.forEach(function (el, i) {
      var shot = o.shots.indexOf(i) >= 0, hit = shot && !!SB.shipAt(o.fleet || [], i, n), m = map[i];
      var cls = 'cell';
      if (m) cls += ' ship ' + m.e.join(' ');
      if (sunk[i]) cls += ' sunk';
      if (shot) cls += hit ? ' hit' : ' miss';
      if (o.last && o.last[i]) cls += ' last';
      if (o.aim === i || o.aim2 === i) cls += ' aim';
      if (pv[i]) cls += sb.INFO[o.pvKind] ? ' pv pv-scan' : sb.RANDOM[o.pvKind] ? ' pv pv-depth' :
        sb.RUN[o.pvKind] ? ' pv pv-run ' + (o.pvDir === 'right' ? 'pv-l' : 'pv-r') : ' pv';
      if (o.pvCol && o.pvCol[i]) cls += ' pv-col pv-' + o.pvCol[i];
      if (guard[i]) cls += ' guard';
      var dd = dmap[i];
      if (dd) cls += ' def def-' + dd.t + (dd.end ? ' def-' + (dd.end === 'shot' ? 'gone' : 'used') : '');
      if (pick[i]) cls += ' pick';
      if (scan[i] != null) cls += ' scan';
      if (o.ghost && o.ghost.cells.indexOf(i) >= 0) cls += o.ghost.bad ? ' ghost bad' : ' ghost';
      if (o.sel && ((m && m.ship.id === o.sel) || (dd && dd.k === o.sel))) cls += ' sel';
      el.className = cls;
      el.innerHTML = (dd ? defIcon(dd.t) : '') + (hit ? X_SVG : '') + (scan[i] != null ? scanBadge(scan[i]) : '') +
        (pickAt[i] ? '<span class="pick-n" aria-hidden="true">' + pickAt[i] + '</span>' : '');
      if (el.tagName === 'BUTTON') {
        var t = nm(i) + ', ';
        if (o.kind === 'target') {
          t += shot ? (sunk[i] ? 'sunk ' + sunk[i].name : hit ? 'hit' : 'miss') : 'not fired at';
          if (dd) t += ', ' + defName(dd.t).toLowerCase() + ' ' + DEF_STATE[dd.end];
          if (scan[i] != null) t += ', ' + scanText(scan[i]);
          if (pickAt[i]) t += ', salvo pick ' + pickAt[i] + ', tap to take it back';
          else if (pick[i]) t += ', in your salvo';
          if (o.aim === i || o.aim2 === i) t += ', aimed, tap again to confirm';
          else if (pv[i]) t += ', in the target area';
        } else {
          t += m ? shipName(m.ship.id) + (o.sel === m.ship.id ? ', picked up' : '') : dd ? defName(dd.t) + (o.sel === dd.k ? ', picked up' : '') : 'water';
          if (guard[i]) t += ', guarded by an AA turret';
        }
        el.setAttribute('aria-label', t);
        el.tabIndex = i === sb.focusIdx ? 0 : -1;
      }
    });
    sketchLayer(wrap, o, sunk);
  }
  // Ship style: Sketch (hand-drawn ships over the squares) or Simple (tinted squares).
  // Sketch needs Rough.js and is off in forced colours (Windows high contrast): Simple there.
  var STYLE_KEY = 'og.seabattle.style', SK = window.SBSketch;
  var fcq = window.matchMedia ? window.matchMedia('(forced-colors: active)') : null;
  function stylePref() { try { return localStorage.getItem(STYLE_KEY) === 'simple' ? 'simple' : 'sketch'; } catch (e) { return 'sketch'; } }
  function sketchOn() { return !!SK && stylePref() === 'sketch' && !(fcq && fcq.matches); }
  function applyStyle() { document.documentElement.setAttribute('data-ships', sketchOn() ? 'sketch' : 'simple'); }
  function setStyle(v) {
    try { localStorage.setItem(STYLE_KEY, v); } catch (e) { /* ignore */ }
    applyStyle(); redraw();
  }
  if (fcq && fcq.addEventListener) fcq.addEventListener('change', function () { applyStyle(); redraw(); });
  // Draw the ships on a sea: one sketch per ship, over exactly its squares. Only the ships
  // passed in (own fleet, or sunk ones on a target), never any other.
  function sketchLayer(wrap, o, sunk) {
    var g = wrap.querySelector('.grid'), lay = g.querySelector('.sk-layer');
    if (!sketchOn()) { if (lay) lay.remove(); return; }
    var list = (o.ships || []).map(function (s) {
      var down = SB.cells(s, size()).every(function (i) { return !!sunk[i]; });
      return { s: s, cls: (o.sel === s.id ? 'sel' : '') + (down ? ' sunk' : '') };
    });
    var gh = o.ghost && o.ghost.ship && o.ghost.cells.length === o.ghost.ship.len ? o.ghost : null;
    if (gh) list.push({ s: gh.ship, cls: gh.bad ? 'ghost bad' : 'ghost' });
    var key = list.map(function (x) { return [x.s.id, x.s.r, x.s.c, x.s.v ? 1 : 0, x.cls].join(); }).join('|');
    if (lay && lay.dataset.key === key) return;
    if (!lay) {
      lay = document.createElement('div');
      lay.className = 'sk-layer'; lay.setAttribute('aria-hidden', 'true');
      g.appendChild(lay);
    }
    lay.dataset.key = key;
    lay.innerHTML = list.map(function (x) {
      var s = x.s, down = / sunk/.test(x.cls);
      return '<div class="skp ' + x.cls + '" data-id="' + s.id + '" data-v="' + (s.v ? 1 : 0) + '" data-len="' + s.len + '" style="grid-row:' + (s.r + 1) + ' / span ' + (s.v ? s.len : 1) +
        ';grid-column:' + (s.c + 1) + ' / span ' + (s.v ? 1 : s.len) + '">' + SK.svg(s.id, s.len, s.v) +
        (down ? SK.strike(s.len, s.v) + '<span class="sk-tag">sunk</span>' : '') + '</div>';
    }).join('');
  }
  function named(ships) { return ships.map(function (s) { return { id: s.id, len: s.len, r: s.r, c: s.c, v: s.v, name: shipName(s.id) }; }); }
  // Arrow keys move between squares; Enter or Space taps (they are buttons).
  function arrows(g, onMove) {
    g.addEventListener('keydown', function (e) {
      var n = size(), d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      var v = sb.focusIdx + d;
      if (v < 0 || v >= n * n || (Math.abs(d) === 1 && Math.floor(v / n) !== Math.floor(sb.focusIdx / n))) return;
      sb.focusIdx = v;
      if (onMove) onMove(v);
      cellsOf(g).forEach(function (el, i) { el.tabIndex = i === v ? 0 : -1; });
      g.querySelector('.cell[data-i="' + v + '"]').focus();
    });
  }
  function cellFromPoint(g, x, y) {
    var r = g.getBoundingClientRect(), n = size();
    if (x < r.left || y < r.top || x >= r.right || y >= r.bottom) return -1;
    var c = Math.floor((x - r.left) / (r.width / n)), rr = Math.floor((y - r.top) / (r.height / n));
    return rr * n + c;
  }


  priv.$ = $; priv.HOLD_MS = HOLD_MS; priv.PASS_MS = PASS_MS; priv.SB = SB; priv.SK = SK; priv.SUNK_MS = SUNK_MS;
  priv.WIN_MS = WIN_MS; priv.cover = cover; priv.pauseBtn = pauseBtn; priv.revealBtn = revealBtn;
  priv.rvLabel = rvLabel; priv.stage = stage; priv.toastEl = toastEl;
})();
