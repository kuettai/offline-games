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
(function () {
  'use strict';
  var KEY = 'og.seabattle.v1', SET_KEY = 'og.seabattle.settings';
  var SB = window.SeaBattle;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), band = $('band'), bandText = $('band-text'), pauseBtn = $('pause');
  var cover = $('cover'), revealBtn = $('reveal'), rvLabel = $('rv-label');
  var PASS_MS = 1800, SUNK_MS = 2400, WIN_MS = 1400, HOLD_MS = 650;

  // draft: ships placed so far; ddraft: defenses placed so far, [{ k: 'mine0' | 'aa0' ..., t, at }].
  var st, screen = 'setup', viewer = 0, draft = [], ddraft = [], sel = null, vert = false, aim = -1;
  var rec = false, passTimer = 0, guardUntil = 0, focusIdx = 0, shown = false, cv = null;

  // ---- saved rules for the next new game ----
  // A first game opens on Special weapons with Defenses on; after that, the last choice.
  // New games draw from weapon pool v2. Rules saved before v1.15.0 have no Defenses: on.
  // The saved choices as picked (Defenses and their counts stay saved while Classic is picked).
  function readRaw() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(SET_KEY)); } catch (e) { /* default */ }
    if (!s || typeof s !== 'object') s = { mode: 'special' };
    var c = SB.config(s), o = { fleet: c.fleet, touch: c.touch, mode: c.mode, rule: c.rule, draw: c.draw, defenses: s.defenses !== false };
    if (Number.isInteger(s.mines)) o.mines = s.mines;
    if (Number.isInteger(s.aa)) o.aa = s.aa;
    return o;
  }
  function readSet() { return SB.config(Object.assign(readRaw(), { pool: 2, subWalk: SB.SUB_WALK })); }
  function saveSet(c) { try { localStorage.setItem(SET_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function newSeed() {
    try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.floor(Math.random() * 4294967296); }
  }
  function save() {
    try {
      var o = JSON.parse(JSON.stringify(st));
      o.draft = st.phase === 'setup' ? draft : [];
      o.ddraft = st.phase === 'setup' ? ddraft : [];
      o.rec = rec;
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY)), s = SB.restore(g);
      if (!s) return false;
      st = s; rec = !!g.rec;
      draft = Array.isArray(g.draft) ? g.draft.filter(function (x) {
        var d = x && SB.shipDef(st.cfg, x.id);
        return d && d.len === x.len && Number.isInteger(x.r) && Number.isInteger(x.c);
      }).map(function (x) { return { id: x.id, len: x.len, r: x.r, c: x.c, v: !!x.v }; }) : [];
      if (draft.some(function (x) { return SB.check(draft, x, st.cfg); })) draft = [];
      var slots = defSlots();
      ddraft = Array.isArray(g.ddraft) ? g.ddraft.filter(function (x) {
        return x && slots.some(function (k) { return k.k === x.k && k.t === x.t; });
      }).map(function (x) { return { k: x.k, t: x.t, at: x.at }; }) : [];
      if (ddraft.some(function (x) { return SB.checkDef(st.cfg, draft, ddraft, x); })) ddraft = [];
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
  function size() { return st.cfg.size; }
  function nm(i) { return SB.name(i, size()); }
  function shipName(id) { var d = SB.shipDef(st.cfg, id); return d ? d.name : ''; }
  function sunkLabel(id) { var d = SB.shipDef(st.cfg, id); return 'Sunk: ' + d.name + ' (' + d.len + ')'; }
  function inProgress() { return st.phase === 'battle' || (st.phase === 'setup' && (draft.length > 0 || ddraft.length > 0 || st.turn === 1)); }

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
    if (screen === 'setup') renderSetup();
    else if (screen === 'battle') renderBattle();
    else if (screen === 'over' && $('both') && !$('both').hidden) revealBoth();
  }

  // ---- the turn band: who is playing, in their colour and with their marker ----
  function setBand(p, text) {
    band.hidden = false;
    band.className = 'band p' + p;
    band.dataset.p = String(p);
    $('sb').className = 'sb p' + p;
    bandText.innerHTML = mk(p) + '<span>' + esc(text) + '</span>';
    pauseBtn.hidden = st.phase === 'over' || screen === 'mode';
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
      if (tag === 'button') { b.type = 'button'; b.tabIndex = i === focusIdx ? 0 : -1; }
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
      if (o.guard && d.t === 'aa' && !d.end) SB.guardCells(st.cfg, d.at).forEach(function (i) { guard[i] = 1; });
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
      SB.area(st.cfg, q.w, q.at, q.dir, q.at2).forEach(function (i) { if (!RUN[q.w] || o.shots.indexOf(i) < 0) pick[i] = 1; });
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
      if (pv[i]) cls += INFO[o.pvKind] ? ' pv pv-scan' : RANDOM[o.pvKind] ? ' pv pv-depth' :
        RUN[o.pvKind] ? ' pv pv-run ' + (o.pvDir === 'right' ? 'pv-l' : 'pv-r') : ' pv';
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
        el.tabIndex = i === focusIdx ? 0 : -1;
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
      var v = focusIdx + d;
      if (v < 0 || v >= n * n || (Math.abs(d) === 1 && Math.floor(v / n) !== Math.floor(focusIdx / n))) return;
      focusIdx = v;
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

  // =================== mode: New game ===================
  // Classic or Special weapons as two big cards, then the rules, each with one line.
  // Nothing is placed yet, so no board is on this screen.
  var RULE_TEXT = {
    normal: ['Normal', 'One shot or one weapon a turn.'],
    salvo: ['Salvo', 'One shot for each of your ships afloat, fired together.'],
    again: ['Hit = shoot again', 'A hit gives you another go.'],
    pity: ['Pity', 'Lose a ship, and your next turn has 2 shots.']
  };
  var choice = null;
  function radio(name, val, on, title, line) {
    return '<label class="opt"><input type="radio" name="' + name + '" value="' + val + '" id="' + name.charAt(0) + '-' + val + '"' +
      (on ? ' checked' : '') + '><span class="opt-t"><b>' + title + '</b><span>' + line + '</span></span></label>';
  }
  function mcIcon(w) {
    return '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICONS[w] + '</svg>';
  }
  function showChooser() {
    screen = 'mode'; viewer = 0; targetSea = ownSea = setupSea = null;
    choice = readRaw();
    setBand(0, 'New game');
    var c = SB.config(choice), sp = c.mode === 'special', dc = defCounts(choice);
    stage.innerHTML = '<div class="chooser" id="chooser">' +
      '<fieldset class="modes"><legend class="sr-only">Mode</legend>' +
      '<label class="modecard"><input type="radio" name="mode" value="classic" id="m-classic"' + (sp ? '' : ' checked') + '>' + mcIcon('shot') +
        '<b>Classic</b><span>One square a shot. The game you know.</span></label>' +
      '<label class="modecard"><input type="radio" name="mode" value="special" id="m-special"' + (sp ? ' checked' : '') + '>' + mcIcon('cross') +
        '<b>Special weapons</b><span>Each ship carries a weapon, drawn at random.</span></label>' +
      '</fieldset>' +
      '<fieldset class="opts"><legend>Fleet</legend>' +
        radio('fleet', 'classic', c.fleet === 'classic', '10 × 10', '5 ships: Carrier 5, Battleship 4, Cruiser 3, Submarine 3, Destroyer 2.') +
        radio('fleet', 'small', c.fleet === 'small', 'Small fleet, 8 × 8', '4 ships, no Carrier. A shorter game.') +
        '<label class="opt opt-check"><input type="checkbox" id="o-touch"' + (c.touch ? ' checked' : '') + '><span class="opt-t"><b>Ships may touch</b>' +
        '<span>Ships may lie side by side. Off: water all round each ship.</span></span></label>' +
      '</fieldset>' +
      '<fieldset class="opts"><legend>Turn rule</legend>' +
        SB.RULES.map(function (r) { return radio('turn', r, c.rule === r, RULE_TEXT[r][0], RULE_TEXT[r][1]); }).join('') +
      '</fieldset>' +
      '<fieldset class="opts" id="drawset"' + (sp ? '' : ' hidden') + '><legend>Weapon draw</legend>' +
        radio('draw', 'same', c.draw === 'same', 'Same for both', 'Both fleets get the same weapons. Fair.') +
        radio('draw', 'own', c.draw === 'own', 'Each player own', 'Each player draws their own weapons.') +
      '</fieldset>' +
      '<fieldset class="opts" id="defset"' + (sp ? '' : ' hidden') + '><legend>Defenses</legend>' +
        radio('def', 'on', choice.defenses, 'On', 'Each player hides sea mines and AA turrets on their own sea.') +
        radio('def', 'off', !choice.defenses, 'Off', 'Ships and weapons only.') +
        '<div class="counts" id="counts"' + (choice.defenses ? '' : ' hidden') + '>' + counter('mines', 'Sea mines', dc.mines, SB.DEFS.mine[0]) +
        counter('aa', 'AA turrets', dc.aa, SB.DEFS.aa[0]) + '</div>' +
      '</fieldset>' +
      (SK ? '<fieldset class="opts"><legend>Ship style</legend>' +
        radio('ships', 'sketch', stylePref() === 'sketch', 'Sketch', 'Hand-drawn ships on the sea.') +
        radio('ships', 'simple', stylePref() === 'simple', 'Simple', 'Plain shaded squares.') + '</fieldset>' : '') +
      '<button id="start" class="btn primary ready" type="button">Place ships</button></div>';
    var box = $('chooser');
    box.addEventListener('change', function (e) {
      var t = e.target, o = choice;
      if (t.name === 'ships') { setStyle(t.value); return; }
      if (t.name === 'mode') o.mode = t.value;
      else if (t.name === 'fleet') { o.fleet = t.value; delete o.mines; delete o.aa; }   // each fleet has its own default counts
      else if (t.name === 'turn') o.rule = t.value;
      else if (t.name === 'draw') o.draw = t.value;
      else if (t.name === 'def') o.defenses = t.value === 'on';
      else if (t.id === 'o-touch') o.touch = t.checked;
      $('drawset').hidden = $('defset').hidden = o.mode !== 'special';
      $('counts').hidden = !o.defenses;
      showCounts();
      saveSet(o);
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.step');
      if (!b) return;
      var k = b.dataset.k, dc = defCounts(choice), v = dc[k] + (+b.dataset.d), max = k === 'mines' ? SB.DEFS.mine[0] : SB.DEFS.aa[0];
      if (v < 0 || v > max) return;
      choice[k] = v;
      showCounts();
      saveSet(choice);
    });
    $('start').addEventListener('click', startGame);
  }
  // Defense counts for these choices: the picked ones, else the fleet's defaults.
  function defCounts(o) {
    var c = SB.config({ fleet: o.fleet, mode: 'special', defenses: true, mines: o.mines, aa: o.aa });
    return { mines: c.mines, aa: c.aa };
  }
  function counter(k, title, v, max) {
    return '<div class="count" data-k="' + k + '"><span class="ct-t"><b>' + title + '</b><span>0 to ' + max + ' each</span></span>' +
      '<span class="stepper"><button type="button" class="btn step" data-k="' + k + '" data-d="-1" aria-label="One ' + (k === 'mines' ? 'sea mine' : 'AA turret') + ' fewer">' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12"/></svg></button>' +
      '<output id="n-' + k + '" aria-live="polite">' + v + '</output>' +
      '<button type="button" class="btn step" data-k="' + k + '" data-d="1" aria-label="One ' + (k === 'mines' ? 'sea mine' : 'AA turret') + ' more">' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12M12 6v12"/></svg></button></span></div>';
  }
  function showCounts() {
    var dc = defCounts(choice);
    ['mines', 'aa'].forEach(function (k) {
      var max = k === 'mines' ? SB.DEFS.mine[0] : SB.DEFS.aa[0];
      $('n-' + k).textContent = dc[k];
      $('counts').querySelector('.step[data-k="' + k + '"][data-d="-1"]').disabled = dc[k] <= 0;
      $('counts').querySelector('.step[data-k="' + k + '"][data-d="1"]').disabled = dc[k] >= max;
    });
  }
  // Start placing with the chosen rules and a new seed (a new weapon draw). Ships already
  // placed stay when they still fit the rules.
  function startGame() {
    var keep = draft.slice(), old = st.cfg;
    var dc = defCounts(choice);
    st = SB.create({ fleet: choice.fleet, touch: choice.touch, mode: choice.mode, rule: choice.rule, draw: choice.draw, seed: newSeed(),
      pool: 2, subWalk: SB.SUB_WALK, defenses: choice.defenses, mines: dc.mines, aa: dc.aa });
    draft = old.fleet === st.cfg.fleet && !keep.some(function (x) { return SB.check(keep, x, st.cfg); }) ? keep : [];
    ddraft = [];
    sel = null; rec = false;
    saveSet(choice); save();
    showSetup(0);
    window.scrollTo(0, 0);
  }
  function rulesText(c) {
    var t = (c.fleet === 'small' ? 'Small fleet, 8 × 8' : '10 × 10') + '. ' + (c.mode === 'special' ? 'Special weapons' : 'Classic');
    t += c.touch ? '. Ships may touch' : '';
    if (c.defenses) t += '. Defenses: ' + c.mines + (c.mines === 1 ? ' sea mine, ' : ' sea mines, ') + c.aa + (c.aa === 1 ? ' AA turret' : ' AA turrets');
    return t + '. ' + RULE_TEXT[c.rule][0] + ': ' + RULE_TEXT[c.rule][1].charAt(0).toLowerCase() + RULE_TEXT[c.rule][1].slice(1);
  }

  // =================== setup ===================
  var setupSea = null, ghost = null, drag = null, eatClick = false;
  function showSetup(p) {
    screen = 'setup'; viewer = p; aim = -1; ghost = null; drag = null;
    if (sel && !SB.shipDef(st.cfg, sel)) sel = null;
    if (!sel) sel = nextUnplaced();
    setBand(p, P(p) + ', place your ships');
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>';
    setupSea = sea('own', P(p) + '\u2019s sea. Pick a ship, then tap where its front goes.');
    stage.appendChild(setupSea);
    var tray = document.createElement('div');
    tray.className = 'fleet-tray'; tray.id = 'tray';
    tray.setAttribute('role', 'group'); tray.setAttribute('aria-label', 'Your ships');
    SB.shipsOf(st.cfg).forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn shipbtn'; b.dataset.id = d.id;
      b.innerHTML = '<span class="sn">' + d.name + '</span><span class="blocks" aria-hidden="true">' + new Array(d.len + 1).join('<i></i>') + '</span>' +
        (SK ? '<span class="sk-mini" style="--len:' + d.len + '">' + SK.svg(d.id, d.len, false) + '</span>' : '');
      tray.appendChild(b);
    });
    stage.appendChild(tray);
    if (st.cfg.defenses && defSlots().length) {
      var dtray = document.createElement('div');
      dtray.className = 'def-tray'; dtray.id = 'dtray';
      dtray.setAttribute('role', 'group'); dtray.setAttribute('aria-label', 'Your defenses');
      dtray.innerHTML = '<p class="dt-h">Your defenses <span class="muted">hidden from ' + P(1 - p) + '</span></p>' + defSlots().map(function (x) {
        return '<button type="button" class="btn defbtn" data-k="' + x.k + '" data-t="' + x.t + '">' + defIcon(x.t) + '<span>' + defName(x.t) + '</span></button>';
      }).join('');
      stage.appendChild(dtray);
      dtray.addEventListener('click', function (e) {
        var b = e.target.closest('.defbtn');
        if (!b) return;
        sel = sel === b.dataset.k ? null : b.dataset.k;
        ghost = null;
        renderSetup(); say();
      });
    }
    var tools = document.createElement('div');
    tools.className = 'tools';
    tools.innerHTML =
      '<button id="rotate" class="btn" type="button" title="Turn the picked ship (R)"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg> Rotate</button>' +
      '<button id="random" class="btn" type="button"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></svg> Random</button>' +
      '<button id="clear" class="btn" type="button"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg> Clear</button>' +
      '<button id="new" class="btn" type="button" aria-label="New game"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg> New</button>';
    stage.appendChild(tools);
    var ready = document.createElement('button');
    ready.id = 'ready'; ready.type = 'button'; ready.className = 'btn primary ready';
    ready.innerHTML = 'Ready: hide my ships';
    stage.appendChild(ready);
    if (special()) stage.insertBefore(loadoutEl(p), tools);
    var rl = document.createElement('p');
    rl.className = 'rules-line';
    rl.innerHTML = '<span>Rules: ' + esc(rulesText(st.cfg)) + '</span>' +
      (p === 0 && st.turn === 0 ? ' <button type="button" class="linkbtn" id="change">Change rules</button>' : '');
    stage.appendChild(rl);
    if ($('change')) $('change').addEventListener('click', function () { showChooser(); });
    if (SK) {
      var sl = document.createElement('p');
      sl.className = 'style-line'; sl.id = 'style-line';
      sl.innerHTML = '<span id="style-l">Ship style</span><span class="seg" role="group" aria-labelledby="style-l">' +
        '<button type="button" class="btn" data-style="sketch">Sketch</button><button type="button" class="btn" data-style="simple">Simple</button></span>';
      stage.appendChild(sl);
      sl.addEventListener('click', function (e) { var b = e.target.closest('[data-style]'); if (b) setStyle(b.dataset.style); });
    }
    var g = setupSea.querySelector('.grid');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.cell');
      if (!b || eatClick) { eatClick = false; return; }
      focusIdx = +b.dataset.i;
      tapSetup(+b.dataset.i);
    });
    arrows(g, function () { if (sel) preview(focusIdx, 0); });
    g.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.cell');
      if (!b) return;
      var i = +b.dataset.i, s = shipOn(i);
      if (!s) return;
      drag = { id: s.id, off: SB.cells(s, size()).indexOf(i), v: s.v, x: e.clientX, y: e.clientY, moved: false };
    });
    g.addEventListener('pointermove', function (e) {
      if (drag) return;
      if (e.pointerType === 'mouse' && sel) preview(cellFromPoint(g, e.clientX, e.clientY), 0);
    });
    g.addEventListener('pointerleave', function () { if (!drag && ghost) { ghost = null; renderSetup(); } });
    tray.addEventListener('click', function (e) {
      var b = e.target.closest('.shipbtn');
      if (!b || eatClick) { eatClick = false; return; }
      sel = sel === b.dataset.id ? null : b.dataset.id;
      renderSetup();
      say();
    });
    tray.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.shipbtn');
      if (!b) return;
      var s = placed(b.dataset.id);
      drag = { id: b.dataset.id, off: 0, v: s ? s.v : vert, x: e.clientX, y: e.clientY, moved: false };
    });
    $('rotate').addEventListener('click', rotate);
    $('random').addEventListener('click', function () {
      draft = SB.random(st.cfg); sel = null; ghost = null;
      var slots = defSlots();
      ddraft = SB.randomDefs(st.cfg, draft).map(function (d, k) { return { k: slots[k].k, t: d.t, at: d.at }; });
      save(); renderSetup();
      msg((st.cfg.defenses ? 'Ships and defenses' : 'Ships') + ' placed at random. Press Ready, or move them.');
    });
    $('clear').addEventListener('click', function () {
      draft = []; ddraft = []; sel = nextUnplaced(); ghost = null;
      save(); renderSetup(); say();
    });
    ready.addEventListener('click', onReady);
    $('new').addEventListener('click', onNew);
    renderSetup();
    say();
  }
  // Dragging works from the tray and from a placed ship, anywhere on the page.
  document.addEventListener('pointermove', function (e) {
    if (!drag || screen !== 'setup') return;
    if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 8) return;
    drag.moved = true;
    sel = drag.id;
    preview(cellFromPoint(setupSea.querySelector('.grid'), e.clientX, e.clientY), drag.off, drag.v);
  });
  document.addEventListener('pointerup', function (e) {
    if (!drag || screen !== 'setup') { drag = null; return; }
    var d = drag;
    drag = null;
    if (!d.moved) return;   // a plain tap: the click handler does it
    eatClick = true;
    setTimeout(function () { eatClick = false; }, 0);
    var i = cellFromPoint(setupSea.querySelector('.grid'), e.clientX, e.clientY);
    ghost = null;
    if (i < 0) { renderSetup(); say(); return; }
    put(d.id, bow(i, d.off, d.v), d.v);
  });
  document.addEventListener('pointercancel', function () { if (drag) { drag = null; ghost = null; if (screen === 'setup') renderSetup(); } });

  function placed(id) { return draft.filter(function (s) { return s.id === id; })[0] || null; }
  function shipOn(i) { return SB.shipAt(draft, i, size()); }
  // Defenses to place this game, in order: the sea mines, then the AA turrets.
  function defSlots() {
    var out = [], k;
    for (k = 0; k < st.cfg.mines; k++) out.push({ k: 'mine' + k, t: 'mine' });
    for (k = 0; k < st.cfg.aa; k++) out.push({ k: 'aa' + k, t: 'aa' });
    return out;
  }
  function isDef(k) { return /^(mine|aa)\d$/.test(k || ''); }
  function dPlaced(k) { return ddraft.filter(function (d) { return d.k === k; })[0] || null; }
  function defOn(i) { return ddraft.filter(function (d) { return d.at === i; })[0] || null; }
  function defName(t) { return t === 'mine' ? 'Sea mine' : 'AA turret'; }
  function nextUnplaced() {
    var d = SB.shipsOf(st.cfg).filter(function (x) { return !placed(x.id); })[0];
    if (d) return d.id;
    var k = defSlots().filter(function (x) { return !dPlaced(x.k); })[0];
    return k ? k.k : null;
  }
  // A ship on a square that holds a defense is refused.
  function onDef(s) { return (SB.cells(s, size()) || []).some(function (i) { return !!defOn(i); }); }
  function bow(i, off, v) { var n = size(); return v ? i - off * n : i - off; }
  function cand(id, at, v) {
    var d = SB.shipDef(st.cfg, id), n = size();
    return { id: id, len: d.len, r: Math.floor(at / n), c: at % n, v: !!v };
  }
  // A cell index for the bow can wrap a row when dragging across; refuse that as off the sea.
  function fits(s, at) { var n = size(); return at >= 0 && at < n * n && SB.cells(s, n) !== null; }
  var WHY = { bounds: 'Off the sea. Try another square.', overlap: 'Another ship is there.', touch: 'Ships may not touch, not even at a corner.',
    def: 'A defense is there. Tap it to pick it up first.', ship: 'Defenses go on empty water, not on a ship.', taken: 'Another defense is there.' };
  // Put defense slot k on square i (or move it there).
  function putDef(k, i) {
    var slot = defSlots().filter(function (x) { return x.k === k; })[0], others = ddraft.filter(function (d) { return d.k !== k; });
    var d = { k: k, t: slot.t, at: i }, err = SB.checkDef(st.cfg, draft, others, d);
    if (err) { msg(WHY[err], 'bad'); renderSetup(); return; }
    var was = dPlaced(k);
    ddraft = others.concat([d]);
    sel = was ? null : nextUnplaced();
    save(); renderSetup();
    var cell = setupSea.querySelector('.cell[data-i="' + i + '"]');
    if (window.FX && cell) FX.pop(cell, 0.06);
    say(defName(d.t) + ' hidden at ' + nm(i) + (d.t === 'aa' ? ', guarding rows ' + SB.guards(st.cfg, i).map(function (r) { return r + 1; }).join(' and ') + '.' : '.'));
  }
  function preview(i, off, v) {
    if (!sel || i < 0 || isDef(sel)) { ghost = null; renderSetup(); return; }
    var s = placed(sel), vv = v != null ? v : (s ? s.v : vert), at = bow(i, off, vv);
    var c = cand(sel, at, vv), n = size();
    // Keep the ghost in the row/column the pointer is in.
    if (!vv && Math.floor(at / n) !== Math.floor(i / n)) c = cand(sel, Math.floor(i / n) * n, vv);
    if (vv && at < 0) c = cand(sel, i % n, vv);
    var cs = [];
    for (var k = 0; k < c.len; k++) {
      var r = c.r + (c.v ? k : 0), cc = c.c + (c.v ? 0 : k);
      if (r < n && cc < n) cs.push(r * n + cc);
    }
    ghost = { cells: cs, bad: !!SB.check(draft, c, st.cfg) || onDef(c), ship: c };
    renderSetup();
  }
  function put(id, at, v) {
    var s = cand(id, at, v), err = fits(s, at) ? SB.check(draft, s, st.cfg) || (onDef(s) ? 'def' : null) : 'bounds';
    if (err) { msg(WHY[err], 'bad'); renderSetup(); return false; }
    var was = placed(id);
    draft = draft.filter(function (x) { return x.id !== id; }).concat([s]);
    draft = SB.order(draft, st.cfg);
    sel = was ? null : nextUnplaced();
    save();
    renderSetup();
    var cell = setupSea.querySelector('.cell[data-i="' + at + '"]');
    if (window.FX && cell) FX.pop(cell, 0.06);
    say(shipName(id) + ' placed at ' + nm(at) + (s.v ? ', down.' : ', across.'));
    return true;
  }
  function tapSetup(i) {
    var on = shipOn(i), dd = defOn(i);
    ghost = null;
    if (dd) {
      // Tap a placed defense: pick it up; tap again to leave it.
      sel = sel === dd.k ? null : dd.k;
      renderSetup();
      say(sel ? defName(dd.t) + ' picked up. Tap empty water to move it.' : null);
      return;
    }
    if (isDef(sel) && !on) { putDef(sel, i); return; }
    if (on) {
      // Tap a placed ship: pick it up (it stays put until you tap where it goes); tap again to put it down.
      sel = sel === on.id ? null : on.id;
      renderSetup();
      say(sel ? shipName(on.id) + ' picked up. Tap where its front goes, or Rotate.' : null);
      return;
    }
    if (!sel) sel = nextUnplaced();
    if (!sel) { say(); return; }
    var s = placed(sel);
    put(sel, i, s ? s.v : vert);
  }
  function rotate() {
    if (isDef(sel)) { msg('Defenses take one square; there is nothing to turn.'); return; }
    var s = sel && placed(sel), n = size();
    if (!s) {
      vert = !vert;
      say('Ships go ' + (vert ? 'down' : 'across') + ' now.');
      if (ghost && focusIdx >= 0) preview(focusIdx, 0); else renderSetup();
      return;
    }
    // Turn about the bow; if it does not fit, slide it back along the new line.
    for (var k = 0; k < s.len; k++) {
      var r = s.r - (s.v ? 0 : k), c = s.c - (s.v ? k : 0);
      if (r < 0 || c < 0) break;
      var t = { id: s.id, len: s.len, r: r, c: c, v: !s.v };
      if (!SB.check(draft, t, st.cfg)) {
        draft = SB.order(draft.filter(function (x) { return x.id !== s.id; }).concat([t]), st.cfg);
        save(); renderSetup();
        say(shipName(s.id) + ' turned ' + (t.v ? 'down.' : 'across.'));
        return;
      }
    }
    msg('No room to turn the ' + shipName(s.id) + ' here.', 'bad');
  }
  function say(t) {
    var left = SB.shipsOf(st.cfg).filter(function (d) { return !placed(d.id); });
    if (t) { msg(esc(t)); return; }
    var dl = defSlots().filter(function (x) { return !dPlaced(x.k); });
    if (isDef(sel)) {
      var dt = defSlots().filter(function (x) { return x.k === sel; })[0].t;
      msg(dt === 'mine' ? 'Hide a <b>Sea mine</b>: tap empty water. An Underwater attack that reaches it is stopped.'
        : 'Place an <b>AA turret</b>: tap empty water. It guards its row and the row below from the first Air attack.');
      return;
    }
    if (!left.length && dl.length) msg('All ships placed. Now hide your defenses: pick one below, then tap empty water.');
    else if (!left.length) msg('All ' + (st.cfg.defenses ? 'ships and defenses' : 'ships') + ' placed. Press Ready, or tap one to move it.');
    else if (sel && !placed(sel)) {
      var d = SB.shipDef(st.cfg, sel);
      msg('Place the <b>' + d.name + '</b> (' + d.len + '): tap where its front goes. ' + (vert ? 'Down.' : 'Across.'));
    } else msg('Pick a ship, then tap the sea.');
  }
  function renderSetup() {
    if (screen !== 'setup' || !setupSea) return;
    paint(setupSea, { kind: 'own', ships: named(draft), shots: [], fleet: [], ghost: ghost, sel: sel, defs: ddraft, guard: true });
    Array.prototype.forEach.call(stage.querySelectorAll('.defbtn'), function (b) {
      var on = dPlaced(b.dataset.k);
      b.classList.toggle('placed', !!on);
      b.setAttribute('aria-pressed', sel === b.dataset.k ? 'true' : 'false');
      b.setAttribute('aria-label', defName(b.dataset.t) + ', ' + (on ? 'hidden at ' + nm(on.at) : 'not placed'));
    });
    Array.prototype.forEach.call(stage.querySelectorAll('.shipbtn'), function (b) {
      var d = SB.shipDef(st.cfg, b.dataset.id), on = placed(b.dataset.id);
      b.classList.toggle('placed', !!on);
      b.setAttribute('aria-pressed', sel === b.dataset.id ? 'true' : 'false');
      b.setAttribute('aria-label', d.name + ', ' + d.len + ' squares, ' + (on ? 'placed at ' + nm(on.r * size() + on.c) : 'not placed'));
    });
    Array.prototype.forEach.call(stage.querySelectorAll('[data-style]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.style === stylePref()));
    });
    var all = SB.validFleet(draft, st.cfg) && (!st.cfg.defenses || SB.validDefs(ddraft, draft, st.cfg)), rd = $('ready');
    rd.disabled = !all;
    var rot = $('rotate');
    rot.setAttribute('aria-label', 'Rotate' + (sel && placed(sel) ? ' the ' + shipName(sel) : ', ships go ' + (vert ? 'down' : 'across')));
  }
  // The weapons this player's ships carry this game: ship, weapon icon, name and uses.
  function loadoutEl(p) {
    var box = document.createElement('div');
    box.className = 'loadout'; box.id = 'loadout';
    box.innerHTML = '<p class="lo-h">Your weapons <span class="muted">' + (st.cfg.draw === 'own' ? 'drawn for you alone' : 'the same for both players') + '</span></p><ul>' +
      SB.shipsOf(st.cfg).map(function (d) {
        var w = SB.weapon(st.load[p][d.id]);
        return '<li data-ship="' + d.id + '" data-w="' + w.id + '"><span class="lo-s">' + d.name + ' <span class="blocks" aria-hidden="true">' + new Array(d.len + 1).join('<i></i>') + '</span></span>' +
          '<span class="lo-w">' + icon(w.id) + '<b>' + w.name + '</b>' + typeMarks(w.id) + '<span class="lo-u">×' + w.uses + '</span></span>' +
          '<span class="sr-only">, ' + w.uses + (w.uses === 1 ? ' use' : ' uses') + '</span></li>';
      }).join('') + '</ul><p class="lo-note">A weapon is lost when its ship sinks. How to play shows each one' +
      (st.cfg.defenses ? ', and what stops it.' : '.') + '</p>';
    return box;
  }
  function onReady() {
    var p = viewer;
    var defs = st.cfg.defenses ? ddraft.map(function (d) { return { t: d.t, at: d.at }; }) : undefined;
    if (!SB.setFleet(st, p, draft, defs)) { msg(st.cfg.defenses ? 'Place every ship and defense first.' : 'Place every ship first.', 'bad'); return; }
    draft = []; ddraft = []; sel = null; vert = false;
    save();
    if (p === 0) showCover(1, 'pass', 'Player 1\u2019s ships are hidden. Player 2 places ships next.');
    else showCover(0, 'pass', 'Both fleets are hidden. Player 1 fires first.');
  }

  // =================== battle ===================
  // Weapon icons: drawn, one stroke weight, 24 x 24.
  var ICONS = {
    shot: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 18.4 5.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    torpedo: '<path d="M8 9.5h9.5a2.5 2.5 0 0 1 0 5H8z"/><path d="M8 12H3M5 9l-2 3 2 3"/>',
    air: '<rect x="2.5" y="10" width="5.5" height="6" rx="1"/><rect x="9.25" y="10" width="5.5" height="6" rx="1"/><rect x="16" y="10" width="5.5" height="6" rx="1"/><path d="M12 2.5v4.5M10 5l2 2 2-2"/>',
    scout: '<path d="M2.5 12.5 21 4.5l-7 16-2.6-6.4z"/><path d="M11.4 14.1 21 4.5"/>',
    gun: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    twin: '<circle cx="7.5" cy="8" r="4.5"/><circle cx="16.5" cy="16" r="4.5"/><circle cx="7.5" cy="8" r="1" fill="currentColor"/><circle cx="16.5" cy="16" r="1" fill="currentColor"/>',
    xbomb: '<path d="M4.5 4.5l15 15M19.5 4.5l-15 15"/><circle cx="12" cy="12" r="2.6"/>',
    sonar: '<path d="M12 3v18"/><path d="M8 8.5a5 5 0 0 0 0 7M16 8.5a5 5 0 0 1 0 7"/><path d="M4.8 5.5a9.5 9.5 0 0 0 0 13M19.2 5.5a9.5 9.5 0 0 1 0 13"/>',
    depth: '<rect x="6" y="9" width="12" height="11.5" rx="2"/><path d="M6 13h12M6 16.6h12M12 2.5v4.5M9.5 4.8 12 7.2l2.5-2.4"/>',
    bomber: '<path d="M12 2.5v9M5 7.5l7-2 7 2M9.5 11.5h5"/><circle cx="7" cy="17" r="1.6"/><circle cx="12" cy="20.5" r="1.6"/><circle cx="17" cy="16" r="1.6"/>',
    tbomber: '<path d="M12 2.5v7M6 6.5l6-2 6 2M10 9.5h4"/><path d="M8 15h9a2.2 2.2 0 0 1 0 4.4H8z"/><path d="M8 17.2H3"/>',
    atomic: '<circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="9.8" stroke-dasharray="2.2 2.6"/>',
    dive: '<path d="M3.5 3.5 12 12"/><path d="M12 6.5V12H6.5"/><circle cx="17" cy="17" r="3.6"/><circle cx="17" cy="17" r=".9" fill="currentColor"/>',
    sub: '<path d="M4.5 14h15a2.4 2.4 0 0 1 0 4.8h-15a2.4 2.4 0 0 1 0-4.8z"/><path d="M10 14v-2.4h4V14"/><path d="M6 10V3.5M4 5.5l2-2 2 2M18 10V3.5M16 5.5l2-2 2 2"/>',
    right: '<path d="M4 12h16M14 6l6 6-6 6"/>', left: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    across: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>', down: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>'
  };
  function icon(w) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[w] + '</svg>';
  }
  var VERB = { shot: 'Fire at', radar: 'Scan at', cross: 'Bomb at', air: 'Strike at', torpedo: 'Torpedo', scout: 'Scout', gun: 'Fire gun at',
    twin: 'Fire at', xbomb: 'Bomb at', sonar: 'Sonar', depth: 'Drop at', bomber: 'Bomb at', tbomber: 'Torpedo', atomic: 'Drop at',
    dive: 'Dive at', sub: 'Strike at' };
  // Attack type marks (10 x 10): Air = a plane from above, Underwater = waves, Gun = a shell, Scan = rings.
  var TYPE_SVG = {
    air: '<path d="M5 1.2v7.6M1.2 5.8 5 4l3.8 1.8M3.4 8.8h3.2"/>',
    under: '<path d="M1 3.8c1.2-1.1 2.3-1.1 3.4 0s2.3 1.1 3.4 0c.5-.4.9-.5 1.2-.4M1 7.2c1.2-1.1 2.3-1.1 3.4 0s2.3 1.1 3.4 0c.5-.4.9-.5 1.2-.4"/>',
    gun: '<circle cx="5" cy="5" r="3.4"/><circle cx="5" cy="5" r=".9" fill="currentColor"/>',
    scan: '<path d="M1.4 6.4a5.1 5.1 0 0 1 7.2 0M3.1 8a2.6 2.6 0 0 1 3.8 0"/><circle cx="5" cy="9.2" r=".6" fill="currentColor"/>'
  };
  // The type marks of weapon w (the Torpedo bomber has two), with their names for screen readers.
  function typeMarks(w) {
    var d = SB.weapon(w), ts = [d.type].concat(d.also ? [d.also] : []);
    return '<span class="types" title="' + ts.map(function (t) { return SB.TYPES[t]; }).join(' + ') + '">' + ts.map(function (t) {
      return '<svg class="ty ty-' + t + '" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">' + TYPE_SVG[t] + '</svg>';
    }).join('') + '<span class="sr-only">' + ts.map(function (t) { return SB.TYPES[t]; }).join(' and ') + '</span></span>';
  }
  var HINT = {
    shot: 'Single shot: one square.',
    radar: 'Radar: tap the middle of a 3 × 3 area. It tells how many ship squares there are not hit yet.',
    cross: 'Cross bomb: tap the middle of a + of 5 squares.',
    torpedo: 'Torpedo: tap a row. It runs in from the edge until it hits a ship.',
    air: 'Air strike: tap the middle of 3 squares in a line.',
    scout: 'Scout plane: tap a row (or a column, with the button next to Fire). It tells yes or no: is a ship square there not hit yet?',
    gun: 'Big gun: tap a square. It fires at a 2 × 2 square, right and down from it.',
    twin: 'Twin shot: tap two squares. Both are fired at.',
    xbomb: 'X bomb: tap the middle of an X of 5 squares.',
    sonar: 'Sonar: tap a column. It tells how many ship squares there are not hit yet.',
    depth: 'Depth charge: tap the middle of a 3 × 3 area. 3 random squares in it are fired at.',
    bomber: 'Bomber: tap a square for a 2 × 3 area (3 × 2 with the button next to Fire). 3 random squares in it are fired at.',
    tbomber: 'Torpedo bomber: tap a row. A plane drops a Torpedo that runs in from the edge until it hits a ship.',
    atomic: 'Atomic bomb: tap the middle of a 3 × 3 area. Every square in it is fired at.',
    dive: 'Dive bomb: tap a square. If it misses but a ship square not hit yet is right next to it, it hits that square.',
    sub: 'Sub strike: tap a spot of 3 squares across. From each one a shot runs up or down until it meets something.'
  };
  // v1.20.0 games: each Sub strike shot walks at most SB.SUB_WALK squares; older saves run to the edge.
  function subRun() { return st.cfg.subWalk ? ' runs up or down, at most ' + st.cfg.subWalk + ' squares, until it meets something.' : ' runs up or down until it meets something.'; }
  function subHint() { return 'Sub strike: tap a spot of 3 squares across. From each one a shot' + subRun(); }
  // Weapons whose shots travel (preview: new squares only, with chevrons) and weapons that fire at random squares of an area.
  var RUN = { torpedo: 1, tbomber: 1 }, RANDOM = { depth: 1, bomber: 1 };
  var DIRS0 = { torpedo: 'left', tbomber: 'left', air: 'across', scout: 'across', bomber: 'across' };
  // Weapons that only tell (no shots).
  var INFO = { radar: 1, sonar: 1, scout: 1 };
  var targetSea = null, ownSea = null, wpn = 'shot', dirs = Object.assign({}, DIRS0), picks = [], aim2 = -1, pityTurn = false;
  function col(i) { return SB.COLS[i % size()]; }
  function scanBadge(x) {
    if (x.w === 'scout') return '<span class="scan-n s-scout" aria-hidden="true"><svg viewBox="0 0 10 10">' + (x.n ? '<path d="M2.2 5.3 4.2 7.3 7.9 3"/>' : '<path d="M2.6 5h4.8"/>') + '</svg></span>';
    return '<span class="scan-n' + (x.w === 'sonar' ? ' s-sonar' : '') + '" aria-hidden="true">' + x.n + '</span>';
  }
  function scanText(x) {
    if (x.w === 'scout') return 'scout plane, ' + (x.dir === 'down' ? 'column ' + col(x.at) : 'row ' + row(x.at)) + ': ' + (x.n ? 'yes, a ship square not hit yet' : 'no ship squares not hit yet');
    var c = x.n + ' hidden ship ' + (x.n === 1 ? 'square' : 'squares');
    return x.w === 'sonar' ? 'sonar, column ' + col(x.at) + ': ' + c : 'radar: ' + c + ' around here';
  }
  function scanShort(x) {
    if (x.w === 'scout') return 'Scout ' + (x.dir === 'down' ? 'column ' + col(x.at) : 'row ' + row(x.at)) + ': ' + (x.n ? 'yes' : 'no');
    return (x.w === 'sonar' ? 'Sonar column ' + col(x.at) : 'Radar ' + nm(x.at)) + ': ' + x.n;
  }
  function special() { return st.cfg.mode === 'special'; }
  function wName(w) { return SB.weapon(w).name; }
  function row(i) { return Math.floor(i / size()) + 1; }
  function pickFor(i) { var q = { w: wpn, at: i }; if (dirs[wpn]) q.dir = dirs[wpn]; if (wpn === 'twin') q.at2 = aim2; return q; }
  function tgt(i) {
    if (RUN[wpn] || (wpn === 'scout' && dirs.scout === 'across')) return 'row ' + row(i);
    if (wpn === 'sonar' || wpn === 'scout') return 'column ' + col(i);
    if (wpn === 'twin' && aim2 >= 0) return nm(i) + ', ' + nm(aim2);
    return nm(i);
  }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  // Uses left of weapon w for the viewer, minus picks already in this salvo.
  function usable(w) { return SB.left(st, viewer, w) - picks.filter(function (q) { return q.w === w; }).length; }
  // The squares of player p's latest turn (not Radar), for the "last" ring.
  function lastSet(p) {
    var out = {}, l = st.last;
    if (l && l.p === p) l.acts.forEach(function (a) { if (!INFO[a.w]) a.cells.forEach(function (i) { out[i] = 1; }); });
    return out;
  }

  function showBattle(p) {
    // Each turn starts on the single shot, Torpedo from the left, Air strike across.
    screen = 'battle'; viewer = p; aim = -1; aim2 = -1; picks = []; wpn = 'shot'; dirs = Object.assign({}, DIRS0);
    pityTurn = st.cfg.pity && SB.movesLeft(st) === 2;
    setBand(p, P(p) + '\u2019s turn');
    var o = 1 - p, sp = special();
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>' +
      (pityTurn ? '<p class="pity p' + p + '" id="pity">' + mk(p) + '<span id="pity-t"></span></p>' : '');
    var cap = document.createElement('p');
    cap.className = 'sea-cap';
    cap.innerHTML = mk(o) + '<span>' + P(o) + '\u2019s sea</span><span class="muted" id="tally"></span>';
    stage.appendChild(cap);
    targetSea = sea('target', P(o) + '\u2019s sea. Tap a square, then tap it again to ' + (st.cfg.salvo ? 'add it to your salvo.' : 'fire.'));
    stage.appendChild(targetSea);
    var log = document.createElement('p');
    log.className = 'scanlog'; log.id = 'scanlog';
    stage.appendChild(log);
    // Special mode: the weapons sit right above Fire, in one framed dock.
    var dock = document.createElement('div');
    dock.className = 'dock' + (sp ? ' dock-arms' : '');
    stage.appendChild(dock);
    if (sp) {
      var arms = document.createElement('div');
      arms.className = 'arms'; arms.id = 'arms';
      arms.setAttribute('role', 'group'); arms.setAttribute('aria-label', 'Your weapons');
      arms.innerHTML = SB.armsOf(st, p).map(function (d, k) {
        return '<button type="button" class="btn arm" data-w="' + d.id + '" title="' + d.name + ' (' + (k + 1) + ')">' + icon(d.id) +
          (d.ship ? typeMarks(d.id) : '') + '<span class="an">' + d.short + '</span><span class="ac"></span></button>';
      }).join('');
      dock.insertAdjacentHTML('beforeend', '<p class="dock-h">Your weapons <span class="muted">pick one, then tap the sea</span></p>');
      dock.appendChild(arms);
      arms.addEventListener('click', function (e) { var b = e.target.closest('.arm'); if (b && !b.disabled) pickWeapon(b.dataset.w); });
    }
    var act = document.createElement('div');
    act.className = 'act';
    act.innerHTML = '<button id="dir" class="btn dir" type="button" hidden></button>' +
      '<button id="fire" class="btn primary fire" type="button" disabled>' + icon('shot') + ' <span>Fire</span></button>' +
      '<button id="pass" class="btn primary pass" type="button" hidden>Hide and pass to ' + P(o) + '</button>';
    dock.appendChild(act);
    var low = document.createElement('div');
    low.className = 'lower';
    low.innerHTML = '<figure class="own"><figcaption>' + mk(p) + ' Your fleet</figcaption></figure>' +
      '<div class="track"><p class="track-h">' + 'Enemy ships' + '</p><ul class="tracker" id="tracker"></ul></div>';
    stage.appendChild(low);
    ownSea = sea('view', '');
    low.querySelector('figure').appendChild(ownSea);
    var tools = document.createElement('div');
    tools.className = 'tools';
    tools.innerHTML = '<button id="resign" class="btn" type="button"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg> Resign</button>' +
      '<button id="new" class="btn" type="button"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg> New game</button>';
    stage.appendChild(tools);
    var g = targetSea.querySelector('.grid');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.cell');
      if (!b) return;
      focusIdx = +b.dataset.i;
      tapTarget(+b.dataset.i);
    });
    arrows(g);
    $('dir').addEventListener('click', flipDir);
    $('fire').addEventListener('click', onFire);
    $('pass').addEventListener('click', passNow);
    $('resign').addEventListener('click', onResign);
    $('new').addEventListener('click', onNew);
    renderBattle();
    var l = st.last;
    if (l && l.p === o) msg(incoming(l) + ' Your turn.' + (st.cfg.salvo ? ' ' + salvoHint() : pityTurn ? ' You lost a ship, so you get 2 shots.' : ''));
    else msg(st.cfg.salvo ? salvoHint() : 'Pick a square on ' + P(o) + '\u2019s sea.');
  }
  function salvoHint() { var n = SB.perTurn(st); return 'Salvo: place ' + n + (n === 1 ? ' shot' : ' shots') + ', then fire them together.'; }

  function renderBattle(passing) {
    if (!targetSea) return;
    var p = viewer, o = 1 - p, sp = special();
    var sunkO = named(SB.sunkShips(st, o)), sunkP = named(SB.sunkShips(st, p));
    // The squares the aimed weapon would cover (a Torpedo: the new squares on its row).
    var pv = aim >= 0 ? (wpn === 'twin' ? (aim2 >= 0 ? [aim, aim2] : [aim]) : SB.area(st.cfg, wpn, aim, dirs[wpn])) : null;
    if (pv && RUN[wpn]) pv = pv.filter(function (i) { return st.shots[p].indexOf(i) < 0; });
    // Sub strike: its spot, and the squares its shots may run through (up or down, not known yet).
    var pvCol = null;
    if (pv && wpn === 'sub') {
      pvCol = {};
      SB.subReach(st.cfg, aim).forEach(function (i) { if (pv.indexOf(i) < 0 && st.shots[p].indexOf(i) < 0) pvCol[i] = 'reach'; });
    }
    // Target: only what p has learned. Sunk ships drawn with their outline; nothing else of o's fleet.
    paint(targetSea, { kind: 'target', ships: sunkO, sunk: sunkO, shots: st.shots[p], fleet: st.fleets[o],
      aim: aim, aim2: wpn === 'twin' ? aim2 : -1, pv: pv, pvKind: wpn, pvDir: dirs[wpn], pvCol: pvCol, picks: picks, scans: st.scans[p], last: lastSet(p),
      defs: SB.shownDefs(st, p) });
    paint(ownSea, { kind: 'view', ships: named(st.fleets[p]), sunk: sunkP, shots: st.shots[o], fleet: st.fleets[p], last: lastSet(o),
      defs: st.defs[p], guard: true });
    var hitsOn = SB.hits(st, o);
    ownSea.querySelector('.grid').setAttribute('aria-label', 'Your fleet: ' + st.shots[o].length + ' squares fired at, ' + hitsOn + ' hits' +
      (sunkP.length ? ', sunk: ' + sunkP.map(function (s) { return s.name; }).join(', ') : ''));
    // Enemy ships, each with the weapon it carries and its uses left (counts only, no positions).
    var foe = sp ? SB.arsenal(st, o) : [];
    $('tracker').innerHTML = SB.shipsOf(st.cfg).map(function (d) {
      var down = sunkO.some(function (s) { return s.id === d.id; }), a = foe.filter(function (x) { return x.ship === d.id; })[0];
      var tw = a ? '<span class="tw' + (a.left ? '' : ' gone') + '" title="' + a.name + '" aria-hidden="true">' + icon(a.id) + '<span>' + (a.lost ? 'lost' : '×' + a.left) + '</span></span>' : '';
      return '<li class="' + (down ? 'down' : '') + '"><span class="tn">' + d.name + '</span>' + tw + '<span class="blocks" aria-hidden="true">' +
        new Array(d.len + 1).join('<i></i>') + '</span><span class="sr-only">' + d.len + ' squares, ' + (down ? 'sunk' : 'afloat') +
        (a ? ', ' + a.name + (a.lost ? ' lost' : ', ' + a.left + ' left') : '') + '</span></li>';
    }).join('');
    var sl = $('scanlog'), ss = st.scans[p];
    sl.textContent = ss.length ? 'Scans: ' + ss.map(scanShort).join(' · ') : '';
    sl.hidden = !ss.length;
    if ($('pity')) {
      var ml = SB.movesLeft(st);
      $('pity-t').textContent = st.turn === p && ml === 2 ? 'Pity: 2 shots this turn' : st.turn === p && !passing ? 'Pity: 1 more shot' : 'Pity: both shots taken';
    }
    var acc = SB.accuracy(st, p);
    var hn = SB.hits(st, p);
    $('tally').textContent = st.shots[p].length ? st.shots[p].length + ' fired · ' + hn + (hn === 1 ? ' hit' : ' hits') : '';
    $('tally').title = acc == null ? '' : acc + '% on target';
    if (sp) {
      var mine = {};
      SB.arsenal(st, p).forEach(function (a) { mine[a.id] = a; });
      Array.prototype.forEach.call(stage.querySelectorAll('.arm'), function (b) {
        var a = mine[b.dataset.w], l = usable(a.id);
        b.setAttribute('aria-pressed', String(wpn === a.id));
        b.disabled = !!passing || l <= 0;
        b.classList.toggle('lost', a.lost);
        b.querySelector('.ac').textContent = a.lost ? 'Lost' : l === Infinity ? 'Any' : '×' + l;
        b.setAttribute('aria-label', a.name + ', ' + (a.lost ? 'lost: your ' + shipName(a.ship) + ' was sunk' : l === Infinity ? 'no limit' : l + ' left') +
          (a.ship && !a.lost ? ', on your ' + shipName(a.ship) : ''));
      });
    }
    var dirB = $('dir'), dd = sp && dirs[wpn];
    dirB.hidden = !dd || !!passing;
    if (dd) {
      var lab = wpn === 'scout' ? { across: 'Row', down: 'Column' }[dd] : wpn === 'bomber' ? { across: '2 × 3', down: '3 × 2' }[dd] :
        { left: 'From left', right: 'From right', across: 'Across', down: 'Down' }[dd];
      dirB.innerHTML = icon(dd === 'left' ? 'right' : dd === 'right' ? 'left' : dd) + ' <span>' + lab + '</span>';
      dirB.setAttribute('aria-label', (RUN[wpn] ? wName(wpn) + ' comes in ' : wpn === 'scout' ? 'Scout plane flies over a ' : wpn === 'bomber' ? 'Bomber area ' : 'Air strike goes ') + lab.toLowerCase() + '. Change (R)');
    }
    var fire = $('fire'), text;
    if (st.cfg.salvo) {
      var n = SB.perTurn(st);
      var half = wpn === 'twin' && aim >= 0 && aim2 < 0;
      text = half ? 'Pick a 2nd square' : aim >= 0 ? 'Add ' + tgt(aim) + ' (' + (picks.length + 1) + ' of ' + n + ')' : 'Fire salvo' + (picks.length ? ' (' + picks.length + ' of ' + n + ')' : '');
      fire.disabled = !!passing || half || (aim < 0 && !picks.length);
    } else {
      text = aim >= 0 && (wpn !== 'twin' || aim2 >= 0) ? VERB[wpn] + ' ' + tgt(aim) : wpn === 'twin' && aim >= 0 ? 'Pick a 2nd square' : 'Fire';
      fire.disabled = !!passing || aim < 0 || (wpn === 'twin' && aim2 < 0);
    }
    fire.querySelector('span').textContent = text;
    fire.querySelector('svg').outerHTML = icon(aim >= 0 && !st.cfg.salvo ? wpn : 'shot');
    fire.hidden = !!passing;
    $('pass').hidden = !passing;
    $('resign').disabled = $('new').disabled = !!passing;
    stage.classList.toggle('passing', !!passing);
  }
  var passing = false;
  function pickWeapon(w) {
    if (passing || screen !== 'battle' || st.turn !== viewer || usable(w) <= 0) return;
    var was = wpn;
    wpn = w;
    if (w === 'twin' || was === 'twin') { aim = -1; aim2 = -1; }
    if (aim >= 0 && SB.checkTurn(st, picks.concat([pickFor(aim)]))) aim = -1;
    renderBattle();
    if (aim >= 0) previewMsg(); else msg(w === 'sub' ? subHint() : HINT[w]);
  }
  function flipDir() {
    if (!special() || !dirs[wpn] || passing) return;
    dirs[wpn] = { left: 'right', right: 'left', across: 'down', down: 'across' }[dirs[wpn]];
    if (aim >= 0 && SB.checkTurn(st, picks.concat([pickFor(aim)]))) aim = -1;
    renderBattle();
    if (aim >= 0) previewMsg();
    else msg(RUN[wpn] ? 'The ' + wName(wpn) + ' comes in from the ' + dirs[wpn] + '.' : wpn === 'scout' ? 'The Scout plane flies over a ' + (dirs.scout === 'down' ? 'column.' : 'row.') :
      wpn === 'bomber' ? 'The Bomber covers ' + (dirs.bomber === 'down' ? '3 rows by 2 columns.' : '2 rows by 3 columns.') : 'The Air strike goes ' + dirs.air + '.');
  }
  function previewMsg() {
    var cs = SB.area(st.cfg, wpn, aim, dirs[wpn]), t;
    var how = 'Tap it again, or press ' + (st.cfg.salvo ? 'Add' : wpn === 'radar' ? 'Scan' : wpn === 'shot' || wpn === 'twin' ? 'Fire' : VERB[wpn].split(' ')[0]) + '.';
    if (wpn === 'shot') t = 'Fire at <b>' + nm(aim) + '</b>?';
    else if (wpn === 'twin') t = aim2 < 0 ? 'Twin shot: first square <b>' + nm(aim) + '</b>. Tap a second square.' : 'Twin shot at <b>' + nm(aim) + '</b> and <b>' + nm(aim2) + '</b>?';
    else if (wpn === 'radar') t = 'Scan the <b>' + cs.length + ' squares</b> around ' + nm(aim) + '?';
    else if (wpn === 'sonar') t = 'Sonar on <b>column ' + col(aim) + '</b>?';
    else if (wpn === 'scout') t = 'Scout plane over <b>' + tgt(aim) + '</b>?';
    else if (wpn === 'depth') {
      var dn = cs.filter(function (i) { return st.shots[viewer].indexOf(i) < 0; }).length;
      t = 'Depth charge at ' + nm(aim) + ': <b>' + Math.min(3, dn) + ' random ' + (Math.min(3, dn) === 1 ? 'square' : 'squares') + '</b> of the ' + dn + ' new ones here?';
    }
    else if (RUN[wpn]) t = wName(wpn) + ' along <b>row ' + row(aim) + '</b>, from the ' + dirs[wpn] + '?';
    else if (wpn === 'bomber') {
      var bn = cs.filter(function (i) { return st.shots[viewer].indexOf(i) < 0; }).length;
      t = 'Bomber at ' + nm(aim) + ': <b>' + Math.min(3, bn) + ' random ' + (Math.min(3, bn) === 1 ? 'square' : 'squares') + '</b> of the ' + bn + ' new ones here?';
    }
    else if (wpn === 'sub') t = 'Sub strike from <b>' + nm(cs[0]) + ' to ' + nm(cs[2]) + '</b>? Each of its 3 shots' + subRun();
    else if (wpn === 'dive') t = 'Dive bomb at <b>' + nm(aim) + '</b>? If it misses next to a ship, it hits the ship.';
    else {
      var fresh = cs.filter(function (i) { return st.shots[viewer].indexOf(i) < 0; }).length;
      t = wName(wpn) + ' on <b>' + fresh + (fresh < cs.length ? ' new' : '') + (fresh === 1 ? ' square' : ' squares') + '</b> at ' + nm(aim) + '?';
    }
    msg(t + (wpn === 'twin' && aim2 < 0 ? '' : ' ' + how));
  }
  function tapTarget(i) {
    if (passing || Date.now() < guardUntil || st.phase !== 'battle' || st.turn !== viewer) return;
    if (st.cfg.salvo && aim !== i) {
      for (var k = 0; k < picks.length; k++) {
        if (picks[k].at !== i && picks[k].at2 !== i) continue;
        picks.splice(k, 1);
        renderBattle();
        msg('Pick ' + (k + 1) + ' taken back. ' + (SB.perTurn(st) - picks.length) + ' to place.');
        return;
      }
    }
    if (wpn === 'twin') {
      if (aim >= 0 && aim2 >= 0 && (i === aim || i === aim2)) { confirm(); return; }
      if (i === aim) { aim = -1; renderBattle(); msg(HINT.twin); return; }
      if (aim >= 0) {
        var e2 = SB.checkTurn(st, picks.concat([{ w: 'twin', at: aim, at2: i }]));
        if (e2) { msg(e2 === 'weapon' ? 'No Twin shot left.' : 'You already fired at ' + nm(i) + '.', 'bad'); return; }
        aim2 = i; renderBattle(); previewMsg(); return;
      }
      var e1 = SB.checkTurn(st, picks.concat([{ w: 'shot', at: i }]));
      if (e1 === 'count') { msg('All ' + SB.perTurn(st) + ' shots are placed. Press Fire salvo, or tap a number to take it back.', 'bad'); return; }
      if (e1) { msg('You already fired at ' + nm(i) + '.', 'bad'); return; }
      aim = i; aim2 = -1; renderBattle(); previewMsg(); return;
    }
    if (aim === i) { confirm(); return; }
    var err = SB.checkTurn(st, picks.concat([pickFor(i)]));
    if (err === 'count') { msg('All ' + SB.perTurn(st) + ' shots are placed. Press Fire salvo, or tap a number to take it back.', 'bad'); return; }
    if (err === 'weapon') { msg('No ' + wName(wpn) + ' left.', 'bad'); return; }
    if (err) {
      if (wpn === 'shot' && st.shots[viewer].indexOf(i) >= 0) msg('You already fired at ' + nm(i) + '.', 'bad');
      else if (wpn === 'shot') msg(nm(i) + ' is already in your salvo.', 'bad');
      else msg('Nothing new to hit there. Try another square.', 'bad');
      return;
    }
    aim = i;
    renderBattle();
    previewMsg();
  }
  // The confirm step: the second tap on the aimed square, or the Fire / Add button.
  function confirm() {
    if (aim < 0 || (wpn === 'twin' && aim2 < 0)) return;
    var q = pickFor(aim);
    if (!st.cfg.salvo) { doTurn([q]); return; }
    if (SB.checkTurn(st, picks.concat([q]))) return;
    picks.push(q); aim = -1; aim2 = -1;
    if (usable(wpn) <= 0) wpn = 'shot';
    var n = SB.perTurn(st), more = n - picks.length;
    renderBattle();
    msg(more ? 'Added, ' + picks.length + ' of ' + n + '. Place ' + more + ' more, or press Fire salvo.' : 'All ' + n + ' placed. Press <b>Fire salvo</b>.');
  }
  function onFire() {
    if (aim >= 0) confirm();
    else if (st.cfg.salvo && picks.length) doTurn(picks.slice());
  }
  function doTurn(list) {
    var r = SB.turn(st, list);
    if (!r) return;
    aim = -1; aim2 = -1; picks = [];
    if (!SB.left(st, viewer, wpn)) wpn = 'shot';
    save();
    var d = describe(r.acts);
    if (r.win) {
      passing = true;
      renderBattle(true);
      $('pass').hidden = true;
      msg(d.html + ' The whole fleet is down.', 'hit');
      effects(r, true);
      finishSoon();
      return;
    }
    if (r.again) {
      renderBattle();
      msg(d.html + (st.cfg.pity ? ' Pity: one more shot.' : ' Shoot again.'), d.hit ? 'hit' : '');
      effects(r);
      return;
    }
    passing = true;
    renderBattle(true);
    msg(d.html, d.hit ? 'hit' : '');
    effects(r);
    clearTimeout(passTimer);
    passTimer = setTimeout(passNow, d.sunk.length ? SUNK_MS : PASS_MS);
  }
  function tally(h, m) { return (h ? h + (h === 1 ? ' hit' : ' hits') : 'No hits') + ', ' + m + (m === 1 ? ' miss' : ' misses'); }
  function countText(n) { return n === 0 ? 'no hidden ship squares' : n + ' hidden ship ' + (n === 1 ? 'square' : 'squares'); }
  function sunkText(ids) { return ids.map(sunkLabel).join('. '); }
  // Defenses an action met, as the attacker hears it ("Your Torpedo hit a sea mine at E5 and was stopped.").
  function defMine(a) {
    return (a.defs || []).map(function (x) {
      if (x.how === 'shot') return ' ' + (x.t === 'mine' ? 'Mine' : 'Turret') + ' destroyed at ' + nm(x.at) + '.';
      if (x.t === 'aa') return ' Your ' + wName(a.w) + ' was shot down by an AA turret at ' + nm(x.at) + '.';
      if (a.w === 'sub' && x.how === 'stop') return ' One shot hit a sea mine at ' + nm(x.at) + ' and was stopped.';
      return ' Your ' + wName(a.w) + ' hit a sea mine at ' + nm(x.at) + ' and was stopped.';
    }).join('');
  }
  // The same, as the defender hears it.
  function defTheirs(by, a) {
    return (a.defs || []).map(function (x) {
      if (x.how === 'shot') return ' Your ' + (x.t === 'mine' ? 'sea mine' : 'AA turret') + ' at ' + nm(x.at) + ' was destroyed.';
      if (x.t === 'aa') return ' Your AA turret at ' + nm(x.at) + ' shot it down.';
      return ' It hit your sea mine at ' + nm(x.at) + (a.nul ? ' and was stopped.' : ', which stopped ' + (a.w === 'sub' ? 'one shot.' : 'it.'));
    }).join('');
  }
  // What the player who moved learns: one line for the whole turn.
  function describe(acts) {
    var hits = 0, miss = 0, sunk = [], scans = [], h;
    acts.forEach(function (a) {
      if (INFO[a.w]) scans.push(a);
      else { hits += a.hits; miss += a.cells.length - a.hits; }
      sunk = sunk.concat(a.sunk);
    });
    var a = acts[0];
    if (acts.length > 1) {
      h = 'Salvo: <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') +
        scans.filter(function (s) { return !s.nul; }).map(function (s) { return ' ' + scanShort(s) + '.'; }).join('') + acts.map(defMine).join('');
    } else if (a.nul) h = '<b>' + defMine(a).trim().replace(/^Your /, 'Your ') + '</b> Nothing was fired at.';
    else if (a.w === 'radar') h = 'Radar at ' + nm(a.at) + ': <b>' + countText(a.n) + '</b>.';
    else if (a.w === 'sonar') h = 'Sonar, column ' + col(a.at) + ': <b>' + countText(a.n) + '</b>.';
    else if (a.w === 'scout') h = 'Scout plane, ' + (a.dir === 'down' ? 'column ' + col(a.at) : 'row ' + row(a.at)) + ': <b>' +
      (a.n ? 'yes</b>, a ship square not hit yet is there.' : 'no</b> ship squares not hit yet there.');
    else if (a.w === 'twin') h = 'Twin shot at ' + nm(a.at) + ' and ' + nm(a.at2) + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '');
    else if (a.w === 'shot') h = '<b>' + (sunk.length ? sunkLabel(sunk[0]) : hits ? 'Hit' : 'Miss') + '</b> at ' + nm(a.at) + '.';
    else if (RUN[a.w]) {
      var end = a.cells[a.cells.length - 1], met = (a.defs || []).filter(function (x) { return x.how !== 'shot'; }).length;
      h = wName(a.w) + ', row ' + row(a.at) + ': ' + (hits ? '<b>' + (sunk.length ? sunkLabel(sunk[0]) : 'Hit') + '</b> at ' + nm(end) + '.'
        : met || a.defs ? '<b>Miss</b>.' : '<b>Miss</b>. It crossed the whole row.') + defMine(a);
    } else if (a.w === 'dive' && a.to != null) {
      h = 'Dive bomb at ' + nm(a.at) + ' swerved to ' + nm(a.to) + ': <b>' + (sunk.length ? sunkLabel(sunk[0]) : 'Hit') + '</b>.';
    } else if (a.w === 'sub') {
      h = 'Sub strike from ' + nm(SB.area(st.cfg, 'sub', a.at)[0]) + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') + defMine(a);
    } else h = wName(a.w) + ' at ' + nm(a.at) + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') + defMine(a);
    if (acts.length === 1 && (a.w === 'shot' || a.w === 'twin' || (a.w === 'dive' && a.to != null))) h += defMine(a);
    return { html: h, hit: hits > 0, sunk: sunk };
  }
  // What the other player is told when their turn starts.
  // A turn with several actions (Hit = shoot again, Pity) is told action by action.
  function incoming(l) {
    var by = P(l.p), hits = 0, miss = 0, sunk = [];
    l.acts.forEach(function (x) { if (!INFO[x.w]) { hits += x.hits; miss += x.cells.length - x.hits; } sunk = sunk.concat(x.sunk); });
    if (l.acts.length > 1 && st.cfg.salvo) return by + ' fired a salvo of ' + l.acts.length + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') +
      l.acts.map(function (a) { return a.defs ? ' ' + (a.w === 'shot' ? 'A shot' : 'The ' + wName(a.w)) + ':' + defTheirs(by, a) : ''; }).join('');
    return l.acts.map(function (a) { return incomingOne(by, a); }).join(' ');
  }
  function incomingOne(by, a) {
    var s = a.sunk.length ? ' ' + sunkText(a.sunk) + '.' : '', t = tally(a.hits, a.cells.length - a.hits);
    if (a.nul) return by + ' used the ' + wName(a.w) + (a.w === 'shot' ? '' : ' at ' + nm(a.at)) + '.' + defTheirs(by, a) + ' <b>Nothing was fired at.</b>';
    return incomingBase(by, a, s, t) + defTheirs(by, a);
  }
  function incomingBase(by, a, s, t) {
    if (a.w === 'shot') return by + ' fired at ' + nm(a.at) + ': <b>' + (a.sunk.length ? sunkLabel(a.sunk[0]) : a.hits ? 'Hit' : 'Miss') + '</b>.';
    if (a.w === 'radar') return by + ' used the Radar around ' + nm(a.at) + '.';
    if (a.w === 'sonar') return by + ' used the Sonar on column ' + col(a.at) + '.';
    if (a.w === 'scout') return by + ' sent the Scout plane over ' + (a.dir === 'down' ? 'column ' + col(a.at) : 'row ' + row(a.at)) + '.';
    if (RUN[a.w]) return by + ' sent a' + (a.w === 'torpedo' ? ' Torpedo' : ' Torpedo bomber') + ' along row ' + row(a.at) + ': <b>' + (a.hits ? 'Hit' : 'Miss') + '</b>.' + s;
    if (a.w === 'dive' && a.to != null) return by + ' sent a Dive bomb at ' + nm(a.at) + '. It swerved to ' + nm(a.to) + ': <b>Hit</b>.' + s;
    if (a.w === 'twin') return by + ' fired a Twin shot at ' + nm(a.at) + ' and ' + nm(a.at2) + ': <b>' + t + '</b>.' + s;
    return by + ' used the ' + wName(a.w) + ' at ' + nm(a.at) + ': <b>' + t + '</b>.' + s;
  }
  // The cover's line: where, never what was hit.
  function coverLine(l) {
    if (!l) return '';
    var by = P(l.p), a = l.acts[0];
    if (l.acts.length > 1 && st.cfg.salvo) return by + ' fired a salvo of ' + l.acts.length + '.';
    if (l.acts.length > 1) return by + ' took ' + l.acts.length + ' shots: ' + l.acts.map(function (x) { return x.w === 'shot' ? nm(x.at) : 'the ' + wName(x.w); }).join(', ') + '.';
    if (a.w === 'shot') return by + ' fired at ' + nm(a.at) + '.';
    return by + ' used the ' + wName(a.w) + '.';
  }
  function passNow() {
    clearTimeout(passTimer);
    if (!passing) return;
    passing = false;
    showCover(st.turn, 'pass', coverLine(st.last));
  }
  // Effects only, after the turn is made, saved and drawn. Each under 1 s; FX skips them all
  // when Effects is off, and keeps only colour cues (no movement) with reduced motion.
  function effects(r, win) {
    var FX = window.FX;
    if (!FX || !FX.on() || !targetSea) return;
    var sea0 = targetSea, g = sea0.querySelector('.grid'), pencil = cssVar('--pencil'), spot = cssVar('--spot'), n = size(), o = 1 - viewer;
    var el = function (i) { return sea0.querySelector('.cell[data-i="' + i + '"]'); };
    var anyHit = false, sunk = [];
    r.acts.forEach(function (a, k) {
      if (a.hits) anyHit = true;
      sunk = sunk.concat(a.sunk);
      setTimeout(function () {
        if (targetSea !== sea0) return;
        defFx(a, el);
        if (a.nul) return;
        if (INFO[a.w] && a.w !== 'radar') {
          // Sonar and Scout: a sweep along the line, then the result pops.
          FX.sweep(a.cells.map(el).filter(Boolean), pencil);
          var at0 = el(a.at);
          setTimeout(function () { if (at0 && targetSea === sea0) FX.pop(at0.querySelector('.scan-n') || at0, 0.3); }, 300);
          return;
        }
        if (a.w === 'radar') {
          // A sweep round the centre, then the number pops.
          var c = Math.floor(a.at / n), cc = a.at % n;
          var ring = a.cells.slice().sort(function (x, y) {
            var ax = Math.atan2(x % n - cc, c - Math.floor(x / n)), ay = Math.atan2(y % n - cc, c - Math.floor(y / n));
            return (ax < 0 ? ax + 7 : ax) - (ay < 0 ? ay + 7 : ay);
          }).filter(function (i) { return i !== a.at; }).map(el);
          FX.sweep(ring, pencil);
          var mid = el(a.at);
          setTimeout(function () { if (mid && targetSea === sea0) FX.pop(mid.querySelector('.scan-n') || mid, 0.3); }, 260);
          return;
        }
        var els = a.cells.map(el).filter(Boolean), step = RUN[a.w] || a.w === 'sub' ? 28 : 0;
        if (RUN[a.w] || a.w === 'air' || a.w === 'sub') FX.sweep(els, pencil);       // the trail
        if (a.w === 'cross' || a.w === 'xbomb' || a.w === 'depth' || a.w === 'bomber') FX.burst(el(a.at), 12, 0.9);   // the blast
        if (a.w === 'atomic') { FX.burst(el(a.at), 26, 1.5); FX.glow(el(a.at), spot, 600); }
        if (a.w === 'gun' && els[0]) FX.burst(els[0], 12, 0.9);
        els.forEach(function (e, j) {
          setTimeout(function () {
            if (targetSea !== sea0) return;
            if (e.classList.contains('hit')) { FX.pop(e, 0.14); FX.burst(e, 9, 0.6); }
            else { FX.pop(e, 0.08); FX.glow(e, pencil, 380); }                // the splash
          }, j * step);
        });
      }, k * 150);
    });
    if (anyHit) FX.vibrate(sunk.length ? 25 : 12);
    if (!sunk.length) return;
    setTimeout(function () {
      if (targetSea !== sea0) return;
      sunk.forEach(function (id) {
        var s = (st.fleets[o] || []).filter(function (x) { return x.id === id; })[0];
        if (s) FX.sweep(SB.cells(s, n).map(el), spot);
      });
      if (!FX.reduced() && g.animate) {
        g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' },
          { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 320, easing: 'ease-out' });
      }
      FX.badge(g, win ? 'Fleet sunk' : sunk.length > 1 ? 'Sunk: ' + sunk.length + ' ships' : 'Sunk: ' + shipName(sunk[0]), { place: 'over', ms: 1100 });
    }, Math.min(r.acts.length - 1, 4) * 150 + 120);
  }
  // A defense going off on the target sea: a flak burst (AA turret, spot red) or an underwater
  // blast (sea mine: a pencil ring that swells). Under 0.7 s; reduced motion keeps the colour ring only.
  function defFx(a, el) {
    (a.defs || []).forEach(function (x) {
      var e = el(x.at);
      if (!e || x.how === 'shot') return;
      if (x.t === 'aa') { FX.glow(e, cssVar('--spot'), 560); FX.burst(e, 16, 1.1, ['--spot', '--fg', '--muted']); FX.pop(e, 0.18); }
      else { FX.glow(e, cssVar('--pencil'), 680); FX.burst(e, 10, 0.6, ['--pencil', '--muted']); FX.pop(e, 0.1); }
    });
    if (a.defs && a.defs.some(function (x) { return x.how !== 'shot'; })) FX.vibrate(18);
  }
  function finishSoon() {
    setTimeout(function () { passing = false; finish(); showOver(true); }, WIN_MS);
  }
  function onResign() {
    var p = viewer, o = 1 - p;
    if (!window.confirm(P(p) + ': resign this game? ' + P(o) + ' wins.')) return;
    SB.resign(st, p);
    finish();
    showOver(true);
  }
  function onNew() {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    newGame();
  }
  function newGame() {
    clearTimeout(passTimer); passing = false;
    st = SB.create(readSet()); draft = []; ddraft = []; sel = null; vert = false; rec = false;
    save();
    hideCover();
    showChooser();
  }

  // =================== stats ===================
  function finish() {
    if (rec || st.phase !== 'over') return;
    rec = true;
    var w = st.winner, acc = SB.accuracy(st, w), sank = st.reason === 'sunk';
    var r = { result: 'end', level: st.cfg.fleet, extra: { p1: w === 0 ? 1 : 0, p2: w === 1 ? 1 : 0,
      sinkWins: sank ? 1 : 0, winShots: sank ? st.shots[w].length : 0, resigns: sank ? 0 : 1,
      special: st.cfg.mode === 'special' ? 1 : 0, salvo: st.cfg.salvo ? 1 : 0, again: st.cfg.again ? 1 : 0, pity: st.cfg.pity ? 1 : 0 } };
    // Weapon uses this game, both players together (Special mode only).
    if (st.cfg.mode === 'special') SB.WEAPONS.forEach(function (d) { if (d.uses) r.extra[d.id] = (st.used[0][d.id] || 0) + (st.used[1][d.id] || 0); });
    // Defenses this game, both players together: games with them, times one went off, whole attacks
    // it stopped (nullified), and defenses destroyed by fire.
    if (st.cfg.defenses) {
      var all = st.defs[0].concat(st.defs[1]);
      r.extra.defenses = 1;
      r.extra.defTrig = all.filter(function (d) { return d.end === 'stop' || d.end === 'null'; }).length;
      r.extra.defNull = all.filter(function (d) { return d.end === 'null'; }).length;
      r.extra.defShot = all.filter(function (d) { return d.end === 'shot'; }).length;
    }
    // Best accuracy compares single shots only, so Special games do not set it.
    if (acc != null && sank && st.cfg.mode !== 'special') r.score = acc;
    if (window.Stats) Stats.record('seabattle', r);
    save();
  }

  // =================== over ===================
  function showOver(fresh) {
    screen = 'over'; targetSea = ownSea = null;
    var w = st.winner, l = 1 - w;
    setBand(w, 'Game over');
    var how = st.reason === 'sunk'
      ? 'Sank the whole fleet in ' + st.shots[w].length + (special() ? ' squares fired at, ' : ' shots, ') + SB.accuracy(st, w) + '% on target.'
      : P(l) + ' resigned.';
    var used = '';
    if (special()) {
      used = [0, 1].map(function (p) {
        var u = SB.WEAPONS.filter(function (d) { return st.used[p][d.id]; }).map(function (d) { return d.name + ' ' + st.used[p][d.id]; });
        return P(p) + ': ' + (u.length ? u.join(', ') : 'no weapons') + '.';
      }).join(' ');
      used = '<p class="used">Weapons used. ' + esc(used) + '</p>';
    }
    stage.innerHTML = '<div class="win p' + w + '" id="win">' + mk(w, 'mk-big') + '<h2>' + P(w) + ' wins</h2><p>' + esc(how) + '</p>' + used + '</div>' +
      '<div class="act"><button id="show-both" class="btn primary" type="button">Reveal both boards</button>' +
      '<button id="new" class="btn" type="button">New game</button></div>' +
      '<div class="both" id="both" hidden></div>' + record();
    $('show-both').addEventListener('click', revealBoth);
    $('new').addEventListener('click', newGame);
    if (fresh && window.FX) {
      FX.confetti();
      FX.vibrate(30);
      FX.pop($('win').querySelector('.mk'), 0.2);
    }
    $('show-both').focus({ preventScroll: true });
  }
  function revealBoth() {
    var box = $('both');
    box.hidden = false;
    box.innerHTML = '';
    [0, 1].forEach(function (p) {
      var o = 1 - p, f = document.createElement('figure');
      f.className = 'both-sea p' + p;
      var a = SB.accuracy(st, o);
      f.innerHTML = '<figcaption>' + mk(p) + '<b>' + P(p) + '\u2019s fleet</b><span class="muted">' +
        (st.shots[o].length ? P(o) + ' fired ' + st.shots[o].length + ', hit ' + SB.hits(st, o) + ' (' + a + '%)' : 'Not fired at') + '</span></figcaption>';
      var s = sea('view', '');
      f.appendChild(s);
      box.appendChild(f);
      var sunk = named(SB.sunkShips(st, p));
      paint(s, { kind: 'view', ships: named(st.fleets[p]), sunk: sunk, shots: st.shots[o], fleet: st.fleets[p], defs: st.defs[p] });
      s.querySelector('.grid').setAttribute('aria-label', P(p) + '\u2019s fleet, ' + SB.hits(st, o) + ' of ' +
        st.fleets[p].reduce(function (t, x) { return t + x.len; }, 0) + ' ship squares hit');
    });
    $('show-both').hidden = true;
    $('new').classList.add('primary');
    box.scrollIntoView({ block: 'nearest', behavior: window.FX && FX.reduced() ? 'auto' : 'smooth' });
  }
  function record() {
    if (!window.Stats) return '';
    var s = Stats.summary('seabattle'), sm = s.sums || {}, best = null;
    for (var k in s.best) if (s.best[k].score != null && (best == null || s.best[k].score > best)) best = s.best[k].score;
    var avg = sm.sinkWins ? Math.round(sm.winShots / sm.sinkWins) : null;
    return '<dl class="record"><div><dt>Games</dt><dd>' + s.played + '</dd></div>' +
      '<div><dt>' + mk(0) + 'Player 1 wins</dt><dd>' + (sm.p1 || 0) + '</dd></div>' +
      '<div><dt>' + mk(1) + 'Player 2 wins</dt><dd>' + (sm.p2 || 0) + '</dd></div>' +
      '<div><dt>Average shots to win</dt><dd>' + (avg == null ? '–' : avg) + '</dd></div>' +
      '<div><dt>Best accuracy</dt><dd>' + (best == null ? '–' : best + '%') + '</dd></div>' +
      '<div><dt>Special weapons games</dt><dd>' + (sm.special || 0) + '</dd></div></dl>';
  }

  // =================== cover ===================
  // kind: 'pass' (hand the phone over) or 'pause'. The cover is for player p; revealing goes to their setup or turn.
  function showCover(p, kind, text) {
    clearTimeout(passTimer);
    if (passing) { passing = false; kind = 'pass'; text = coverLine(st.last); }
    picks = [];
    screen = 'cover';
    cv = { p: p, kind: kind };
    stage.innerHTML = '';                 // no board in the page while covered
    targetSea = ownSea = setupSea = null;
    ghost = null; drag = null; aim = -1;
    toastEl.textContent = '';
    if (window.FX) document.querySelectorAll('.fx-badge').forEach(function (b) { b.remove(); });
    cover.className = 'cover p' + p;
    cover.dataset.p = String(p);
    cover.querySelector('.mk-big').outerHTML = mk(p, 'mk-big');
    var setup = st.phase === 'setup';
    $('cv-title').textContent = kind === 'pause' ? 'Paused' : 'Pass the phone to ' + P(p);
    $('cv-text').textContent = (text || (setup ? P(p) + ' is placing ships.' : P(p) + '\u2019s turn.') + ' The boards are hidden.') +
      (st.phase === 'battle' && st.cfg.pity && SB.movesLeft(st) === 2 && st.turn === p ? ' Pity: ' + P(p) + ' gets 2 shots this turn.' : '');
    rvLabel.textContent = 'I\'m ' + P(p) + ', show my board';
    revealBtn.classList.remove('armed', 'holding');
    $('cv-hint').textContent = 'Press and hold, or tap twice.';
    document.body.classList.add('covered');
    cover.hidden = false;
    shown = true;
    save();
    revealBtn.focus({ preventScroll: true });
  }
  function hideCover() {
    cover.hidden = true;
    document.body.classList.remove('covered');
    shown = false;
    cv = null;
  }
  function reveal() {
    if (!cv) return;
    var p = cv.p;
    hideCover();
    guardUntil = Date.now() + 300;       // the lifting finger must not tap a square
    if (st.phase === 'setup') showSetup(p);
    else if (st.phase === 'battle') showBattle(p);
    else showOver(false);
    window.scrollTo(0, 0);
  }
  // Hold to reveal (a fill runs across the button), or two taps within 2.5 s (keyboard too).
  var holdT = 0, armT = 0;
  revealBtn.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    revealBtn.classList.add('holding');
    clearTimeout(holdT);
    holdT = setTimeout(function () { revealBtn.classList.remove('holding'); reveal(); }, HOLD_MS);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
    revealBtn.addEventListener(t, function () { clearTimeout(holdT); revealBtn.classList.remove('holding'); });
  });
  revealBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  revealBtn.addEventListener('click', function () {
    if (!shown) return;
    if (revealBtn.classList.contains('armed')) { clearTimeout(armT); reveal(); return; }
    revealBtn.classList.add('armed');
    $('cv-hint').textContent = 'Tap again to show ' + P(cv.p) + '\u2019s board.';
    clearTimeout(armT);
    armT = setTimeout(function () {
      revealBtn.classList.remove('armed');
      if (shown) $('cv-hint').textContent = 'Press and hold, or tap twice.';
    }, 2500);
  });

  // ---- pause and privacy ----
  function pause() {
    if (screen === 'setup' || screen === 'battle') showCover(passing ? st.turn : viewer, 'pause');
  }
  pauseBtn.addEventListener('click', pause);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (screen === 'cover') return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (e.key === 'Escape' && document.activeElement && document.activeElement.closest('details[open]')) return;
      e.preventDefault(); pause(); return;
    }
    if ((e.key === 'r' || e.key === 'R') && screen === 'setup') { e.preventDefault(); rotate(); }
    if (screen === 'battle' && special() && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) {
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); flipDir(); return; }
      var ws = SB.armsOf(st, viewer), k = +e.key;
      if (k >= 1 && k <= ws.length) { e.preventDefault(); pickWeapon(ws[k - 1].id); }
    }
  });
  // Hidden (another app, the lock screen, a tab switch, back/forward): cover right away,
  // before the system takes its thumbnail.
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', pause);
  window.addEventListener('pageshow', function (e) { if (e.persisted) pause(); });

  // ---- start ----
  applyStyle();
  if (!load()) st = SB.create(readSet());
  if (st.phase === 'over') { if (!rec) finish(); showOver(false); }
  else if (st.phase === 'setup' && st.turn === 0 && !draft.length) showChooser();
  else showCover(st.turn, 'pause');
})();
