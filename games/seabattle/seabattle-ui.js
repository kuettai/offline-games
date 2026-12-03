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
    els.forEach(function (el, i) {
      var shot = o.shots.indexOf(i) >= 0, hit = shot && !!SB.shipAt(o.fleet || [], i, n), m = map[i];
      var cls = 'cell';
      if (m) cls += ' ship ' + m.e.join(' ');
      if (sunk[i]) cls += ' sunk';
      if (shot) cls += hit ? ' hit' : ' miss';
      if (o.last === i) cls += ' last';
      if (o.aim === i) cls += ' aim';
      if (o.ghost && o.ghost.cells.indexOf(i) >= 0) cls += o.ghost.bad ? ' ghost bad' : ' ghost';
      if (o.sel && m && m.ship.id === o.sel) cls += ' sel';
      el.className = cls;
      el.innerHTML = hit ? X_SVG : '';
      if (el.tagName === 'BUTTON') {
        var t = nm(i) + ', ';
        if (o.kind === 'target') t += shot ? (sunk[i] ? 'sunk ' + sunk[i].name : hit ? 'hit' : 'miss') : (o.aim === i ? 'aimed, tap again to fire' : 'not fired at');
        else t += m ? shipName(m.ship.id) + (o.sel === m.ship.id ? ', picked up' : '') : 'water';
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
    rules += c.touch ? '. Ships may touch' : '. Ships may not touch';
    rules += c.again ? '. A hit shoots again.' : '. One shot a turn.';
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
        '<div class="row"><button type="button" class="btn" id="r-touch" aria-pressed="false">Ships may touch</button>' +
        '<button type="button" class="btn" id="r-again" aria-pressed="false">Hit = shoot again</button></div></div>';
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
      rn.textContent = (c.fleet === 'small' ? 'Small 8 × 8' : 'Classic 10 × 10') + (c.touch ? ', may touch' : '') + (c.again ? ', hit shoots again' : '');
      Array.prototype.forEach.call(stage.querySelectorAll('[data-fleet]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.fleet === c.fleet)); });
      $('r-touch').setAttribute('aria-pressed', String(c.touch));
      $('r-again').setAttribute('aria-pressed', String(c.again));
    }
  }
  function onRules(e) {
    var b = e.target.closest('button');
    if (!b) return;
    var c = SB.config(st.cfg);
    if (b.dataset.fleet) c.fleet = b.dataset.fleet;
    else if (b.id === 'r-touch') c.touch = !c.touch;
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
    var again = stage.querySelector(b.dataset.fleet ? '[data-fleet="' + b.dataset.fleet + '"]' : '#' + b.id);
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
  var targetSea = null, ownSea = null;
  function showBattle(p) {
    screen = 'battle'; viewer = p; aim = -1;
    setBand(p, P(p) + '\u2019s turn');
    var o = 1 - p;
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>';
    var cap = document.createElement('p');
    cap.className = 'sea-cap';
    cap.innerHTML = mk(o) + '<span>' + P(o) + '\u2019s sea</span><span class="muted" id="tally"></span>';
    stage.appendChild(cap);
    targetSea = sea('target', P(o) + '\u2019s sea. Tap a square, then tap it again to fire.');
    stage.appendChild(targetSea);
    var act = document.createElement('div');
    act.className = 'act';
    act.innerHTML = '<button id="fire" class="btn primary fire" type="button" disabled>' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg> <span>Fire</span></button>' +
      '<button id="pass" class="btn primary pass" type="button" hidden>Hide and pass to ' + P(o) + '</button>';
    stage.appendChild(act);
    var low = document.createElement('div');
    low.className = 'lower';
    low.innerHTML = '<figure class="own"><figcaption>' + mk(p) + ' Your fleet</figcaption></figure>' +
      '<div class="track"><p class="track-h">Enemy ships</p><ul class="tracker" id="tracker"></ul></div>';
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
    $('fire').addEventListener('click', function () { if (aim >= 0) shoot(aim); });
    $('pass').addEventListener('click', passNow);
    $('resign').addEventListener('click', onResign);
    $('new').addEventListener('click', onNew);
    renderBattle();
    var l = st.last;
    if (l && l.p === o) {
      msg(P(o) + ' fired at ' + nm(l.idx) + ': <b>' + (l.res === 'miss' ? 'Miss' : l.res === 'hit' ? 'Hit' : sunkLabel(l.ship)) + '</b>. Your turn.');
    } else msg('Pick a square on ' + P(o) + '\u2019s sea.');
  }
  function renderBattle(passing) {
    if (!targetSea) return;
    var p = viewer, o = 1 - p;
    var sunkO = named(SB.sunkShips(st, o)), sunkP = named(SB.sunkShips(st, p));
    // Target: only what p has learned. Sunk ships drawn with their outline; nothing else of o's fleet.
    paint(targetSea, { kind: 'target', ships: sunkO, sunk: sunkO, shots: st.shots[p], fleet: st.fleets[o],
      aim: aim, last: st.last && st.last.p === p ? st.last.idx : -1 });
    paint(ownSea, { kind: 'view', ships: named(st.fleets[p]), sunk: sunkP, shots: st.shots[o], fleet: st.fleets[p],
      last: st.last && st.last.p === o ? st.last.idx : -1 });
    var hitsOn = SB.hits(st, o);
    ownSea.querySelector('.grid').setAttribute('aria-label', 'Your fleet: ' + st.shots[o].length + ' shots taken, ' + hitsOn + ' hits' +
      (sunkP.length ? ', sunk: ' + sunkP.map(function (s) { return s.name; }).join(', ') : ''));
    var tr = $('tracker');
    tr.innerHTML = SB.shipsOf(st.cfg).map(function (d) {
      var down = sunkO.some(function (s) { return s.id === d.id; });
      return '<li class="' + (down ? 'down' : '') + '"><span class="tn">' + d.name + '</span><span class="blocks" aria-hidden="true">' +
        new Array(d.len + 1).join('<i></i>') + '</span><span class="sr-only">' + d.len + ' squares, ' + (down ? 'sunk' : 'afloat') + '</span></li>';
    }).join('');
    var a = SB.accuracy(st, p);
    $('tally').textContent = st.shots[p].length ? st.shots[p].length + ' shots · ' + SB.hits(st, p) + ' hits' : '';
    $('tally').title = a == null ? '' : a + '% on target';
    var fire = $('fire');
    fire.disabled = !!passing || aim < 0;
    fire.hidden = !!passing;
    $('pass').hidden = !passing;
    fire.querySelector('span').textContent = aim >= 0 ? 'Fire at ' + nm(aim) : 'Fire';
    $('resign').disabled = $('new').disabled = !!passing;
    stage.classList.toggle('passing', !!passing);
  }
  var passing = false;
  function tapTarget(i) {
    if (passing || Date.now() < guardUntil || st.phase !== 'battle' || st.turn !== viewer) return;
    if (st.shots[viewer].indexOf(i) >= 0) { msg('You already fired at ' + nm(i) + '.', 'bad'); return; }
    if (aim === i) { shoot(i); return; }
    aim = i;
    renderBattle();
    msg('Fire at <b>' + nm(i) + '</b>? Tap it again, or press Fire.');
  }
  function shoot(i) {
    var r = SB.fire(st, i);
    if (!r) return;
    aim = -1;
    save();
    var cell = targetSea.querySelector('.cell[data-i="' + i + '"]');
    if (r.win) {
      passing = true;
      renderBattle(true);
      $('pass').hidden = true;
      msg('<b>' + sunkLabel(r.ship.id) + '</b>. The whole fleet is down.', 'hit');
      effects(r, cell, true);
      finishSoon();
      return;
    }
    if (r.again) {
      renderBattle();
      msg('<b>' + (r.res === 'sunk' ? sunkLabel(r.ship.id) : 'Hit') + '</b>. Shoot again.', 'hit');
      effects(r, cell);
      return;
    }
    passing = true;
    renderBattle(true);
    var head = r.res === 'miss' ? 'Miss' : r.res === 'hit' ? 'Hit' : sunkLabel(r.ship.id);
    msg('<b>' + head + '</b> at ' + nm(i) + '.', r.res === 'miss' ? '' : 'hit');
    effects(r, cell);
    clearTimeout(passTimer);
    passTimer = setTimeout(passNow, r.res === 'sunk' ? SUNK_MS : PASS_MS);
  }
  function passNow() {
    clearTimeout(passTimer);
    if (!passing) return;
    passing = false;
    var l = st.last;
    showCover(st.turn, 'pass', P(l.p) + ' fired at ' + nm(l.idx) + '.');
  }
  // Effects only, after the shot is made, saved and drawn.
  function effects(r, cell, win) {
    var FX = window.FX;
    if (!FX || !cell) return;
    if (r.res === 'miss') { FX.pop(cell, 0.08); return; }
    FX.pop(cell, 0.14);
    FX.burst(cell, r.res === 'sunk' ? 14 : 9, 0.6);
    FX.vibrate(r.res === 'sunk' ? 25 : 12);
    if (r.res === 'sunk') {
      var els = SB.cells(r.ship, size()).map(function (i) { return targetSea.querySelector('.cell[data-i="' + i + '"]'); });
      FX.sweep(els, getComputedStyle(document.documentElement).getPropertyValue('--spot').trim());
      FX.badge(targetSea.querySelector('.grid'), win ? 'Fleet sunk' : 'Sunk: ' + shipName(r.ship.id), { place: 'over', ms: 1100 });
    }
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
      sinkWins: sank ? 1 : 0, winShots: sank ? st.shots[w].length : 0, resigns: sank ? 0 : 1 } };
    if (acc != null && sank) r.score = acc;
    if (window.Stats) Stats.record('seabattle', r);
    save();
  }

  // =================== over ===================
  function showOver(fresh) {
    screen = 'over'; targetSea = ownSea = null;
    var w = st.winner, l = 1 - w;
    setBand(w, 'Game over');
    var how = st.reason === 'sunk'
      ? 'Sank the whole fleet in ' + st.shots[w].length + ' shots, ' + SB.accuracy(st, w) + '% on target.'
      : P(l) + ' resigned.';
    stage.innerHTML = '<div class="win p' + w + '" id="win">' + mk(w, 'mk-big') + '<h2>' + P(w) + ' wins</h2><p>' + esc(how) + '</p></div>' +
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
      '<div><dt>Best accuracy</dt><dd>' + (best == null ? '–' : best + '%') + '</dd></div></dl>';
  }

  // =================== cover ===================
  // kind: 'pass' (hand the phone over) or 'pause'. The cover is for player p; revealing goes to their setup or turn.
  function showCover(p, kind, text) {
    clearTimeout(passTimer);
    if (passing) { passing = false; kind = 'pass'; text = P(st.last.p) + ' fired at ' + nm(st.last.idx) + '.'; }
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
