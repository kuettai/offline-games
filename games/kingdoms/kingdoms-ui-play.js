// Kingdoms screens, part 2 of 3: input on the map, selection and taps, actions, the panel, the tech panel, the screens.
(function () {
  'use strict';
  var priv = window.KingdomsUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var kg = priv.st;
  var $ = priv.$, K = priv.K, KEY = priv.KEY, P = priv.P, STAR = priv.STAR, T = priv.T, anchorAt = priv.anchorAt,
      band = priv.band, bandText = priv.bandText, cellAt = priv.cellAt, centerOn = priv.centerOn,
      clampView = priv.clampView, colors = priv.colors, drawMini = priv.drawMini, esc = priv.esc, fxOn = priv.fxOn,
      ic = priv.ic, know = priv.know, mk = priv.mk, moving = priv.moving, nm = priv.nm, pauseBtn = priv.pauseBtn,
      point = priv.point, readSet = priv.readSet, redraw = priv.redraw, save = priv.save, saveSet = priv.saveSet,
      size = priv.size, stage = priv.stage, stars = priv.stars, view = priv.view, zoomButtons = priv.zoomButtons,
      zoomBy = priv.zoomBy;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  function record() { return priv.record.apply(this, arguments); }   // in a later part
  function showCover() { return priv.showCover.apply(this, arguments); }   // in a later part
  function showOver() { return priv.showOver.apply(this, arguments); }   // in a later part
  priv.after = after; priv.closeTechs = closeTechs; priv.keepInView = keepInView; priv.selUnit = selUnit;
  priv.showNew = showNew; priv.startTurn = startTurn;
  // ---------- input on the map: tap, drag to pan, pinch / wheel to zoom, double tap to centre ----------
  var ptrs = {}, drag = null, pinch = null, lastTap = { t: 0, i: -1 };
  function bindMap() {
    kg.canvas.addEventListener('pointerdown', function (e) {
      kg.canvas.setPointerCapture && kg.canvas.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.z, moved: true };
        kg.frozenPx = Math.max(8, Math.round(T() * kg.dpr / 2) * 2);
        drag = null;
      } else if (ids.length === 1) drag = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy, moved: false };
    });
    kg.canvas.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (pinch && ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], r = kg.box.getBoundingClientRect();
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        zoomBy((pinch.z * d / pinch.d) / view.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        return;
      }
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) { view.ox = drag.ox - dx; view.oy = drag.oy - dy; clampView(); redraw(); drawMini(); }
    });
    var up = function (e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId];
      if (pinch) { if (!Object.keys(ptrs).length) { pinch = null; kg.frozenPx = 0; redraw(); } drag = null; return; }
      if (drag && !drag.moved && e.type === 'pointerup') {
        var r = kg.box.getBoundingClientRect(), i = cellAt(e.clientX - r.left, e.clientY - r.top);
        if (i >= 0) {
          var now = Date.now();
          if (now - lastTap.t < 320 && lastTap.i === i) { lastTap.t = 0; centerOn(i, true); }
          else { lastTap = { t: now, i: i }; kg.cur = -1; tap(i); }
        }
      }
      drag = null;
    };
    kg.canvas.addEventListener('pointerup', up);
    kg.canvas.addEventListener('pointercancel', up);
    kg.canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = kg.box.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    kg.canvas.addEventListener('keydown', function (e) {
      var n = kg.st.n, map = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 };
      if (map[e.key] != null) {
        e.preventDefault();
        if (kg.cur < 0) kg.cur = kg.sel ? (selUnit() ? selUnit().at : kg.sel.at) : K.citiesOf(kg.st, kg.viewer).length ? K.citiesOf(kg.st, kg.viewer)[0].at : 0;
        else {
          var q = K.rc(kg.cur, n), d = map[e.key];
          if ((d === -1 && q[1] === 0) || (d === 1 && q[1] === n - 1) || kg.cur + d < 0 || kg.cur + d >= n * n) return;
          kg.cur += d;
        }
        keepInView(kg.cur); redraw(); say(describe(kg.cur));
      } else if ((e.key === 'Enter' || e.key === ' ') && kg.cur >= 0) { e.preventDefault(); tap(kg.cur); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.25); }
      else if (e.key === '-') { e.preventDefault(); zoomBy(0.8); }
    });
    kg.mini.addEventListener('click', function (e) {
      var r = kg.mini.getBoundingClientRect(), s = r.width / kg.st.n;
      var c = Math.floor((e.clientX - r.left) / s), rr = Math.floor((e.clientY - r.top) / s);
      if (c >= 0 && rr >= 0 && c < kg.st.n && rr < kg.st.n) centerOn(rr * kg.st.n + c, true);
    });
    $('zin').addEventListener('click', function () { zoomBy(1.25); });
    $('zout').addEventListener('click', function () { zoomBy(0.8); });
  }
  function keepInView(i) {
    var t = T(), q = K.rc(i, kg.st.n), x = q[1] * t - view.ox, y = q[0] * t - view.oy;
    if (x < 0 || y < 0 || x + t > kg.W || y + t > kg.H) centerOn(i, false);
  }

  // ---------- selection and taps ----------
  function selUnit() { return kg.sel && kg.sel.kind === 'unit' ? K.unitById(kg.st, kg.sel.id) : null; }
  function mine() { return kg.screen === 'play' && kg.st.turn === kg.viewer && kg.st.phase === 'play'; }
  function tap(i) {
    if (kg.screen !== 'play') return;
    kg.note = '';
    var kn = know(i);
    if (!kn) { kg.sel = { kind: 'tile', at: i }; kg.aim = -1; after(); return; }
    var u = selUnit();
    if (mine() && !kg.st.pending.length && u && u.p === kg.viewer) {
      if (K.reach(kg.st, u)[i]) { doMove(u, i); return; }
      if (K.targets(kg.st, u).indexOf(i) >= 0) {
        if (kg.aim === i) { doAttack(u, i); return; }
        kg.aim = i; after(); return;
      }
    }
    kg.aim = -1;
    var here = kg.vis[i] ? K.unitAt(kg.st, i) : null;
    if (here && !(u && u.id === here.id)) kg.sel = { kind: 'unit', id: here.id };
    else if (here && u && u.id === here.id && (kn.c || kn.r)) kg.sel = { kind: 'tile', at: i };     // a second tap shows the city or resource under it
    else if (kg.sel && kg.sel.kind === 'tile' && kg.sel.at === i && !kn.c && !kn.r) kg.sel = null;
    else kg.sel = { kind: 'tile', at: i };
    after();
  }
  function after() { kg.ver++; redraw(); renderPanel(); renderHud(); drawMini(); }

  // ---------- actions ----------
  function doMove(u, to) {
    var snap = JSON.stringify(kg.st), from = u.at;
    var r = K.move(kg.st, u.id, to);
    if (!r.ok) return;
    kg.undoSnap = r.revealed ? null : { s: snap, id: u.id };
    if (moving()) kg.anim = { id: u.id, from: from, to: to, t0: performance.now(), dur: 180 };
    refreshVis();
    kg.aim = -1;
    if (!K.targets(kg.st, u).length && !K.canCapture(kg.st, u)) kg.note = '';
    save(); after();
  }
  function doAttack(u, at) {
    var d = K.unitAt(kg.st, at), name = d ? K.stats(kg.st, d).name : '', r = K.attack(kg.st, u.id, at);
    if (!r.ok) return;
    kg.undoSnap = null; kg.aim = -1;
    kg.note = r.killed ? 'Defeated ' + P(1 - kg.viewer) + '\u2019s ' + name + ' at ' + nm(at) + '.'
      : 'Hit ' + name + ' at ' + nm(at) + ': \u2212' + r.hit + (r.back ? '. It struck back: \u2212' + r.back : '') + '.' + (r.died ? ' Your unit was lost.' : '');
    kg.noteCls = 'hit';
    if (r.died) kg.sel = null;
    refreshVis(); save(); after();
    if (fxOn()) {
      var pt = point(at);
      FX.burst(pt, r.killed ? 16 : 10, r.killed ? 1 : 0.7);
      FX.badge(anchorAt(at), '\u2212' + r.hit, { place: 'over', ms: 900 });
      FX.vibrate(r.killed ? 25 : 12);
    }
  }
  function doCapture() {
    var u = selUnit(); if (!u) return;
    var at = u.at, r = K.capture(kg.st, u.id);
    if (!r.ok) return;
    kg.undoSnap = null;
    kg.note = r.village ? r.city.name + ' is your city now.' : 'You took ' + r.city.name + (r.city.cap ? ', ' + P(r.from) + '\u2019s capital!' : '.');
    kg.noteCls = 'good';
    kg.sel = { kind: 'tile', at: at };
    refreshVis(); save();
    if (kg.st.phase === 'over') { finish(); showOver(true); return; }
    after();
    if (fxOn()) { FX.burst(point(at), 18, 1); FX.badge(anchorAt(at), r.village ? 'New city' : 'Captured', { place: 'over', ms: 1100 }); FX.vibrate(20); }
  }
  function doHarvest(i) {
    var name = K.RES[kg.st.res[i]].name, r = K.harvest(kg.st, i);
    if (!r.ok) return;
    kg.undoSnap = null;
    kg.note = name + ' gathered: ' + r.city.name + ' grows.'; kg.noteCls = 'good';
    refreshVis(); save(); after();
    if (fxOn()) {
      FX.burst(point(i), 8, 0.5);
      if (r.levelUp) { FX.badge(anchorAt(r.city.at), 'Level ' + r.city.level, { place: 'over', ms: 1200 }); FX.vibrate(15); }
    }
    if (r.levelUp && fxOn()) FX.pop($('panel'), 0.03);
  }
  function doReward(id) {
    var r = K.reward(kg.st, id);
    if (!r.ok) return;
    kg.note = r.city.name + ': ' + (id === 'stars' ? '+1 coin a turn.' : id === 'wall' ? 'a city wall.' : 'a free Spear.'); kg.noteCls = 'good';
    refreshVis(); save(); after();
  }
  function doTrain(type) {
    var at = kg.sel && kg.sel.kind === 'tile' ? kg.sel.at : -1, r = K.train(kg.st, at, type);
    if (!r.ok) return;
    kg.undoSnap = null;
    kg.note = K.UNITS[type].name + ' trained in ' + K.cityAt(kg.st, at).name + '. It can move next turn.'; kg.noteCls = 'good';
    refreshVis(); save(); after();
    if (fxOn()) FX.burst(point(at), 8, 0.5);
  }
  function doResearch(id) {
    var r = K.research(kg.st, id);
    if (!r.ok) return;
    kg.undoSnap = null;
    save(); renderTechs(); renderHud();
    var card = stage.querySelector('[data-tech="' + id + '"]');
    if (card && fxOn()) { FX.pop(card, 0.06); FX.glow(card); FX.badge(card, 'Learned', { place: 'over', ms: 900 }); }
    say(K.tech(id).name + ' learned.');
  }
  function doUndo() {
    if (!kg.undoSnap) return;
    var g = K.restore(JSON.parse(kg.undoSnap.s));
    if (!g) return;
    kg.st = g; kg.sel = { kind: 'unit', id: kg.undoSnap.id }; kg.undoSnap = null; kg.aim = -1; kg.anim = null;
    kg.note = 'Move taken back.'; kg.noteCls = '';
    refreshVis(); save(); after();
  }
  function nextUnit() {
    var list = K.unitsOf(kg.st, kg.viewer).filter(function (v) { return !v.moved && !v.acted; });
    if (!list.length) { kg.note = 'Every unit has moved.'; kg.noteCls = ''; renderPanel(); return; }
    var u = selUnit(), k = u ? list.map(function (v) { return v.id; }).indexOf(u.id) : -1, nx = list[(k + 1) % list.length];
    kg.sel = { kind: 'unit', id: nx.id }; kg.aim = -1;
    keepInView(nx.at); after();
  }
  function endTurn() {
    if (kg.st.pending.length) { kg.note = 'Pick a reward for ' + K.cityAt(kg.st, kg.st.pending[0]).name + ' first.'; kg.noteCls = 'bad'; renderPanel(); return; }
    var p = kg.viewer, round = kg.st.round, r = K.endTurn(kg.st);
    if (!r.ok) return;
    kg.undoSnap = null; kg.sel = null; kg.aim = -1; kg.cur = -1;
    if (r.over) { finish(); save(); showOver(true); return; }
    save();
    showCover(kg.st.turn, 'pass', P(p) + ' ended turn ' + round + '.');
  }
  function refreshVis() { kg.ver++; kg.vis = kg.viewer >= 0 ? K.visible(kg.st, kg.viewer) : null; }

  // ---------- the panel under the map ----------
  function say(t) { var l = $('live'); if (l) l.textContent = t; }
  function describe(i) {
    var kn = know(i), t = nm(i) + ': ';
    if (!kn) return t + 'not explored.';
    t += K.TERRAIN[kg.st.t[i]];
    if (kn.c) t += ', ' + (kn.c.o < 0 ? 'a village' : P(kn.c.o) + '\u2019s city, level ' + kn.c.l);
    if (kn.r) t += ', ' + K.RES[kn.r].name.toLowerCase();
    var u = kg.vis && kg.vis[i] ? K.unitAt(kg.st, i) : kg.viewer < 0 ? K.unitAt(kg.st, i) : null;
    if (u) t += ', ' + P(u.p) + '\u2019s ' + K.stats(kg.st, u).name + ' (' + u.hp + ' health)';
    return t + (kn.live ? '.' : ' (last seen).');
  }
  function btn(act, label, opts) {
    opts = opts || {};
    return '<button class="btn' + (opts.primary ? ' primary' : '') + (opts.cls ? ' ' + opts.cls : '') + '" type="button" data-act="' + act + '"' +
      (opts.v != null ? ' data-v="' + opts.v + '"' : '') + (opts.off ? ' disabled' : '') + (opts.title ? ' title="' + esc(opts.title) + '"' : '') + '>' + label + '</button>';
  }
  function statLine(s) { return 'Attack ' + s.atk + ' \u00b7 Defence ' + s.def + ' \u00b7 Move ' + s.move + ' \u00b7 Range ' + s.range; }
  function renderPanel() {
    var el = $('panel'); if (!el) return;
    var h = '', i, u = selUnit(), my = mine();
    if (my && kg.st.pending.length) {
      var c = K.cityAt(kg.st, kg.st.pending[0]), rw = K.rewards(kg.st);
      var lab = { stars: ['+1 coin a turn', 'Income ' + (c.level + 1 + c.bonus + (c.cap ? 1 : 0)) + ' \u2192 ' + (c.level + 2 + c.bonus + (c.cap ? 1 : 0))],
        unit: ['Free Spear', 'It does not count against the city\u2019s units.'], wall: ['City wall', 'Defence \u00d72.5 here instead of \u00d71.5.'] };
      h = '<div class="pn-head">' + mk(kg.viewer) + '<b>' + esc(c.name) + ' is level ' + c.level + '</b></div><p class="pn-sub">Pick a reward.</p><div class="rewards">' +
        rw.map(function (r) { return '<button class="btn reward" type="button" data-act="reward" data-v="' + r.id + '"' + (r.ok ? '' : ' disabled') + '><b>' + lab[r.id][0] + '</b><span>' + (r.ok ? lab[r.id][1] : r.id === 'wall' ? 'Already built.' : 'No free square.') + '</span></button>'; }).join('') + '</div>';
    } else if (u) {
      var s = K.stats(kg.st, u), own = u.p === kg.viewer, f = kg.aim >= 0 ? K.unitAt(kg.st, kg.aim) : null;
      h = '<div class="pn-head">' + mk(u.p) + '<b>' + (own ? 'Your ' : P(u.p) + '\u2019s ') + s.name + (s.boat ? ' (' + K.UNITS[u.type].name + ')' : '') + '</b>' +
        '<span class="hp">' + u.hp + ' / ' + s.hp + ' health</span></div><p class="pn-sub">' + statLine(s) + '</p>';
      if (own && my) {
        if (f) {
          var fc = K.forecast(kg.st, u, f), fs = K.stats(kg.st, f);
          h += '<p class="pn-fight">Attack ' + P(f.p) + '\u2019s ' + fs.name + ' at ' + nm(kg.aim) + ': it takes <b>\u2212' + fc.hit + '</b> (' + (fc.kills ? 'defeated' : (f.hp - fc.hit) + ' left') + ')' +
            (fc.kills ? '.' : fc.back ? ', yours takes <b>\u2212' + fc.back + '</b> back (' + (fc.dies ? 'lost' : (u.hp - fc.back) + ' left') + ').' : ', no strike back.') + '</p>' +
            '<div class="pn-acts">' + btn('attack', 'Attack', { primary: true }) + btn('cancel', 'Cancel') + '</div>';
        } else {
          var rn = Object.keys(K.reach(kg.st, u)).length, tn = K.targets(kg.st, u).length, capOk = K.canCapture(kg.st, u);
          var state = u.moved && u.acted ? 'Done this turn.' : u.moved ? 'Moved. ' + (tn ? 'It can still attack: tap a ring.' : 'Nothing in reach to attack.') :
            (rn ? 'Tap a dot to move.' : 'No square to move to.') + (tn ? ' Tap a ring to attack.' : '');
          h += '<p class="pn-note">' + state + '</p>';
          var acts = '';
          if (capOk) acts += btn('capture', K.cityAt(kg.st, u.at).owner < 0 ? 'Capture village' : 'Capture city', { primary: true });
          else if (K.cityAt(kg.st, u.at) && K.cityAt(kg.st, u.at).owner !== kg.viewer && !K.isWater(kg.st.t[u.at])) h += '<p class="pn-note">Capture here on your next turn, if this unit stays.</p>';
          if (acts) h += '<div class="pn-acts">' + acts + '</div>';
        }
      }
    } else if (kg.sel && kg.sel.kind === 'tile') {
      i = kg.sel.at;
      var kn = know(i);
      if (!kn) h = '<p class="pn-note">Not explored yet. Send a unit to see it.</p>';
      else {
        h = '<div class="pn-head"><b>' + esc(placeTitle(i, kn)) + '</b><span class="hp">' + nm(i) + (kn.live ? '' : ', last seen') + '</span></div>';
        var city = kn.c && kn.live ? K.cityAt(kg.st, i) : null;
        if (city && city.owner === kg.viewer) h += cityPanel(city, my);
        else if (kn.c && kn.c.o >= 0) h += '<p class="pn-sub">Level ' + kn.c.l + (kn.c.w ? ', walled' : '') + '. Move a unit onto it when it is empty, then Capture next turn.</p>';
        else if (kn.c) h += '<p class="pn-sub">A village. Move a unit onto it, then Capture next turn to make it your city.</p>';
        if (kn.r) h += resPanel(i, kn, my);
        else if (!kn.c) h += '<p class="pn-sub">' + terrainLine(kg.st.t[i]) + '</p>';
      }
    } else {
      var ready = K.unitsOf(kg.st, kg.viewer).filter(function (v) { return !v.moved && !v.acted; }).length;
      h = '<p class="pn-note">' + (my ? 'Tap a unit, a city or a resource. ' + (ready ? ready + (ready === 1 ? ' unit is' : ' units are') + ' ready.' : 'All units have moved.') : '') + '</p>';
    }
    if (kg.note) h = '<p class="msg ' + kg.noteCls + '">' + esc(kg.note) + '</p>' + h;
    el.innerHTML = h;
    var ub = $('undo'); if (ub) ub.disabled = !kg.undoSnap || !my;
    var eb = $('end'); if (eb) eb.disabled = !my;
    var nb = $('next'); if (nb) nb.disabled = !my;
    var tb = $('techs-btn'); if (tb) tb.disabled = !my;
  }
  function placeTitle(i, kn) {
    if (kn.c) {
      var c = K.cityAt(kg.st, i);
      if (kn.c.o < 0) return 'Village' + (c ? ' of ' + c.name : '');
      return (c ? c.name : 'City') + (kn.c.cap ? ', capital' : '') + (kn.c.o === kg.viewer ? '' : ' (' + P(kn.c.o) + ')');
    }
    return K.TERRAIN[kg.st.t[i]];
  }
  function terrainLine(t) {
    return { f: 'Open field: moves cost 1.', w: 'Forest: stops a move; defence \u00d71.5.', m: 'Mountain: needs Climbing; stops a move; defence \u00d71.5; sees 1 square further.',
      s: 'Shallow water: needs Sailing (units go as Rafts).', o: 'Ocean: needs Navigation, from the water.' }[t];
  }
  function cityPanel(c, my) {
    var need = K.need(c.level), units = K.homed(kg.st, c), capN = K.cap(c), inc = c.level + 1 + c.bonus + (c.cap ? 1 : 0);
    var h = '<div class="grow" role="img" aria-label="Population ' + c.pop + ' of ' + need + '"><span class="lv">Level ' + c.level + '</span><span class="gbar">' +
      Array.apply(null, Array(need)).map(function (_, k) { return '<i' + (k < c.pop ? ' class="on"' : '') + '></i>'; }).join('') + '</span><span class="muted">' + c.pop + ' of ' + need + ' to grow</span></div>' +
      '<p class="pn-sub">' + STAR + ' +' + inc + ' a turn \u00b7 Units ' + units + ' of ' + capN + (c.wall ? ' \u00b7 Walled' : '') + '</p>';
    if (!my) return h;
    var busy = K.unitAt(kg.st, c.at);
    h += '<div class="train">' + K.UNIT_ORDER.map(function (id) {
      var d = K.UNITS[id], ok = K.canTrain(kg.st, c.at, id), why = '';
      if (!ok) why = !K.has(kg.st, kg.viewer, d.tech) ? 'Needs ' + K.tech(d.tech).name : busy ? 'City square taken' : units >= capN ? 'City is full' : 'Need ' + stars(d.cost);
      return '<button class="btn tr" type="button" data-act="train" data-v="' + id + '"' + (ok ? '' : ' disabled') + '><b>' + d.name + '</b><span>' + (ok ? STAR + ' ' + d.cost : esc(why)) + '</span></button>';
    }).join('') + '</div>';
    return h;
  }
  function resPanel(i, kn, my) {
    var r = K.RES[kn.r], own = kn.o === kg.viewer, c = own ? kg.st.cities[kg.st.terr[i]] : null;
    var h = '<p class="pn-sub"><b>' + r.name + '</b>: +' + r.pop + ' population' + (c ? ' for ' + esc(c.name) : '') + ', costs ' + stars(r.cost) + (r.tech ? ', needs ' + K.tech(r.tech).name : '') + '.</p>';
    if (!my) return h;
    var why = !own ? 'Only on your own land (next to your cities).' : !kn.live ? '' : !K.has(kg.st, kg.viewer, r.tech) ? 'Learn ' + K.tech(r.tech).name + ' first.' : kg.st.players[kg.viewer].stars < r.cost ? 'Not enough coins.' : '';
    h += '<div class="pn-acts">' + btn('harvest', (kn.r === 'ore' ? 'Dig' : kn.r === 'fish' ? 'Catch' : kn.r === 'animals' ? 'Hunt' : 'Gather') + ' ' + STAR + ' ' + r.cost, { primary: !why, off: !!why, v: i }) + '</div>';
    if (why) h += '<p class="pn-note">' + why + '</p>';
    return h;
  }
  function renderHud() {
    var el = $('hud'); if (!el || !kg.st) return;
    var pl = kg.st.players[kg.viewer >= 0 ? kg.viewer : 0];
    el.innerHTML = (kg.viewer >= 0 ? '<span class="h-stars" title="Your coins">' + STAR + '<b>' + pl.stars + '</b><span class="muted">+' + K.income(kg.st, kg.viewer) + '</span></span>' : '') +
      '<span class="h-turn">Turn <b>' + kg.st.round + '</b>' + (kg.st.limit ? ' of ' + kg.st.limit : '') + '</span>' +
      '<span class="h-score" title="Score">' + [0, 1].map(function (p) { return '<span class="sc p' + p + '">' + mk(p) + '<b>' + K.score(kg.st, p) + '</b></span>'; }).join('') + '</span>';
  }

  // ---------- the tech panel (over the map) ----------
  function openTechs() {
    var sh = $('techs'); if (!sh) return;
    sh.hidden = false; renderTechs();
    var c = sh.querySelector('.th-close'); if (c) c.focus({ preventScroll: true });
  }
  function closeTechs() { var sh = $('techs'); if (sh && !sh.hidden) { sh.hidden = true; $('techs-btn').focus({ preventScroll: true }); } }
  function renderTechs() {
    var sh = $('techs'); if (!sh || sh.hidden) return;
    var pl = kg.st.players[kg.viewer];
    sh.innerHTML = '<div class="th-head"><h2>Techs</h2><span class="h-stars">' + STAR + '<b>' + pl.stars + '</b></span>' +
      '<button class="btn th-close" type="button" data-act="close-techs" aria-label="Close techs">' + ic('close') + '</button></div>' +
      '<p class="th-sub">Cost grows with your cities (' + K.citiesOf(kg.st, kg.viewer).length + ' now).</p><div class="tree">' +
      K.BRANCHES.map(function (b) {
        return '<section class="branch"><h3>' + b.name + '</h3>' + K.TECHS.filter(function (t) { return t.branch === b.id; }).map(function (t) {
          var got = K.has(kg.st, kg.viewer, t.id), open = !t.needs || K.has(kg.st, kg.viewer, t.needs), cost = K.techCost(kg.st, kg.viewer, t.id), ok = K.canResearch(kg.st, t.id);
          var cls = got ? 'got' : open ? (ok ? 'can' : 'poor') : 'locked';
          return '<button class="tech t' + t.tier + ' ' + cls + '" type="button" data-act="research" data-v="' + t.id + '" data-tech="' + t.id + '"' + (ok ? '' : ' aria-disabled="true"') + '>' +
            '<b>' + t.name.replace('Shieldcraft', 'Shield\u00adcraft').replace('Navigation', 'Navi\u00adgation') + '</b><span class="tg">' + t.gives + '</span><span class="tc">' +
            (got ? ic('tick', 2.5) + 'Learned' : open ? STAR + ' ' + cost : ic('lock') + 'After ' + K.tech(t.needs).name) + '</span></button>';
        }).join('') + '</section>';
      }).join('') + '</div>';
  }

  // ---------- screens ----------
  function setBand(p, text) {
    band.hidden = false;
    band.className = 'band p' + (p < 0 ? 'n' : p);
    bandText.innerHTML = (p >= 0 ? mk(p) : '') + '<span>' + esc(text) + '</span>';
    pauseBtn.hidden = kg.screen !== 'play';
  }
  function radio(name, val, on, title, line) {
    return '<label class="opt"><input type="radio" name="' + name + '" value="' + val + '" id="' + name.charAt(0) + '-' + val + '"' +
      (on ? ' checked' : '') + '><span class="opt-t"><b>' + title + '</b><span>' + line + '</span></span></label>';
  }
  function showNew() {
    kg.screen = 'new';
    var c = readSet();
    setBand(-1, 'New game');
    pauseBtn.hidden = true;
    stage.innerHTML = '<div class="chooser" id="chooser">' +
      '<fieldset class="opts"><legend>Map</legend>' +
        radio('size', 'small', c.size === 'small', 'Small, 11 \u00d7 11', '6 to 8 villages. About 20 minutes.') +
        radio('size', 'medium', c.size === 'medium', 'Medium, 14 \u00d7 14', '9 to 12 villages. More to explore.') +
      '</fieldset>' +
      '<fieldset class="opts"><legend>Turn limit</legend>' +
        radio('limit', '20', c.limit === 20, '20 turns', 'Then the higher score wins.') +
        radio('limit', '30', c.limit === 30, '30 turns', 'Then the higher score wins.') +
        radio('limit', '50', c.limit === 50, '50 turns', 'Then the higher score wins.') +
        radio('limit', '0', c.limit === 0, 'No limit', 'Play until a capital falls.') +
      '</fieldset>' +
      '<label class="codein"><span>Map code <span class="muted">(empty = a new random map)</span></span>' +
        '<input id="code" class="btn" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="Y11-01234"></label>' +
      '<p class="msg bad" id="code-msg" hidden></p>' +
      '<button id="start" class="btn primary ready" type="button">Start: Player 1 goes first</button></div>' + record();
    $('chooser').addEventListener('change', function () { saveSet(pick()); });
    $('start').addEventListener('click', start);
    $('code').addEventListener('keydown', function (e) { if (e.key === 'Enter') start(); });
  }
  function pick() {
    var f = $('chooser');
    return K.config({ size: f.querySelector('input[name=size]:checked').value, limit: +f.querySelector('input[name=limit]:checked').value });
  }
  function start() {
    var cfg = pick(), raw = $('code').value.trim(), seed = null;
    if (raw) {
      var pc = K.parseCode(raw);
      if (!pc) { var m = $('code-msg'); m.hidden = false; m.textContent = 'A map code looks like Y11-01234 (Small) or Y14-01234 (Medium).'; return; }
      cfg.size = pc.n === 14 ? 'medium' : 'small'; seed = pc.seed;
    }
    saveSet(cfg);
    kg.st = K.create(cfg, seed); kg.rec = false; kg.sel = null; kg.aim = -1; kg.undoSnap = null; kg.note = ''; view.z = 1;
    save();
    startTurn(0, true);
  }
  // The play screen for player p.
  function startTurn(p, fresh, pass) {
    kg.screen = 'play'; kg.viewer = p; kg.sel = null; kg.aim = -1; kg.cur = -1;
    refreshVis();
    setBand(p, P(p) + '\u2019s turn');
    stage.innerHTML = '<div class="hud" id="hud"></div>' +
      '<div class="mapbox" id="mapbox"><canvas id="map" class="map" tabindex="0" role="application" aria-roledescription="map" ' +
        'aria-label="Map. Arrow keys move a cursor, Enter selects, plus and minus zoom."></canvas>' +
        '<canvas id="mini" class="mini" aria-label="Mini-map: tap to jump there" role="button"></canvas>' +
        '<div class="zoom"><button class="btn" id="zin" type="button" aria-label="Zoom in">' + ic('plus') + '</button>' +
        '<button class="btn" id="zout" type="button" aria-label="Zoom out">' + ic('minus') + '</button></div>' +
        '<span class="fx-spot" id="fx-spot" aria-hidden="true"></span>' +
        '<div class="techs" id="techs" hidden role="region" aria-label="Techs"></div></div>' +
      '<div class="actbar">' + btn('techs', ic('techs') + ' Techs', { cls: 'ab', v: null }).replace('data-act="techs"', 'data-act="techs" id="techs-btn"') +
        btn('undo', ic('undo') + ' Undo', { cls: 'ab' }).replace('data-act="undo"', 'data-act="undo" id="undo"') +
        btn('next', ic('next') + ' Next', { cls: 'ab', title: 'Next unit that can move' }).replace('data-act="next"', 'data-act="next" id="next"') +
        btn('end', 'End turn ' + ic('end'), { cls: 'ab end', primary: true }).replace('data-act="end"', 'data-act="end" id="end"') + '</div>' +
      '<div class="panel" id="panel" aria-live="polite"></div><p class="sr" id="live" aria-live="polite"></p>' +
      '<div class="lower">' + btn('resign', 'Resign', {}) + btn('new', 'New game', {}) + '<span class="code muted">Map ' + esc(kg.st.code) + '</span></div>';
    kg.box = $('mapbox'); kg.canvas = $('map'); kg.ctx = kg.canvas.getContext('2d'); kg.mini = $('mini'); kg.mctx = kg.mini.getContext('2d'); kg.fxSpot = $('fx-spot');
    bindMap();
    // Any change to the map box size (rotation, a font load, the page growing) redraws it.
    if (window.ResizeObserver) new ResizeObserver(function () { if (kg.box && (Math.round(kg.box.getBoundingClientRect().width) !== kg.W || Math.round(kg.box.getBoundingClientRect().height) !== kg.H)) size(); }).observe(kg.box);
    kg.COL = colors(); kg.sprites = {};
    size();
    // Start where the action is: the first unit that can move, else the capital.
    var home = K.unitsOf(kg.st, p).filter(function (v) { return !v.moved && !v.acted; })[0] ||
      K.citiesOf(kg.st, p).filter(function (c) { return c.cap; })[0] || K.citiesOf(kg.st, p)[0] || K.unitsOf(kg.st, p)[0];
    if (home) centerOn(home.at, false);
    zoomButtons();
    // What happened to you while you were away, and your coins.
    var log = (kg.st.log[p] || []).slice();
    K.clearLog(kg.st, p);
    var inc = pass && kg.st.round > 1 ? K.income(kg.st, p) : 0;
    kg.note = (fresh ? 'A new map. ' : '') + (inc ? '+' + stars(inc) + ' this turn. ' : '') + log.join(' ');
    kg.noteCls = log.length ? 'bad' : '';
    save();
    renderHud(); renderPanel();
  }
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    var a = b.dataset.act, v = b.dataset.v;
    if (a === 'research') { if (b.getAttribute('aria-disabled') === 'true') { var t = K.tech(v); say(K.has(kg.st, kg.viewer, v) ? t.name + ' is learned.' : 'Not yet: ' + t.name + ' costs ' + stars(K.techCost(kg.st, kg.viewer, v)) + '.'); return; } doResearch(v); return; }
    if (a === 'close-techs') { closeTechs(); return; }
    if (a === 'techs') { var sh = $('techs'); if (sh.hidden) openTechs(); else closeTechs(); return; }
    if (a === 'undo') doUndo();
    else if (a === 'next') nextUnit();
    else if (a === 'end') endTurn();
    else if (a === 'attack') { var u = selUnit(); if (u && kg.aim >= 0) doAttack(u, kg.aim); }
    else if (a === 'cancel') { kg.aim = -1; after(); }
    else if (a === 'capture') doCapture();
    else if (a === 'harvest') doHarvest(+v);
    else if (a === 'reward') doReward(v);
    else if (a === 'train') doTrain(v);
    else if (a === 'resign') onResign();
    else if (a === 'new' || a === 'new2') onNew();
    else if (a === 'rematch') { kg.st = null; showNew(); }
  });
  window.addEventListener('resize', function () { if (kg.screen === 'play' || kg.screen === 'over') size(); });

  function onResign() {
    if (!window.confirm(P(kg.viewer) + ': resign this game? ' + P(1 - kg.viewer) + ' wins.')) return;
    K.resign(kg.st, kg.viewer); finish(); save(); showOver(true);
  }
  function onNew() {
    if (kg.st && kg.st.phase === 'play' && !window.confirm('Start a new game? This game will be lost.')) return;
    if (kg.st && kg.st.phase === 'play') { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
    kg.st = null; showNew();
  }

})();
