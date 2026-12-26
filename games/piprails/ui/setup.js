// Pip Rails UI, part 3: the home screen and New game in 3 steps: this phone is (a carousel), the world (a carousel),
// then the first pencil, goals, scores board, click.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;
  var pick = { role: null, first: null, goalsOn: true, goals: [], board: false, map: 'my', side: 'A', stairs: 'fixed' };
  // The map chooser: Malaysia (the classic Paris map) first, then the 4 worlds, each with its one new rule.
  U.MAPINFO = {
    my: ['Classic', 'The Paris rules on a 10 x 10 map.'],
    wilds: ['Arena runs', 'Arenas with numbers in a row on one line, any order: +3 each.'],
    shores: ['Bridges', 'Only 3 bridges cross the strait. +5, one line each.'],
    realms: ['Two gates', 'Only 2 gates cross the ice wall. One line each.'],
    vale: ['Moving stairs', 'Each round one set of stairs over the lake is open.']
  };
  // The 4 phone roles, in the user's order.
  U.ROLE_ORDER = ['player', 'hostplay', 'solo', 'host'];
  U.ROLE_INFO = {
    player: ['Player', 'Tap the card the host flips, then draw on your own map.'],
    hostplay: ['Host + Play', 'Flip the cards for the table, and play a map too.'],
    solo: ['Solo', 'Flip your own cards and play alone. Your score gets a rating.'],
    host: ['Host only', 'Lay this phone in the middle and flip the cards, big.']
  };
  var mapSlides = null, carRole = null, carMap = null;
  function slidesOfMaps() {
    if (mapSlides) return mapSlides;
    var was = R.MAP_ID, div = document.createElement('div');
    mapSlides = R.MAP_IDS.map(function (id) {
      R.use(id);
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      div.appendChild(svg); U.drawMap(svg, null, {}); div.removeChild(svg);
      var M = R.MAPS[id];
      // a card: the banner (a tap picks the world: map, name, rule, How it works) and its (?) bar (opens the help sheet)
      var how = U.worldHow(id).how.join(' ');
      return { id: id, label: M.name + ', ' + U.MAPINFO[id][0],
        html: '<div class="wcard"><button class="banner wban" type="button" data-map="' + id + '" aria-pressed="false" aria-label="' + U.esc(M.name) + ': ' + U.esc(U.MAPINFO[id][1]) + ' How it works: ' + U.esc(how) + '">' +
          '<span class="wtop"><span class="wthumb' + (M.H > M.W ? ' tall' : '') + '"><svg viewBox="' + svg.getAttribute('viewBox') + '" aria-hidden="true">' + svg.innerHTML + '</svg></span>' +
          '<span class="bt"><b>' + U.esc(M.name) + '</b><span class="mchip' + (id === 'my' ? ' classic' : '') + '">' + U.MAPINFO[id][0] + '</span><small>' + U.MAPINFO[id][1] + '</small>' +
          '<span class="qc" hidden></span></span></span>' + U.worldHowHTML(id) + '</button>' + U.worldHelpBtn(id) + '</div>' };
    });
    R.use(was);
    return mapSlides;
  }
  function slidesOfRoles() {
    return U.ROLE_ORDER.map(function (id) {
      return { id: id, label: U.ROLE_INFO[id][0],
        html: '<button class="banner rban r-' + id + '" type="button" data-role="' + id + '" aria-pressed="false" aria-label="' + U.ROLE_INFO[id][0] + ': ' + U.ROLE_INFO[id][1] + '">' +
          '<svg class="rart" viewBox="0 0 300 120" aria-hidden="true">' + A.ROLE_ART[id]() + '</svg>' +
          '<span class="bt"><b>' + U.ROLE_INFO[id][0] + '</b><small>' + U.ROLE_INFO[id][1] + '</small></span></button>' };
    });
  }
  // A world's 2 maps (v1.212.0): A by day, B at night. Under the world carousel, a button each with a small map.
  var sideCache = {};
  U.SIDE_INFO = { A: ['Day', 'Bright day'], B: ['Night', 'Lamps and stars'] };
  function sideHTML(world) {
    if (sideCache[world]) return sideCache[world];
    var was = R.MAP_ID, div = document.createElement('div');
    var h = ['A', 'B'].map(function (sd) {
      R.use(R.mapOf(world, sd));
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      div.appendChild(svg); U.drawMap(svg, null, {}); div.removeChild(svg);
      return '<button class="btn sideb" type="button" data-side="' + sd + '" aria-pressed="false" aria-label="Map ' + sd + ', ' + U.SIDE_INFO[sd][0] + ': ' + U.SIDE_INFO[sd][1] + '">' +
        '<span class="sthumb' + (R.DATA.H > R.DATA.W ? ' tall' : '') + '"><svg viewBox="' + svg.getAttribute('viewBox') + '" aria-hidden="true">' + svg.innerHTML + '</svg></span>' +
        '<span class="st"><b>' + sd + ' &middot; ' + U.SIDE_INFO[sd][0] + '</b><small>' + U.SIDE_INFO[sd][1] + '</small></span></button>';
    }).join('');
    R.use(was);
    return (sideCache[world] = h);
  }
  function paintSide(world) { $('side-pick').innerHTML = sideHTML(world); press('#side-pick [data-side]', 'data-side', pick.side); }
  // A world's 2 maps (v1.212.0): A by day, B at night. Under the world carousel, a button each with a small map.
  var sideCache = {};
  U.SIDE_INFO = { A: ['Day', 'Bright day'], B: ['Night', 'Lamps and stars'] };
  function sideHTML(world) {
    if (sideCache[world]) return sideCache[world];
    var was = R.MAP_ID, div = document.createElement('div');
    var h = ['A', 'B'].map(function (sd) {
      R.use(R.mapOf(world, sd));
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      div.appendChild(svg); U.drawMap(svg, null, {}); div.removeChild(svg);
      return '<button class="btn sideb" type="button" data-side="' + sd + '" aria-pressed="false" aria-label="Map ' + sd + ', ' + U.SIDE_INFO[sd][0] + ': ' + U.SIDE_INFO[sd][1] + '">' +
        '<span class="sthumb' + (R.DATA.H > R.DATA.W ? ' tall' : '') + '"><svg viewBox="' + svg.getAttribute('viewBox') + '" aria-hidden="true">' + svg.innerHTML + '</svg></span>' +
        '<span class="st"><b>' + sd + ' &middot; ' + U.SIDE_INFO[sd][0] + '</b><small>' + U.SIDE_INFO[sd][1] + '</small></span></button>';
    }).join('');
    R.use(was);
    return (sideCache[world] = h);
  }
  function paintSide(world) { $('side-pick').innerHTML = sideHTML(world); press('#side-pick [data-side]', 'data-side', pick.side); }
  // the 3 steps: 'role', 'map', 'pen'
  U.setupStep = function (st) {
    pick.step = st;
    $('st-role').hidden = st !== 'role'; $('st-map').hidden = st !== 'map'; $('st-pen').hidden = st !== 'pen';
    Array.prototype.forEach.call(document.querySelectorAll('#v-setup .steps [data-step]'), function (e) { e.classList.toggle('on', +e.getAttribute('data-step') === ['role', 'map', 'pen'].indexOf(st) + 1); });
    if (st === 'map') { carMap.go(R.MAP_IDS.indexOf(pick.map), false); paintSide(carMap.id()); }
    paint();
    window.scrollTo(0, 0);
  };
  function chooseRole(id) { pick.role = id; U.set.role = id; U.saveSet(); U.setupStep('map'); }
  function chooseMap(id) { pick.map = id; U.useMap(R.mapOf(id, pick.side)); U.set.map = id; U.set.side = pick.side; U.saveSet(); goalChips(); U.setupStep('pen'); }

  U.home = function () {
    var G = U.loadGame();
    U.G = G && !G.over ? G : null;
    var c = $('b-cont');
    c.hidden = !U.G;
    $('oldmap').hidden = !U.oldMap;
    if (U.G) $('cont-sub').textContent = U.ROLES[U.G.role] + ' · round ' + (U.G.round + 1) + '/4';
    var b = U.get(U.BEST) || {};
    var rows = [['Best game', b.all], ['Best solo', b.solo], ['Best line', b.line]];
    $('bests').innerHTML = rows.some(function (r) { return r[1] > 0; })
      ? rows.map(function (r) { return '<li><span>' + r[0] + '</span><b>' + (r[1] > 0 ? r[1] : '&ndash;') + '</b></li>'; }).join('')
      : '<li class="none">No games yet</li>';
    // the cover: the map of the saved game, else the last map picked
    if (!U.G) U.useMap(R.mapOf(U.set.map, U.set.side));
    $('cover').innerHTML = '<svg></svg>';
    $('cover').classList.toggle('tall', R.DATA.H > R.DATA.W);
    U.drawMap($('cover').firstChild, null, {});
    if (U.G) $('cont-sub').textContent = R.DATA.name + ' · ' + U.ROLES[U.G.role] + ' · round ' + (U.G.round + 1) + '/4';
    U.show('v-home');
  };

  U.newSetup = function () {
    pick = { role: U.set.role, first: null, goalsOn: true, goals: [], board: false, map: U.set.map, side: U.set.side, stairs: U.set.stairs, step: 'role' };
    if (!carRole) {
      carRole = U.carousel($('car-role'), { slides: slidesOfRoles(), start: U.ROLE_ORDER.indexOf(pick.role), say: $('car-say'),
        onChange: function (id) { $('b-role').textContent = 'Choose: ' + U.ROLE_INFO[id][0]; }, onPick: chooseRole });
      carMap = U.carousel($('car-map'), { slides: slidesOfMaps(), start: R.MAP_IDS.indexOf(pick.map), say: $('car-say'),
        onChange: function (id) { $('b-map').textContent = 'Choose ' + pick.side + ' \u00b7 ' + U.SIDE_INFO[pick.side][0]; $('stairs-pick').hidden = id !== 'vale'; paintSide(id); }, onPick: chooseMap });
    }
    U.carMapId = function () { return carMap.id(); };
    carRole.go(Math.max(0, U.ROLE_ORDER.indexOf(pick.role)), false);
    U.useMap(R.mapOf(pick.map, pick.side));
    $('pens').innerHTML = R.COLORS.map(function (c) {
      return '<button class="btn pen" type="button" data-pen="' + c + '" aria-pressed="false">' + A.pencil(c) + '<span>' + U.cap(c) + '</span></button>';
    }).join('');
    goalChips();
    U.setClick(U.set.click);
    U.show('v-setup', 'v-home');
    U.setupStep('role');
  };
  U.wireSetup = function () {
    $('b-role').addEventListener('click', function () { chooseRole(carRole.id()); });
    $('b-map').addEventListener('click', function () { chooseMap(carMap.id()); });
    $('b-map-back').addEventListener('click', function () { U.setupStep('role'); });
    $('b-pen-back').addEventListener('click', function () { U.setupStep('map'); });
    $('picked').addEventListener('click', function (e) { var b = e.target.closest('[data-goto]'); if (b) U.setupStep(b.getAttribute('data-goto')); });
  };
  function goalChips() {
    $('goalpick').innerHTML = R.GOALS.map(function (g0) {
      var g = R.goal(g0.id);
      return '<button class="btn gchip" type="button" data-goal="' + g.id + '" aria-pressed="false"><b>' + g.name + '</b><span>' + g.text + '</span></button>';
    }).join('');
  }

  function press(sel, attr, val) {
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute(attr) === val)); });
  }
  function paint() {
    var r = pick.role;
    press('#roles [data-role]', 'data-role', pick.role);
    press('#maps [data-map]', 'data-map', pick.map);
    if (U.paintQuestChips) U.paintQuestChips(r === 'solo');
    press('[data-stairs]', 'data-stairs', pick.stairs);
    $('map-same').textContent = r === 'player' ? 'Use the same world and map (Day or Night) as the host.' : r === 'host' || r === 'hostplay' ? 'Everyone picks the world and map you pick: tell the table.' : 'Each world has its own rule, and 2 maps: Day and Night.';
    press('#side-pick [data-side]', 'data-side', pick.side);
    if (carMap && pick.step === 'map') $('b-map').textContent = 'Choose ' + pick.side + ' \u00b7 ' + U.SIDE_INFO[pick.side][0];
    if (r) $('picked').innerHTML = '<button type="button" class="pk" data-goto="role">' + U.ROLE_INFO[r][0] + '</button> &middot; <button type="button" class="pk" data-goto="map">' + U.esc(R.MAPS[pick.map].name) + ' ' + pick.side + ' &middot; ' + U.SIDE_INFO[pick.side][0] + '</button>' +
      (pick.map === 'vale' ? ' <small>' + (pick.stairs === 'random' ? 'Random stairs' + (r === 'player' ? ': each round, tap the stairs the host shows' : '') : 'Stairs: Sun, Moon, Star') + '</small>' : '');
    press('#pens [data-pen]', 'data-pen', pick.first);
    press('[data-goals]', 'data-goals', pick.goalsOn ? 'on' : 'off');
    press('[data-board]', 'data-board', pick.board ? 'on' : 'off');
    Array.prototype.forEach.call(document.querySelectorAll('#goalpick [data-goal]'), function (b) { b.setAttribute('aria-pressed', String(pick.goals.indexOf(b.getAttribute('data-goal')) >= 0)); });
    var plays = r && r !== 'host';
    $('role-note').textContent = r ? U.ROLE_INFO[r][1] : '';
    $('pen-panel').hidden = !plays;
    $('pen-note').textContent = pick.first
      ? U.cap(pick.first) + ' starts at the ' + pick.first + ' stop. Then ' + R.order(pick.first).slice(1).join(', ') + '. Same pencil as a friend? Fine: you each draw on your own map.'
      : 'It sets where your first line starts.';
    $('board-panel').hidden = !(r === 'host' || r === 'hostplay');
    var isPlayer = r === 'player';
    $('goalpick').hidden = !(isPlayer && pick.goalsOn);
    $('goal-note').textContent = !pick.goalsOn ? 'No goals this game.' : isPlayer ? 'Tap the 2 goals the host shows.' : r === 'solo' ? '2 random goals. Solo with goals: \u221210 at the end.' : '2 random goals, shown to everyone.';
    var ok = !!r && (!plays || !!pick.first) && (!isPlayer || !pick.goalsOn || pick.goals.length === 2);
    $('b-start').disabled = !ok;
  }

  U.startGame = function () {
    var r = pick.role, goals = [];
    if (pick.goalsOn) goals = r === 'player' ? pick.goals.slice() : R.dealGoals();
    var mapId = R.mapOf(pick.map, pick.side);
    U.useMap(mapId);
    U.set.map = pick.map; U.set.side = pick.side; U.set.stairs = pick.stairs; U.saveSet();
    var vale = R.DATA.rule === 'stairs', st = vale ? pick.stairs : undefined;
    var H = r === 'player' ? null : R.newHost(null, st);
    var G = { v: 1, map: mapId, role: r, first: pick.first, goalsOn: pick.goalsOn, goals: goals, board: pick.board && (r === 'host' || r === 'hostplay'),
      sheet: r === 'host' ? null : R.newSheet(pick.first, goals, { stairs: st, open: H ? H.open : null }), host: H, start: Date.now(), recorded: false, scores: [] };
    U.G = G; U.save();
    U.show(U.playView());
    U.refresh();
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('button');
    if (!t || !$('v-setup') || $('v-setup').hidden || !$('v-setup').contains(t)) return;
    if (t.hasAttribute('data-role') || t.hasAttribute('data-map')) return;   // the banners: the carousels pick them
    else if (t.hasAttribute('data-stairs')) pick.stairs = t.getAttribute('data-stairs');
    else if (t.hasAttribute('data-side')) pick.side = t.getAttribute('data-side');
    else if (t.hasAttribute('data-pen')) pick.first = t.getAttribute('data-pen');
    else if (t.hasAttribute('data-goals')) pick.goalsOn = t.getAttribute('data-goals') === 'on';
    else if (t.hasAttribute('data-board')) pick.board = t.getAttribute('data-board') === 'on';
    else if (t.hasAttribute('data-goal')) {
      var id = t.getAttribute('data-goal'), i = pick.goals.indexOf(id);
      if (i >= 0) pick.goals.splice(i, 1); else { pick.goals.push(id); if (pick.goals.length > 2) pick.goals.shift(); }
    } else return;
    paint();
  });
})(typeof window !== 'undefined' ? window : globalThis);
