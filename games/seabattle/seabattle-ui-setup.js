// Sea Battle screens, part 2 of 5: New game (mode) and setup (placing a fleet).
(function () {
  'use strict';
  var priv = window.SeaBattleUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var sb = priv.st;
  var $ = priv.$, P = priv.P, SB = priv.SB, SK = priv.SK, arrows = priv.arrows, cellFromPoint = priv.cellFromPoint,
      defIcon = priv.defIcon, esc = priv.esc, msg = priv.msg, named = priv.named, newSeed = priv.newSeed,
      nm = priv.nm, paint = priv.paint, readRaw = priv.readRaw, save = priv.save, saveSet = priv.saveSet,
      sea = priv.sea, setBand = priv.setBand, setStyle = priv.setStyle, shipName = priv.shipName, size = priv.size,
      stage = priv.stage, stylePref = priv.stylePref, gameOpts = priv.gameOpts;
  function icon() { return priv.icon.apply(this, arguments); }   // in a later part
  function onNew() { return priv.onNew.apply(this, arguments); }   // in a later part
  function showCover() { return priv.showCover.apply(this, arguments); }   // in a later part
  function special() { return priv.special.apply(this, arguments); }   // in a later part
  function typeMarks() { return priv.typeMarks.apply(this, arguments); }   // in a later part
  priv.defName = defName; priv.defSlots = defSlots; priv.renderSetup = renderSetup; priv.rotate = rotate;
  priv.showChooser = showChooser; priv.showSetup = showSetup;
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
  // 5 x 5 Classic (v1.215.0): its own card; the fleet and turn rule are fixed, so those rows hide.
  var TINY_TEXT = '5 × 5 Classic. 3 ships: Cruiser 3, Submarine 2, Destroyer 2. Water all round each ship. One shot a turn.';
  var TINY_IC = '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M6.6 3v18M10.2 3v18M13.8 3v18M17.4 3v18M3 6.6h18M3 10.2h18M3 13.8h18M3 17.4h18"/></svg>';
  function radio(name, val, on, title, line) {
    return '<label class="opt"><input type="radio" name="' + name + '" value="' + val + '" id="' + name.charAt(0) + '-' + val + '"' +
      (on ? ' checked' : '') + '><span class="opt-t"><b>' + title + '</b><span>' + line + '</span></span></label>';
  }
  function mcIcon(w) {
    return '<svg class="mc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + sb.ICONS[w] + '</svg>';
  }
  function showChooser() {
    sb.screen = 'mode'; sb.viewer = 0; sb.targetSea = sb.ownSea = sb.setupSea = null;
    choice = readRaw();
    setBand(0, 'New game');
    var c = SB.config(choice), sp = c.mode === 'special', tiny = choice.mode === 'tiny', dc = defCounts(choice);
    stage.innerHTML = '<div class="chooser" id="chooser">' +
      '<fieldset class="modes"><legend class="sr-only">Mode</legend>' +
      '<label class="modecard"><input type="radio" name="mode" value="classic" id="m-classic"' + (sp || tiny ? '' : ' checked') + '>' + mcIcon('shot') +
        '<b>Classic</b><span>One square a shot. The game you know.</span></label>' +
      '<label class="modecard"><input type="radio" name="mode" value="special" id="m-special"' + (sp ? ' checked' : '') + '>' + mcIcon('cross') +
        '<b>Special weapons</b><span>Each ship carries a weapon, drawn at random.</span></label>' +
      '<label class="modecard mc-wide"><input type="radio" name="mode" value="tiny" id="m-tiny"' + (tiny ? ' checked' : '') + '>' + TINY_IC +
        '<b>5 × 5 Classic</b><span>A quick game: 3 ships, one shot a turn, no weapons.</span></label>' +
      '</fieldset>' +
      '<p class="tiny-line" id="tinyline"' + (tiny ? '' : ' hidden') + '>' + TINY_TEXT + '</p>' +
      '<fieldset class="opts" id="fleetset"' + (tiny ? ' hidden' : '') + '><legend>Fleet</legend>' +
        radio('fleet', 'classic', c.fleet === 'classic', '10 × 10', '5 ships: Carrier 5, Battleship 4, Cruiser 3, Submarine 3, Destroyer 2.') +
        radio('fleet', 'small', c.fleet === 'small', 'Small fleet, 8 × 8', '4 ships, no Carrier. A shorter game.') +
        '<label class="opt opt-check"><input type="checkbox" id="o-touch"' + (c.touch ? ' checked' : '') + '><span class="opt-t"><b>Ships may touch</b>' +
        '<span>Ships may lie side by side. Off: water all round each ship.</span></span></label>' +
      '</fieldset>' +
      '<fieldset class="opts" id="ruleset"' + (tiny ? ' hidden' : '') + '><legend>Turn rule</legend>' +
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
      $('fleetset').hidden = $('ruleset').hidden = o.mode === 'tiny';
      $('tinyline').hidden = o.mode !== 'tiny';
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
    var keep = sb.draft.slice(), old = sb.st.cfg;
    var dc = defCounts(choice);
    sb.st = SB.create(gameOpts({ fleet: choice.fleet, touch: choice.touch, mode: choice.mode, rule: choice.rule, draw: choice.draw, seed: newSeed(),
      defenses: choice.defenses, mines: dc.mines, aa: dc.aa }));
    sb.draft = old.fleet === sb.st.cfg.fleet && !keep.some(function (x) { return SB.check(keep, x, sb.st.cfg); }) ? keep : [];
    sb.ddraft = [];
    sb.sel = null; sb.rec = false;
    saveSet(choice); save();
    showSetup(0);
    window.scrollTo(0, 0);
  }
  function rulesText(c) {
    if (c.fleet === 'tiny') return TINY_TEXT;
    var t = (c.fleet === 'small' ? 'Small fleet, 8 × 8' : '10 × 10') + '. ' + (c.mode === 'special' ? 'Special weapons' : 'Classic');
    t += c.touch ? '. Ships may touch' : '';
    if (c.defenses) t += '. Defenses: ' + c.mines + (c.mines === 1 ? ' sea mine, ' : ' sea mines, ') + c.aa + (c.aa === 1 ? ' AA turret' : ' AA turrets');
    return t + '. ' + RULE_TEXT[c.rule][0] + ': ' + RULE_TEXT[c.rule][1].charAt(0).toLowerCase() + RULE_TEXT[c.rule][1].slice(1);
  }

  // =================== setup ===================
  sb.setupSea = null; sb.ghost = null; sb.drag = null; var eatClick = false;
  function showSetup(p) {
    sb.screen = 'setup'; sb.viewer = p; sb.aim = -1; sb.ghost = null; sb.drag = null;
    if (sb.sel && !SB.shipDef(sb.st.cfg, sb.sel)) sb.sel = null;
    if (!sb.sel) sb.sel = nextUnplaced();
    setBand(p, P(p) + ', place your ships');
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>';
    sb.setupSea = sea('own', P(p) + '\u2019s sea. Pick a ship, then tap where its front goes.');
    stage.appendChild(sb.setupSea);
    var tray = document.createElement('div');
    tray.className = 'fleet-tray'; tray.id = 'tray';
    tray.setAttribute('role', 'group'); tray.setAttribute('aria-label', 'Your ships');
    SB.shipsOf(sb.st.cfg).forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn shipbtn'; b.dataset.id = d.id;
      b.innerHTML = '<span class="sn">' + d.name + '</span><span class="blocks" aria-hidden="true">' + new Array(d.len + 1).join('<i></i>') + '</span>' +
        (SK ? '<span class="sk-mini" style="--len:' + d.len + '">' + SK.svg(d.id, d.len, false) + '</span>' : '');
      tray.appendChild(b);
    });
    stage.appendChild(tray);
    if (sb.st.cfg.defenses && defSlots().length) {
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
        sb.sel = sb.sel === b.dataset.k ? null : b.dataset.k;
        sb.ghost = null;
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
    rl.innerHTML = '<span>Rules: ' + esc(rulesText(sb.st.cfg)) + '</span>' +
      (p === 0 && sb.st.turn === 0 ? ' <button type="button" class="linkbtn" id="change">Change rules</button>' : '');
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
    var g = sb.setupSea.querySelector('.grid');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.cell');
      if (!b || eatClick) { eatClick = false; return; }
      sb.focusIdx = +b.dataset.i;
      tapSetup(+b.dataset.i);
    });
    arrows(g, function () { if (sb.sel) preview(sb.focusIdx, 0); });
    g.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.cell');
      if (!b) return;
      var i = +b.dataset.i, s = shipOn(i);
      if (!s) return;
      sb.drag = { id: s.id, off: SB.cells(s, size()).indexOf(i), v: s.v, x: e.clientX, y: e.clientY, moved: false };
    });
    g.addEventListener('pointermove', function (e) {
      if (sb.drag) return;
      if (e.pointerType === 'mouse' && sb.sel) preview(cellFromPoint(g, e.clientX, e.clientY), 0);
    });
    g.addEventListener('pointerleave', function () { if (!sb.drag && sb.ghost) { sb.ghost = null; renderSetup(); } });
    tray.addEventListener('click', function (e) {
      var b = e.target.closest('.shipbtn');
      if (!b || eatClick) { eatClick = false; return; }
      sb.sel = sb.sel === b.dataset.id ? null : b.dataset.id;
      renderSetup();
      say();
    });
    tray.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.shipbtn');
      if (!b) return;
      var s = placed(b.dataset.id);
      sb.drag = { id: b.dataset.id, off: 0, v: s ? s.v : sb.vert, x: e.clientX, y: e.clientY, moved: false };
    });
    $('rotate').addEventListener('click', rotate);
    $('random').addEventListener('click', function () {
      sb.draft = SB.random(sb.st.cfg); sb.sel = null; sb.ghost = null;
      var slots = defSlots();
      sb.ddraft = SB.randomDefs(sb.st.cfg, sb.draft).map(function (d, k) { return { k: slots[k].k, t: d.t, at: d.at }; });
      save(); renderSetup();
      msg((sb.st.cfg.defenses ? 'Ships and defenses' : 'Ships') + ' placed at random. Press Ready, or move them.');
    });
    $('clear').addEventListener('click', function () {
      sb.draft = []; sb.ddraft = []; sb.sel = nextUnplaced(); sb.ghost = null;
      save(); renderSetup(); say();
    });
    ready.addEventListener('click', onReady);
    $('new').addEventListener('click', onNew);
    renderSetup();
    say();
  }
  // Dragging works from the tray and from a placed ship, anywhere on the page.
  document.addEventListener('pointermove', function (e) {
    if (!sb.drag || sb.screen !== 'setup') return;
    if (!sb.drag.moved && Math.abs(e.clientX - sb.drag.x) + Math.abs(e.clientY - sb.drag.y) < 8) return;
    sb.drag.moved = true;
    sb.sel = sb.drag.id;
    preview(cellFromPoint(sb.setupSea.querySelector('.grid'), e.clientX, e.clientY), sb.drag.off, sb.drag.v);
  });
  document.addEventListener('pointerup', function (e) {
    if (!sb.drag || sb.screen !== 'setup') { sb.drag = null; return; }
    var d = sb.drag;
    sb.drag = null;
    if (!d.moved) return;   // a plain tap: the click handler does it
    eatClick = true;
    setTimeout(function () { eatClick = false; }, 0);
    var i = cellFromPoint(sb.setupSea.querySelector('.grid'), e.clientX, e.clientY);
    sb.ghost = null;
    if (i < 0) { renderSetup(); say(); return; }
    put(d.id, bow(i, d.off, d.v), d.v);
  });
  document.addEventListener('pointercancel', function () { if (sb.drag) { sb.drag = null; sb.ghost = null; if (sb.screen === 'setup') renderSetup(); } });

  function placed(id) { return sb.draft.filter(function (s) { return s.id === id; })[0] || null; }
  function shipOn(i) { return SB.shipAt(sb.draft, i, size()); }
  // Defenses to place this game, in order: the sea mines, then the AA turrets.
  function defSlots() {
    var out = [], k;
    for (k = 0; k < sb.st.cfg.mines; k++) out.push({ k: 'mine' + k, t: 'mine' });
    for (k = 0; k < sb.st.cfg.aa; k++) out.push({ k: 'aa' + k, t: 'aa' });
    return out;
  }
  function isDef(k) { return /^(mine|aa)\d$/.test(k || ''); }
  function dPlaced(k) { return sb.ddraft.filter(function (d) { return d.k === k; })[0] || null; }
  function defOn(i) { return sb.ddraft.filter(function (d) { return d.at === i; })[0] || null; }
  function defName(t) { return t === 'mine' ? 'Sea mine' : 'AA turret'; }
  function nextUnplaced() {
    var d = SB.shipsOf(sb.st.cfg).filter(function (x) { return !placed(x.id); })[0];
    if (d) return d.id;
    var k = defSlots().filter(function (x) { return !dPlaced(x.k); })[0];
    return k ? k.k : null;
  }
  // A ship on a square that holds a defense is refused.
  function onDef(s) { return (SB.cells(s, size()) || []).some(function (i) { return !!defOn(i); }); }
  function bow(i, off, v) { var n = size(); return v ? i - off * n : i - off; }
  function cand(id, at, v) {
    var d = SB.shipDef(sb.st.cfg, id), n = size();
    return { id: id, len: d.len, r: Math.floor(at / n), c: at % n, v: !!v };
  }
  // A cell index for the bow can wrap a row when dragging across; refuse that as off the sea.
  function fits(s, at) { var n = size(); return at >= 0 && at < n * n && SB.cells(s, n) !== null; }
  var WHY = { bounds: 'Off the sea. Try another square.', overlap: 'Another ship is there.', touch: 'Ships may not touch, not even at a corner.',
    def: 'A defense is there. Tap it to pick it up first.', ship: 'Defenses go on empty water, not on a ship.', taken: 'Another defense is there.' };
  // Put defense slot k on square i (or move it there).
  function putDef(k, i) {
    var slot = defSlots().filter(function (x) { return x.k === k; })[0], others = sb.ddraft.filter(function (d) { return d.k !== k; });
    var d = { k: k, t: slot.t, at: i }, err = SB.checkDef(sb.st.cfg, sb.draft, others, d);
    if (err) { msg(WHY[err], 'bad'); renderSetup(); return; }
    var was = dPlaced(k);
    sb.ddraft = others.concat([d]);
    sb.sel = was ? null : nextUnplaced();
    save(); renderSetup();
    var cell = sb.setupSea.querySelector('.cell[data-i="' + i + '"]');
    if (window.FX && cell) FX.pop(cell, 0.06);
    say(defName(d.t) + ' hidden at ' + nm(i) + (d.t === 'aa' ? ', guarding rows ' + SB.guards(sb.st.cfg, i).map(function (r) { return r + 1; }).join(' and ') + '.' : '.'));
  }
  function preview(i, off, v) {
    if (!sb.sel || i < 0 || isDef(sb.sel)) { sb.ghost = null; renderSetup(); return; }
    var s = placed(sb.sel), vv = v != null ? v : (s ? s.v : sb.vert), at = bow(i, off, vv);
    var c = cand(sb.sel, at, vv), n = size();
    // Keep the ghost in the row/column the pointer is in.
    if (!vv && Math.floor(at / n) !== Math.floor(i / n)) c = cand(sb.sel, Math.floor(i / n) * n, vv);
    if (vv && at < 0) c = cand(sb.sel, i % n, vv);
    var cs = [];
    for (var k = 0; k < c.len; k++) {
      var r = c.r + (c.v ? k : 0), cc = c.c + (c.v ? 0 : k);
      if (r < n && cc < n) cs.push(r * n + cc);
    }
    sb.ghost = { cells: cs, bad: !!SB.check(sb.draft, c, sb.st.cfg) || onDef(c), ship: c };
    renderSetup();
  }
  function put(id, at, v) {
    var s = cand(id, at, v), err = fits(s, at) ? SB.check(sb.draft, s, sb.st.cfg) || (onDef(s) ? 'def' : null) : 'bounds';
    if (err) { msg(WHY[err], 'bad'); renderSetup(); return false; }
    var was = placed(id);
    sb.draft = sb.draft.filter(function (x) { return x.id !== id; }).concat([s]);
    sb.draft = SB.order(sb.draft, sb.st.cfg);
    sb.sel = was ? null : nextUnplaced();
    save();
    renderSetup();
    var cell = sb.setupSea.querySelector('.cell[data-i="' + at + '"]');
    if (window.FX && cell) FX.pop(cell, 0.06);
    say(shipName(id) + ' placed at ' + nm(at) + (s.v ? ', down.' : ', across.'));
    return true;
  }
  function tapSetup(i) {
    var on = shipOn(i), dd = defOn(i);
    sb.ghost = null;
    if (dd) {
      // Tap a placed defense: pick it up; tap again to leave it.
      sb.sel = sb.sel === dd.k ? null : dd.k;
      renderSetup();
      say(sb.sel ? defName(dd.t) + ' picked up. Tap empty water to move it.' : null);
      return;
    }
    if (isDef(sb.sel) && !on) { putDef(sb.sel, i); return; }
    if (on) {
      // Tap a placed ship: pick it up (it stays put until you tap where it goes); tap again to put it down.
      sb.sel = sb.sel === on.id ? null : on.id;
      renderSetup();
      say(sb.sel ? shipName(on.id) + ' picked up. Tap where its front goes, or Rotate.' : null);
      return;
    }
    if (!sb.sel) sb.sel = nextUnplaced();
    if (!sb.sel) { say(); return; }
    var s = placed(sb.sel);
    put(sb.sel, i, s ? s.v : sb.vert);
  }
  function rotate() {
    if (isDef(sb.sel)) { msg('Defenses take one square; there is nothing to turn.'); return; }
    var s = sb.sel && placed(sb.sel), n = size();
    if (!s) {
      sb.vert = !sb.vert;
      say('Ships go ' + (sb.vert ? 'down' : 'across') + ' now.');
      if (sb.ghost && sb.focusIdx >= 0) preview(sb.focusIdx, 0); else renderSetup();
      return;
    }
    // Turn about the bow; if it does not fit, slide it back along the new line.
    for (var k = 0; k < s.len; k++) {
      var r = s.r - (s.v ? 0 : k), c = s.c - (s.v ? k : 0);
      if (r < 0 || c < 0) break;
      var t = { id: s.id, len: s.len, r: r, c: c, v: !s.v };
      if (!SB.check(sb.draft, t, sb.st.cfg)) {
        sb.draft = SB.order(sb.draft.filter(function (x) { return x.id !== s.id; }).concat([t]), sb.st.cfg);
        save(); renderSetup();
        say(shipName(s.id) + ' turned ' + (t.v ? 'down.' : 'across.'));
        return;
      }
    }
    msg('No room to turn the ' + shipName(s.id) + ' here.', 'bad');
  }
  function say(t) {
    var left = SB.shipsOf(sb.st.cfg).filter(function (d) { return !placed(d.id); });
    if (t) { msg(esc(t)); return; }
    var dl = defSlots().filter(function (x) { return !dPlaced(x.k); });
    if (isDef(sb.sel)) {
      var dt = defSlots().filter(function (x) { return x.k === sb.sel; })[0].t;
      msg(dt === 'mine' ? 'Hide a <b>Sea mine</b>: tap empty water. An Underwater attack that reaches it is stopped.'
        : 'Place an <b>AA turret</b>: tap empty water. It guards its row and the row below from the first Air attack.');
      return;
    }
    if (!left.length && dl.length) msg('All ships placed. Now hide your defenses: pick one below, then tap empty water.');
    else if (!left.length) msg('All ' + (sb.st.cfg.defenses ? 'ships and defenses' : 'ships') + ' placed. Press Ready, or tap one to move it.');
    else if (sb.sel && !placed(sb.sel)) {
      var d = SB.shipDef(sb.st.cfg, sb.sel);
      msg('Place the <b>' + d.name + '</b> (' + d.len + '): tap where its front goes. ' + (sb.vert ? 'Down.' : 'Across.'));
    } else msg('Pick a ship, then tap the sea.');
  }
  function renderSetup() {
    if (sb.screen !== 'setup' || !sb.setupSea) return;
    paint(sb.setupSea, { kind: 'own', ships: named(sb.draft), shots: [], fleet: [], ghost: sb.ghost, sel: sb.sel, defs: sb.ddraft, guard: true });
    Array.prototype.forEach.call(stage.querySelectorAll('.defbtn'), function (b) {
      var on = dPlaced(b.dataset.k);
      b.classList.toggle('placed', !!on);
      b.setAttribute('aria-pressed', sb.sel === b.dataset.k ? 'true' : 'false');
      b.setAttribute('aria-label', defName(b.dataset.t) + ', ' + (on ? 'hidden at ' + nm(on.at) : 'not placed'));
    });
    Array.prototype.forEach.call(stage.querySelectorAll('.shipbtn'), function (b) {
      var d = SB.shipDef(sb.st.cfg, b.dataset.id), on = placed(b.dataset.id);
      b.classList.toggle('placed', !!on);
      b.setAttribute('aria-pressed', sb.sel === b.dataset.id ? 'true' : 'false');
      b.setAttribute('aria-label', d.name + ', ' + d.len + ' squares, ' + (on ? 'placed at ' + nm(on.r * size() + on.c) : 'not placed'));
    });
    Array.prototype.forEach.call(stage.querySelectorAll('[data-style]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.style === stylePref()));
    });
    var all = SB.validFleet(sb.draft, sb.st.cfg) && (!sb.st.cfg.defenses || SB.validDefs(sb.ddraft, sb.draft, sb.st.cfg)), rd = $('ready');
    rd.disabled = !all;
    var rot = $('rotate');
    rot.setAttribute('aria-label', 'Rotate' + (sb.sel && placed(sb.sel) ? ' the ' + shipName(sb.sel) : ', ships go ' + (sb.vert ? 'down' : 'across')));
  }
  // The weapons this player's ships carry this game: ship, weapon icon, name and uses.
  function loadoutEl(p) {
    var box = document.createElement('div');
    box.className = 'loadout'; box.id = 'loadout';
    box.innerHTML = '<p class="lo-h">Your weapons <span class="muted">' + (sb.st.cfg.draw === 'own' ? 'drawn for you alone' : 'the same for both players') + '</span></p><ul>' +
      SB.shipsOf(sb.st.cfg).map(function (d) {
        var w = SB.weapon(sb.st.load[p][d.id]);
        return '<li data-ship="' + d.id + '" data-w="' + w.id + '"><span class="lo-s">' + d.name + ' <span class="blocks" aria-hidden="true">' + new Array(d.len + 1).join('<i></i>') + '</span></span>' +
          '<span class="lo-w">' + icon(w.id) + '<b>' + w.name + '</b>' + typeMarks(w.id) + '<span class="lo-u">×' + w.uses + '</span></span>' +
          '<span class="sr-only">, ' + w.uses + (w.uses === 1 ? ' use' : ' uses') + '</span></li>';
      }).join('') + '</ul><p class="lo-note">A weapon is lost when its ship sinks. How to play shows each one' +
      (sb.st.cfg.defenses ? ', and what stops it.' : '.') + '</p>';
    return box;
  }
  function onReady() {
    var p = sb.viewer;
    var defs = sb.st.cfg.defenses ? sb.ddraft.map(function (d) { return { t: d.t, at: d.at }; }) : undefined;
    if (!SB.setFleet(sb.st, p, sb.draft, defs)) { msg(sb.st.cfg.defenses ? 'Place every ship and defense first.' : 'Place every ship first.', 'bad'); return; }
    sb.draft = []; sb.ddraft = []; sb.sel = null; sb.vert = false;
    save();
    if (p === 0) showCover(1, 'pass', 'Player 1\u2019s ships are hidden. Player 2 places ships next.');
    else showCover(0, 'pass', 'Both fleets are hidden. Player 1 fires first.');
  }

})();
