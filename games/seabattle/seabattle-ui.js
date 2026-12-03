// Sea Battle UI: two players pass one phone. Screens:
//   setup  - one player places their fleet (tap or drag, Rotate, Random, Clear, Ready)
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

  var st, screen = 'setup', viewer = 0, draft = [], sel = null, vert = false, aim = -1;
  var rec = false, passTimer = 0, guardUntil = 0, focusIdx = 0, shown = false, cv = null;

  // ---- saved rules for the next new game ----
  function readSet() {
    try { var s = JSON.parse(localStorage.getItem(SET_KEY)); if (s && typeof s === 'object') return SB.config(s); } catch (e) { /* default */ }
    return SB.config();
  }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(st.cfg)); } catch (e) { /* ignore */ } }
  function save() {
    try {
      var o = JSON.parse(JSON.stringify(st));
      o.draft = st.phase === 'setup' ? draft : [];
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
  function inProgress() { return st.phase === 'battle' || (st.phase === 'setup' && (draft.length > 0 || st.turn === 1)); }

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

  // ---- the turn band: who is playing, in their colour and with their marker ----
  function setBand(p, text) {
    band.hidden = false;
    band.className = 'band p' + p;
    band.dataset.p = String(p);
    $('sb').className = 'sb p' + p;
    bandText.innerHTML = mk(p) + '<span>' + esc(text) + '</span>';
    pauseBtn.hidden = st.phase === 'over';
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
  // Paint a sea from what is known. ships: drawn ships (own fleet, or sunk ones on a target),
  // shots: cells fired at on this sea, by the other player; fleet: the real ships under it (for hit/miss).
  function paint(wrap, o) {
    var n = size(), els = cellsOf(wrap), map = {}, sunk = {};
    (o.ships || []).forEach(function (s) {
      var e = edges(s);
      for (var i in e) map[i] = { ship: s, e: e[i] };
    });
    (o.sunk || []).forEach(function (s) { SB.cells(s, n).forEach(function (i) { sunk[i] = s; }); });
    // Radar results: the latest number per centre square. Salvo picks: number at the picked square.
    var scan = {}, pv = {}, pick = {}, pickAt = {};
    (o.scans || []).forEach(function (x) { scan[x.at] = x.n; });
    (o.pv || []).forEach(function (i) { pv[i] = 1; });
    (o.picks || []).forEach(function (q, k) {
      SB.area(st.cfg, q.w, q.at, q.dir).forEach(function (i) { if (q.w !== 'torpedo' || o.shots.indexOf(i) < 0) pick[i] = 1; });
      pickAt[q.at] = k + 1;
    });
    els.forEach(function (el, i) {
      var shot = o.shots.indexOf(i) >= 0, hit = shot && !!SB.shipAt(o.fleet || [], i, n), m = map[i];
      var cls = 'cell';
      if (m) cls += ' ship ' + m.e.join(' ');
      if (sunk[i]) cls += ' sunk';
      if (shot) cls += hit ? ' hit' : ' miss';
      if (o.last && o.last[i]) cls += ' last';
      if (o.aim === i) cls += ' aim';
      if (pv[i]) cls += o.pvKind === 'radar' ? ' pv pv-scan' : o.pvKind === 'torpedo' ? ' pv pv-run ' + (o.pvDir === 'right' ? 'pv-l' : 'pv-r') : ' pv';
      if (pick[i]) cls += ' pick';
      if (scan[i] != null) cls += ' scan';
      if (o.ghost && o.ghost.cells.indexOf(i) >= 0) cls += o.ghost.bad ? ' ghost bad' : ' ghost';
      if (o.sel && m && m.ship.id === o.sel) cls += ' sel';
      el.className = cls;
      el.innerHTML = (hit ? X_SVG : '') + (scan[i] != null ? '<span class="scan-n" aria-hidden="true">' + scan[i] + '</span>' : '') +
        (pickAt[i] ? '<span class="pick-n" aria-hidden="true">' + pickAt[i] + '</span>' : '');
      if (el.tagName === 'BUTTON') {
        var t = nm(i) + ', ';
        if (o.kind === 'target') {
          t += shot ? (sunk[i] ? 'sunk ' + sunk[i].name : hit ? 'hit' : 'miss') : 'not fired at';
          if (scan[i] != null) t += ', radar: ' + scan[i] + ' hidden ship ' + (scan[i] === 1 ? 'square' : 'squares') + ' around here';
          if (pickAt[i]) t += ', salvo pick ' + pickAt[i] + ', tap to take it back';
          else if (pick[i]) t += ', in your salvo';
          if (o.aim === i) t += ', aimed, tap again to confirm';
          else if (pv[i]) t += ', in the target area';
        } else t += m ? shipName(m.ship.id) + (o.sel === m.ship.id ? ', picked up' : '') : 'water';
        el.setAttribute('aria-label', t);
        el.tabIndex = i === focusIdx ? 0 : -1;
      }
    });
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

  // =================== setup ===================
  var setupSea = null, ghost = null, drag = null, eatClick = false;
  function showSetup(p) {
    screen = 'setup'; viewer = p; aim = -1; ghost = null; drag = null;
    if (sel && !SB.shipDef(st.cfg, sel)) sel = null;
    if (!sel) sel = nextUnplaced();
    setBand(p, P(p) + ', place your ships');
    var c = st.cfg, rules = c.fleet === 'small' ? 'Small fleet, 8 × 8' : 'Classic fleet, 10 × 10';
    rules += c.mode === 'special' ? '. Special weapons' : '. Classic shots';
    rules += c.touch ? '. Ships may touch' : '. Ships may not touch';
    rules += c.salvo ? '. Salvo: a shot for each ship afloat.' : c.again ? '. A hit shoots again.' : '. One shot a turn.';
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>';
    setupSea = sea('own', P(p) + '\u2019s sea. Pick a ship, then tap where its front goes.');
    stage.appendChild(setupSea);
    var tray = document.createElement('div');
    tray.className = 'fleet-tray'; tray.id = 'tray';
    tray.setAttribute('role', 'group'); tray.setAttribute('aria-label', 'Your ships');
    SB.shipsOf(st.cfg).forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn shipbtn'; b.dataset.id = d.id;
      b.innerHTML = '<span class="sn">' + d.name + '</span><span class="blocks" aria-hidden="true">' + new Array(d.len + 1).join('<i></i>') + '</span>';
      tray.appendChild(b);
    });
    stage.appendChild(tray);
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
    if (p === 0 && st.turn === 0) {
      var rd = document.createElement('details');
      rd.className = 'rules'; rd.id = 'rules';
      rd.innerHTML = '<summary><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg> Rules <span class="muted" id="rules-now"></span></summary>' +
        '<div class="rules-body"><div class="seg" role="group" aria-label="Fleet">' +
        '<button type="button" class="btn" data-fleet="classic">Classic 10 × 10</button><button type="button" class="btn" data-fleet="small">Small 8 × 8</button></div>' +
        '<div class="seg" role="group" aria-label="Mode">' +
        '<button type="button" class="btn" data-mode="classic">Classic shots</button><button type="button" class="btn" data-mode="special">Special weapons</button></div>' +
        '<div class="row"><button type="button" class="btn" id="r-touch" aria-pressed="false">Ships may touch</button>' +
        '<button type="button" class="btn" id="r-salvo" aria-pressed="false">Salvo</button>' +
        '<button type="button" class="btn" id="r-again" aria-pressed="false">Hit = shoot again</button></div>' +
        '<p class="rules-note" id="rules-note"></p></div>';
      stage.appendChild(rd);
      rd.addEventListener('click', onRules);
    } else {
      var rl = document.createElement('p');
      rl.className = 'rules-line';
      rl.textContent = 'Rules: ' + rules;
      stage.appendChild(rl);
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
      save(); renderSetup();
      msg('Ships placed at random. Press Ready, or move them.');
    });
    $('clear').addEventListener('click', function () {
      draft = []; sel = nextUnplaced(); ghost = null;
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
  function nextUnplaced() {
    var d = SB.shipsOf(st.cfg).filter(function (x) { return !placed(x.id); })[0];
    return d ? d.id : null;
  }
  function bow(i, off, v) { var n = size(); return v ? i - off * n : i - off; }
  function cand(id, at, v) {
    var d = SB.shipDef(st.cfg, id), n = size();
    return { id: id, len: d.len, r: Math.floor(at / n), c: at % n, v: !!v };
  }
  // A cell index for the bow can wrap a row when dragging across; refuse that as off the sea.
  function fits(s, at) { var n = size(); return at >= 0 && at < n * n && SB.cells(s, n) !== null; }
  var WHY = { bounds: 'Off the sea. Try another square.', overlap: 'Another ship is there.', touch: 'Ships may not touch, not even at a corner.' };
  function preview(i, off, v) {
    if (!sel || i < 0) { ghost = null; renderSetup(); return; }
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
    ghost = { cells: cs, bad: !!SB.check(draft, c, st.cfg) };
    renderSetup();
  }
  function put(id, at, v) {
    var s = cand(id, at, v), err = fits(s, at) ? SB.check(draft, s, st.cfg) : 'bounds';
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
    var on = shipOn(i);
    ghost = null;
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
    if (!left.length) msg('All ships placed. Press Ready, or tap a ship to move it.');
    else if (sel && !placed(sel)) {
      var d = SB.shipDef(st.cfg, sel);
      msg('Place the <b>' + d.name + '</b> (' + d.len + '): tap where its front goes. ' + (vert ? 'Down.' : 'Across.'));
    } else msg('Pick a ship, then tap the sea.');
  }
  function renderSetup() {
    if (screen !== 'setup' || !setupSea) return;
    paint(setupSea, { kind: 'own', ships: named(draft), shots: [], fleet: [], ghost: ghost, sel: sel });
    Array.prototype.forEach.call(stage.querySelectorAll('.shipbtn'), function (b) {
      var d = SB.shipDef(st.cfg, b.dataset.id), on = placed(b.dataset.id);
      b.classList.toggle('placed', !!on);
      b.setAttribute('aria-pressed', sel === b.dataset.id ? 'true' : 'false');
      b.setAttribute('aria-label', d.name + ', ' + d.len + ' squares, ' + (on ? 'placed at ' + nm(on.r * size() + on.c) : 'not placed'));
    });
    var all = SB.validFleet(draft, st.cfg), rd = $('ready');
    rd.disabled = !all;
    var rot = $('rotate');
    rot.setAttribute('aria-label', 'Rotate' + (sel && placed(sel) ? ' the ' + shipName(sel) : ', ships go ' + (vert ? 'down' : 'across')));
    var rn = $('rules-now');
    if (rn) {
      var c = st.cfg;
      rn.textContent = (c.fleet === 'small' ? 'Small 8 × 8' : 'Classic 10 × 10') + (c.mode === 'special' ? ', weapons' : '') +
        (c.touch ? ', may touch' : '') + (c.salvo ? ', salvo' : '') + (c.again ? ', hit shoots again' : '');
      Array.prototype.forEach.call(stage.querySelectorAll('[data-fleet]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.fleet === c.fleet)); });
      Array.prototype.forEach.call(stage.querySelectorAll('[data-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === c.mode)); });
      $('r-touch').setAttribute('aria-pressed', String(c.touch));
      $('r-salvo').setAttribute('aria-pressed', String(c.salvo));
      $('r-again').setAttribute('aria-pressed', String(c.again));
      $('r-again').disabled = c.salvo;
      $('r-again').title = c.salvo ? 'Off while Salvo is on' : '';
      var notes = [];
      if (c.mode === 'special') notes.push(c.fleet === 'small' ? 'Weapons: Radar, Cross bomb, Torpedo (no Carrier, so no Air strike).' : 'Weapons: Radar, Cross bomb, Torpedo, Air strike.');
      if (c.salvo) notes.push('Salvo: one shot for each of your ships afloat. Hit = shoot again is off.');
      $('rules-note').textContent = notes.join(' ');
      $('rules-note').hidden = !notes.length;
    }
  }
  function onRules(e) {
    var b = e.target.closest('button');
    if (!b) return;
    var c = SB.config(st.cfg);
    if (b.dataset.fleet) c.fleet = b.dataset.fleet;
    else if (b.dataset.mode) c.mode = b.dataset.mode;
    else if (b.id === 'r-touch') c.touch = !c.touch;
    else if (b.id === 'r-salvo') c.salvo = !c.salvo;
    else if (b.id === 'r-again') c.again = !c.again;
    else return;
    var sizeChange = c.fleet !== st.cfg.fleet;
    st.cfg = SB.config(c);
    if (sizeChange || draft.some(function (s) { return SB.check(draft, s, st.cfg); })) {
      if (draft.length) toast(sizeChange ? 'New sea size: place your ships again.' : 'Some ships touch: place them again.');
      draft = []; sel = null;
    }
    saveSet(); save();
    showSetup(0);
    $('rules').open = true;
    var again = stage.querySelector(b.dataset.fleet ? '[data-fleet="' + b.dataset.fleet + '"]' : b.dataset.mode ? '[data-mode="' + b.dataset.mode + '"]' : '#' + b.id);
    if (again) again.focus();
  }
  function onReady() {
    var p = viewer;
    if (!SB.setFleet(st, p, draft)) { msg('Place every ship first.', 'bad'); return; }
    draft = []; sel = null; vert = false;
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
    right: '<path d="M4 12h16M14 6l6 6-6 6"/>', left: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    across: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>', down: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>'
  };
  function icon(w) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[w] + '</svg>';
  }
  var VERB = { shot: 'Fire at', radar: 'Scan at', cross: 'Bomb at', air: 'Strike at', torpedo: 'Torpedo' };
  var HINT = {
    shot: 'Single shot: one square.',
    radar: 'Radar: tap the middle of a 3 × 3 area. It tells how many ship squares there are not hit yet.',
    cross: 'Cross bomb: tap the middle of a + of 5 squares.',
    torpedo: 'Torpedo: tap a row. It runs in from the edge until it hits a ship.',
    air: 'Air strike: tap the middle of 3 squares in a line.'
  };
  var targetSea = null, ownSea = null, wpn = 'shot', dirs = { torpedo: 'left', air: 'across' }, picks = [];
  function special() { return st.cfg.mode === 'special'; }
  function wName(w) { return SB.weapon(w).name; }
  function row(i) { return Math.floor(i / size()) + 1; }
  function pickFor(i) { var q = { w: wpn, at: i }; if (dirs[wpn]) q.dir = dirs[wpn]; return q; }
  function tgt(i) { return wpn === 'torpedo' ? 'row ' + row(i) : nm(i); }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  // Uses left of weapon w for the viewer, minus picks already in this salvo.
  function usable(w) { return SB.left(st, viewer, w) - picks.filter(function (q) { return q.w === w; }).length; }
  // The squares of player p's latest turn (not Radar), for the "last" ring.
  function lastSet(p) {
    var out = {}, l = st.last;
    if (l && l.p === p) l.acts.forEach(function (a) { if (a.w !== 'radar') a.cells.forEach(function (i) { out[i] = 1; }); });
    return out;
  }

  function showBattle(p) {
    // Each turn starts on the single shot, Torpedo from the left, Air strike across.
    screen = 'battle'; viewer = p; aim = -1; picks = []; wpn = 'shot'; dirs = { torpedo: 'left', air: 'across' };
    setBand(p, P(p) + '\u2019s turn');
    var o = 1 - p, sp = special();
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>';
    var cap = document.createElement('p');
    cap.className = 'sea-cap';
    cap.innerHTML = mk(o) + '<span>' + P(o) + '\u2019s sea</span><span class="muted" id="tally"></span>';
    stage.appendChild(cap);
    targetSea = sea('target', P(o) + '\u2019s sea. Tap a square, then tap it again to ' + (st.cfg.salvo ? 'add it to your salvo.' : 'fire.'));
    stage.appendChild(targetSea);
    if (sp) {
      var arms = document.createElement('div');
      arms.className = 'arms'; arms.id = 'arms';
      arms.setAttribute('role', 'group'); arms.setAttribute('aria-label', 'Your weapons');
      arms.innerHTML = SB.weaponsOf(st.cfg).map(function (d, k) {
        return '<button type="button" class="btn arm" data-w="' + d.id + '" title="' + d.name + ' (' + (k + 1) + ')">' + icon(d.id) +
          '<span class="an">' + d.short + '</span><span class="ac"></span></button>';
      }).join('');
      stage.appendChild(arms);
      arms.addEventListener('click', function (e) { var b = e.target.closest('.arm'); if (b && !b.disabled) pickWeapon(b.dataset.w); });
    }
    var act = document.createElement('div');
    act.className = 'act';
    act.innerHTML = '<button id="dir" class="btn dir" type="button" hidden></button>' +
      '<button id="fire" class="btn primary fire" type="button" disabled>' + icon('shot') + ' <span>Fire</span></button>' +
      '<button id="pass" class="btn primary pass" type="button" hidden>Hide and pass to ' + P(o) + '</button>';
    stage.appendChild(act);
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
    if (l && l.p === o) msg(incoming(l) + ' Your turn.' + (st.cfg.salvo ? ' ' + salvoHint() : ''));
    else msg(st.cfg.salvo ? salvoHint() : 'Pick a square on ' + P(o) + '\u2019s sea.');
  }
  function salvoHint() { var n = SB.perTurn(st); return 'Salvo: place ' + n + (n === 1 ? ' shot' : ' shots') + ', then fire them together.'; }

  function renderBattle(passing) {
    if (!targetSea) return;
    var p = viewer, o = 1 - p, sp = special();
    var sunkO = named(SB.sunkShips(st, o)), sunkP = named(SB.sunkShips(st, p));
    // The squares the aimed weapon would cover (a Torpedo: the new squares on its row).
    var pv = aim >= 0 ? SB.area(st.cfg, wpn, aim, dirs[wpn]) : null;
    if (pv && wpn === 'torpedo') pv = pv.filter(function (i) { return st.shots[p].indexOf(i) < 0; });
    // Target: only what p has learned. Sunk ships drawn with their outline; nothing else of o's fleet.
    paint(targetSea, { kind: 'target', ships: sunkO, sunk: sunkO, shots: st.shots[p], fleet: st.fleets[o],
      aim: aim, pv: pv, pvKind: wpn, pvDir: dirs[wpn], picks: picks, scans: st.scans[p], last: lastSet(p) });
    paint(ownSea, { kind: 'view', ships: named(st.fleets[p]), sunk: sunkP, shots: st.shots[o], fleet: st.fleets[p], last: lastSet(o) });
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
      var lab = { left: 'From left', right: 'From right', across: 'Across', down: 'Down' }[dd];
      dirB.innerHTML = icon(dd === 'left' ? 'right' : dd === 'right' ? 'left' : dd) + ' <span>' + lab + '</span>';
      dirB.setAttribute('aria-label', (wpn === 'torpedo' ? 'Torpedo comes in ' : 'Air strike goes ') + lab.toLowerCase() + '. Change (R)');
    }
    var fire = $('fire'), text;
    if (st.cfg.salvo) {
      var n = SB.perTurn(st);
      text = aim >= 0 ? 'Add ' + tgt(aim) + ' (' + (picks.length + 1) + ' of ' + n + ')' : 'Fire salvo' + (picks.length ? ' (' + picks.length + ' of ' + n + ')' : '');
      fire.disabled = !!passing || (aim < 0 && !picks.length);
    } else {
      text = aim >= 0 ? VERB[wpn] + ' ' + tgt(aim) : 'Fire';
      fire.disabled = !!passing || aim < 0;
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
    wpn = w;
    if (aim >= 0 && SB.checkTurn(st, picks.concat([pickFor(aim)]))) aim = -1;
    renderBattle();
    if (aim >= 0) previewMsg(); else msg(HINT[w]);
  }
  function flipDir() {
    if (!special() || !dirs[wpn] || passing) return;
    dirs[wpn] = { left: 'right', right: 'left', across: 'down', down: 'across' }[dirs[wpn]];
    if (aim >= 0 && SB.checkTurn(st, picks.concat([pickFor(aim)]))) aim = -1;
    renderBattle();
    if (aim >= 0) previewMsg();
    else msg(wpn === 'torpedo' ? 'The Torpedo comes in from the ' + dirs.torpedo + '.' : 'The Air strike goes ' + dirs.air + '.');
  }
  function previewMsg() {
    var cs = SB.area(st.cfg, wpn, aim, dirs[wpn]), t;
    var how = 'Tap it again, or press ' + (st.cfg.salvo ? 'Add' : wpn === 'radar' ? 'Scan' : wpn === 'shot' ? 'Fire' : VERB[wpn].split(' ')[0]) + '.';
    if (wpn === 'shot') t = 'Fire at <b>' + nm(aim) + '</b>?';
    else if (wpn === 'radar') t = 'Scan the <b>' + cs.length + ' squares</b> around ' + nm(aim) + '?';
    else if (wpn === 'torpedo') t = 'Torpedo along <b>row ' + row(aim) + '</b>, from the ' + dirs.torpedo + '?';
    else {
      var fresh = cs.filter(function (i) { return st.shots[viewer].indexOf(i) < 0; }).length;
      t = wName(wpn) + ' on <b>' + fresh + (fresh < cs.length ? ' new' : '') + (fresh === 1 ? ' square' : ' squares') + '</b> at ' + nm(aim) + '?';
    }
    msg(t + ' ' + how);
  }
  function tapTarget(i) {
    if (passing || Date.now() < guardUntil || st.phase !== 'battle' || st.turn !== viewer) return;
    if (st.cfg.salvo && aim !== i) {
      for (var k = 0; k < picks.length; k++) {
        if (picks[k].at !== i) continue;
        picks.splice(k, 1);
        renderBattle();
        msg('Pick ' + (k + 1) + ' taken back. ' + (SB.perTurn(st) - picks.length) + ' to place.');
        return;
      }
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
    if (aim < 0) return;
    var q = pickFor(aim);
    if (!st.cfg.salvo) { doTurn([q]); return; }
    if (SB.checkTurn(st, picks.concat([q]))) return;
    picks.push(q); aim = -1;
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
    aim = -1; picks = [];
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
      msg(d.html + ' Shoot again.', 'hit');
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
  // What the player who moved learns: one line for the whole turn.
  function describe(acts) {
    var hits = 0, miss = 0, sunk = [], scans = [], h;
    acts.forEach(function (a) {
      if (a.w === 'radar') scans.push(a);
      else { hits += a.hits; miss += a.cells.length - a.hits; }
      sunk = sunk.concat(a.sunk);
    });
    var a = acts[0];
    if (acts.length > 1) {
      h = 'Salvo: <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') +
        scans.map(function (s) { return ' Radar at ' + nm(s.at) + ': ' + countText(s.n) + '.'; }).join('');
    } else if (a.w === 'radar') h = 'Radar at ' + nm(a.at) + ': <b>' + countText(a.n) + '</b>.';
    else if (a.w === 'shot') h = '<b>' + (sunk.length ? sunkLabel(sunk[0]) : hits ? 'Hit' : 'Miss') + '</b> at ' + nm(a.at) + '.';
    else if (a.w === 'torpedo') {
      h = 'Torpedo, row ' + row(a.at) + ': ' + (hits ? '<b>' + (sunk.length ? sunkLabel(sunk[0]) : 'Hit') + '</b> at ' + nm(a.cells[a.cells.length - 1]) + '.'
        : '<b>Miss</b>. It crossed the whole row.');
    } else h = wName(a.w) + ' at ' + nm(a.at) + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '');
    return { html: h, hit: hits > 0, sunk: sunk };
  }
  // What the other player is told when their turn starts.
  function incoming(l) {
    var by = P(l.p), a = l.acts[0], hits = 0, miss = 0, sunk = [];
    l.acts.forEach(function (x) { if (x.w !== 'radar') { hits += x.hits; miss += x.cells.length - x.hits; } sunk = sunk.concat(x.sunk); });
    var s = sunk.length ? ' ' + sunkText(sunk) + '.' : '';
    if (l.acts.length > 1) return by + ' fired a salvo of ' + l.acts.length + ': <b>' + tally(hits, miss) + '</b>.' + s;
    if (a.w === 'shot') return by + ' fired at ' + nm(a.at) + ': <b>' + (a.sunk.length ? sunkLabel(a.sunk[0]) : a.hits ? 'Hit' : 'Miss') + '</b>.';
    if (a.w === 'radar') return by + ' used the Radar around ' + nm(a.at) + '.';
    if (a.w === 'torpedo') return by + ' sent a Torpedo along row ' + row(a.at) + ': <b>' + (a.hits ? 'Hit' : 'Miss') + '</b>.' + s;
    return by + ' used the ' + wName(a.w) + ' at ' + nm(a.at) + ': <b>' + tally(hits, miss) + '</b>.' + s;
  }
  // The cover's line: where, never what was hit.
  function coverLine(l) {
    if (!l) return '';
    var by = P(l.p), a = l.acts[0];
    if (l.acts.length > 1) return by + ' fired a salvo of ' + l.acts.length + '.';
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
        var els = a.cells.map(el).filter(Boolean), step = a.w === 'torpedo' ? 28 : 0;
        if (a.w === 'torpedo' || a.w === 'air') FX.sweep(els, pencil);       // the trail
        if (a.w === 'cross') FX.burst(el(a.at), 12, 0.9);                     // the blast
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
    st = SB.create(readSet()); draft = []; sel = null; vert = false; rec = false;
    save();
    hideCover();
    showSetup(0);
  }

  // =================== stats ===================
  function finish() {
    if (rec || st.phase !== 'over') return;
    rec = true;
    var w = st.winner, acc = SB.accuracy(st, w), sank = st.reason === 'sunk';
    var r = { result: 'end', level: st.cfg.fleet, extra: { p1: w === 0 ? 1 : 0, p2: w === 1 ? 1 : 0,
      sinkWins: sank ? 1 : 0, winShots: sank ? st.shots[w].length : 0, resigns: sank ? 0 : 1,
      special: st.cfg.mode === 'special' ? 1 : 0, salvo: st.cfg.salvo ? 1 : 0 } };
    // Weapon uses this game, both players together (Special mode only).
    if (st.cfg.mode === 'special') SB.WEAPONS.forEach(function (d) { if (d.uses) r.extra[d.id] = (st.used[0][d.id] || 0) + (st.used[1][d.id] || 0); });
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
      paint(s, { kind: 'view', ships: named(st.fleets[p]), sunk: sunk, shots: st.shots[o], fleet: st.fleets[p] });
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
    $('cv-text').textContent = text || (setup ? P(p) + ' is placing ships.' : P(p) + '\u2019s turn.') + ' The boards are hidden.';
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
      var ws = SB.weaponsOf(st.cfg), k = +e.key;
      if (k >= 1 && k <= ws.length) { e.preventDefault(); pickWeapon(ws[k - 1].id); }
    }
  });
  // Hidden (another app, the lock screen, a tab switch, back/forward): cover right away,
  // before the system takes its thumbnail.
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', function (e) { if (e.persisted) pause(); });

  // ---- start ----
  if (!load()) st = SB.create(readSet());
  if (st.phase === 'over') { if (!rec) finish(); showOver(false); }
  else if (st.phase === 'setup' && st.turn === 0 && !draft.length) showSetup(0);
  else showCover(st.turn, 'pause');
})();
