// Sea Battle screens, part 3 of 5: the battle screen: icons, hints, targets, scans, drawing, aiming and firing.
(function () {
  'use strict';
  var priv = window.SeaBattleUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var sb = priv.st;
  var $ = priv.$, P = priv.P, SB = priv.SB, arrows = priv.arrows, mk = priv.mk, msg = priv.msg, named = priv.named,
      nm = priv.nm, paint = priv.paint, sea = priv.sea, setBand = priv.setBand, shipName = priv.shipName,
      size = priv.size, stage = priv.stage;
  function doTurn() { return priv.doTurn.apply(this, arguments); }   // in a later part
  function incoming() { return priv.incoming.apply(this, arguments); }   // in a later part
  function onNew() { return priv.onNew.apply(this, arguments); }   // in a later part
  function onResign() { return priv.onResign.apply(this, arguments); }   // in a later part
  function passNow() { return priv.passNow.apply(this, arguments); }   // in a later part
  priv.col = col; priv.cssVar = cssVar; priv.flipDir = flipDir; priv.icon = icon; priv.pickWeapon = pickWeapon;
  priv.renderBattle = renderBattle; priv.row = row; priv.scanBadge = scanBadge; priv.scanShort = scanShort;
  priv.scanText = scanText; priv.showBattle = showBattle; priv.special = special; priv.typeMarks = typeMarks;
  priv.wName = wName;
  // =================== battle ===================
  // Weapon icons: drawn, one stroke weight, 24 x 24.
  sb.ICONS = {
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
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + sb.ICONS[w] + '</svg>';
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
  function subRun() { return sb.st.cfg.subWalk ? ' runs up or down, at most ' + sb.st.cfg.subWalk + ' squares, until it meets something.' : ' runs up or down until it meets something.'; }
  function subHint() { return 'Sub strike: tap a spot of 3 squares across. From each one a shot' + subRun(); }
  // Weapons whose shots travel (preview: new squares only, with chevrons) and weapons that fire at random squares of an area.
  sb.RUN = { torpedo: 1, tbomber: 1 }; sb.RANDOM = { depth: 1, bomber: 1 };
  var DIRS0 = { torpedo: 'left', tbomber: 'left', air: 'across', scout: 'across', bomber: 'across' };
  // Weapons that only tell (no shots).
  sb.INFO = { radar: 1, sonar: 1, scout: 1 };
  sb.targetSea = null; sb.ownSea = null; sb.wpn = 'shot'; var dirs = Object.assign({}, DIRS0); sb.picks = []; sb.aim2 = -1; var pityTurn = false;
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
  function special() { return sb.st.cfg.mode === 'special'; }
  function wName(w) { return SB.weapon(w).name; }
  function row(i) { return Math.floor(i / size()) + 1; }
  function pickFor(i) { var q = { w: sb.wpn, at: i }; if (dirs[sb.wpn]) q.dir = dirs[sb.wpn]; if (sb.wpn === 'twin') q.at2 = sb.aim2; return q; }
  function tgt(i) {
    if (sb.RUN[sb.wpn] || (sb.wpn === 'scout' && dirs.scout === 'across')) return 'row ' + row(i);
    if (sb.wpn === 'sonar' || sb.wpn === 'scout') return 'column ' + col(i);
    if (sb.wpn === 'twin' && sb.aim2 >= 0) return nm(i) + ', ' + nm(sb.aim2);
    return nm(i);
  }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  // Uses left of weapon w for the viewer, minus picks already in this salvo.
  function usable(w) { return SB.left(sb.st, sb.viewer, w) - sb.picks.filter(function (q) { return q.w === w; }).length; }
  // The squares of player p's latest turn (not Radar), for the "last" ring.
  function lastSet(p) {
    var out = {}, l = sb.st.last;
    if (l && l.p === p) l.acts.forEach(function (a) { if (!sb.INFO[a.w]) a.cells.forEach(function (i) { out[i] = 1; }); });
    return out;
  }

  function showBattle(p) {
    // Each turn starts on the single shot, Torpedo from the left, Air strike across.
    sb.screen = 'battle'; sb.viewer = p; sb.aim = -1; sb.aim2 = -1; sb.picks = []; sb.wpn = 'shot'; dirs = Object.assign({}, DIRS0);
    pityTurn = sb.st.cfg.pity && SB.movesLeft(sb.st) === 2;
    setBand(p, P(p) + '\u2019s turn');
    var o = 1 - p, sp = special();
    stage.innerHTML = '<p class="msg" id="msg" role="status" aria-live="polite"></p>' +
      (pityTurn ? '<p class="pity p' + p + '" id="pity">' + mk(p) + '<span id="pity-t"></span></p>' : '');
    var cap = document.createElement('p');
    cap.className = 'sea-cap';
    cap.innerHTML = mk(o) + '<span>' + P(o) + '\u2019s sea</span><span class="muted" id="tally"></span>';
    stage.appendChild(cap);
    sb.targetSea = sea('target', P(o) + '\u2019s sea. Tap a square, then tap it again to ' + (sb.st.cfg.salvo ? 'add it to your salvo.' : 'fire.'));
    stage.appendChild(sb.targetSea);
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
      arms.innerHTML = SB.armsOf(sb.st, p).map(function (d, k) {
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
    sb.ownSea = sea('view', '');
    low.querySelector('figure').appendChild(sb.ownSea);
    var tools = document.createElement('div');
    tools.className = 'tools';
    tools.innerHTML = '<button id="resign" class="btn" type="button"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg> Resign</button>' +
      '<button id="new" class="btn" type="button"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg> New game</button>';
    stage.appendChild(tools);
    var g = sb.targetSea.querySelector('.grid');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.cell');
      if (!b) return;
      sb.focusIdx = +b.dataset.i;
      tapTarget(+b.dataset.i);
    });
    arrows(g);
    $('dir').addEventListener('click', flipDir);
    $('fire').addEventListener('click', onFire);
    $('pass').addEventListener('click', passNow);
    $('resign').addEventListener('click', onResign);
    $('new').addEventListener('click', onNew);
    renderBattle();
    var l = sb.st.last;
    if (l && l.p === o) msg(incoming(l) + ' Your turn.' + (sb.st.cfg.salvo ? ' ' + salvoHint() : pityTurn ? ' You lost a ship, so you get 2 shots.' : ''));
    else msg(sb.st.cfg.salvo ? salvoHint() : 'Pick a square on ' + P(o) + '\u2019s sea.');
  }
  function salvoHint() { var n = SB.perTurn(sb.st); return 'Salvo: place ' + n + (n === 1 ? ' shot' : ' shots') + ', then fire them together.'; }

  function renderBattle(passing) {
    if (!sb.targetSea) return;
    var p = sb.viewer, o = 1 - p, sp = special();
    var sunkO = named(SB.sunkShips(sb.st, o)), sunkP = named(SB.sunkShips(sb.st, p));
    // The squares the aimed weapon would cover (a Torpedo: the new squares on its row).
    var pv = sb.aim >= 0 ? (sb.wpn === 'twin' ? (sb.aim2 >= 0 ? [sb.aim, sb.aim2] : [sb.aim]) : SB.area(sb.st.cfg, sb.wpn, sb.aim, dirs[sb.wpn])) : null;
    if (pv && sb.RUN[sb.wpn]) pv = pv.filter(function (i) { return sb.st.shots[p].indexOf(i) < 0; });
    // Sub strike: its spot, and the squares its shots may run through (up or down, not known yet).
    var pvCol = null;
    if (pv && sb.wpn === 'sub') {
      pvCol = {};
      SB.subReach(sb.st.cfg, sb.aim).forEach(function (i) { if (pv.indexOf(i) < 0 && sb.st.shots[p].indexOf(i) < 0) pvCol[i] = 'reach'; });
    }
    // Target: only what p has learned. Sunk ships drawn with their outline; nothing else of o's fleet.
    paint(sb.targetSea, { kind: 'target', ships: sunkO, sunk: sunkO, shots: sb.st.shots[p], fleet: sb.st.fleets[o],
      aim: sb.aim, aim2: sb.wpn === 'twin' ? sb.aim2 : -1, pv: pv, pvKind: sb.wpn, pvDir: dirs[sb.wpn], pvCol: pvCol, picks: sb.picks, scans: sb.st.scans[p], last: lastSet(p),
      defs: SB.shownDefs(sb.st, p) });
    paint(sb.ownSea, { kind: 'view', ships: named(sb.st.fleets[p]), sunk: sunkP, shots: sb.st.shots[o], fleet: sb.st.fleets[p], last: lastSet(o),
      defs: sb.st.defs[p], guard: true });
    var hitsOn = SB.hits(sb.st, o);
    sb.ownSea.querySelector('.grid').setAttribute('aria-label', 'Your fleet: ' + sb.st.shots[o].length + ' squares fired at, ' + hitsOn + ' hits' +
      (sunkP.length ? ', sunk: ' + sunkP.map(function (s) { return s.name; }).join(', ') : ''));
    // Enemy ships, each with the weapon it carries and its uses left (counts only, no positions).
    var foe = sp ? SB.arsenal(sb.st, o) : [];
    $('tracker').innerHTML = SB.shipsOf(sb.st.cfg).map(function (d) {
      var down = sunkO.some(function (s) { return s.id === d.id; }), a = foe.filter(function (x) { return x.ship === d.id; })[0];
      var tw = a ? '<span class="tw' + (a.left ? '' : ' gone') + '" title="' + a.name + '" aria-hidden="true">' + icon(a.id) + '<span>' + (a.lost ? 'lost' : '×' + a.left) + '</span></span>' : '';
      return '<li class="' + (down ? 'down' : '') + '"><span class="tn">' + d.name + '</span>' + tw + '<span class="blocks" aria-hidden="true">' +
        new Array(d.len + 1).join('<i></i>') + '</span><span class="sr-only">' + d.len + ' squares, ' + (down ? 'sunk' : 'afloat') +
        (a ? ', ' + a.name + (a.lost ? ' lost' : ', ' + a.left + ' left') : '') + '</span></li>';
    }).join('');
    var sl = $('scanlog'), ss = sb.st.scans[p];
    sl.textContent = ss.length ? 'Scans: ' + ss.map(scanShort).join(' · ') : '';
    sl.hidden = !ss.length;
    if ($('pity')) {
      var ml = SB.movesLeft(sb.st);
      $('pity-t').textContent = sb.st.turn === p && ml === 2 ? 'Pity: 2 shots this turn' : sb.st.turn === p && !passing ? 'Pity: 1 more shot' : 'Pity: both shots taken';
    }
    var acc = SB.accuracy(sb.st, p);
    var hn = SB.hits(sb.st, p);
    $('tally').textContent = sb.st.shots[p].length ? sb.st.shots[p].length + ' fired · ' + hn + (hn === 1 ? ' hit' : ' hits') : '';
    $('tally').title = acc == null ? '' : acc + '% on target';
    if (sp) {
      var mine = {};
      SB.arsenal(sb.st, p).forEach(function (a) { mine[a.id] = a; });
      Array.prototype.forEach.call(stage.querySelectorAll('.arm'), function (b) {
        var a = mine[b.dataset.w], l = usable(a.id);
        b.setAttribute('aria-pressed', String(sb.wpn === a.id));
        b.disabled = !!passing || l <= 0;
        b.classList.toggle('lost', a.lost);
        b.querySelector('.ac').textContent = a.lost ? 'Lost' : l === Infinity ? 'Any' : '×' + l;
        b.setAttribute('aria-label', a.name + ', ' + (a.lost ? 'lost: your ' + shipName(a.ship) + ' was sunk' : l === Infinity ? 'no limit' : l + ' left') +
          (a.ship && !a.lost ? ', on your ' + shipName(a.ship) : ''));
      });
    }
    var dirB = $('dir'), dd = sp && dirs[sb.wpn];
    dirB.hidden = !dd || !!passing;
    if (dd) {
      var lab = sb.wpn === 'scout' ? { across: 'Row', down: 'Column' }[dd] : sb.wpn === 'bomber' ? { across: '2 × 3', down: '3 × 2' }[dd] :
        { left: 'From left', right: 'From right', across: 'Across', down: 'Down' }[dd];
      dirB.innerHTML = icon(dd === 'left' ? 'right' : dd === 'right' ? 'left' : dd) + ' <span>' + lab + '</span>';
      dirB.setAttribute('aria-label', (sb.RUN[sb.wpn] ? wName(sb.wpn) + ' comes in ' : sb.wpn === 'scout' ? 'Scout plane flies over a ' : sb.wpn === 'bomber' ? 'Bomber area ' : 'Air strike goes ') + lab.toLowerCase() + '. Change (R)');
    }
    var fire = $('fire'), text;
    if (sb.st.cfg.salvo) {
      var n = SB.perTurn(sb.st);
      var half = sb.wpn === 'twin' && sb.aim >= 0 && sb.aim2 < 0;
      text = half ? 'Pick a 2nd square' : sb.aim >= 0 ? 'Add ' + tgt(sb.aim) + ' (' + (sb.picks.length + 1) + ' of ' + n + ')' : 'Fire salvo' + (sb.picks.length ? ' (' + sb.picks.length + ' of ' + n + ')' : '');
      fire.disabled = !!passing || half || (sb.aim < 0 && !sb.picks.length);
    } else {
      text = sb.aim >= 0 && (sb.wpn !== 'twin' || sb.aim2 >= 0) ? VERB[sb.wpn] + ' ' + tgt(sb.aim) : sb.wpn === 'twin' && sb.aim >= 0 ? 'Pick a 2nd square' : 'Fire';
      fire.disabled = !!passing || sb.aim < 0 || (sb.wpn === 'twin' && sb.aim2 < 0);
    }
    fire.querySelector('span').textContent = text;
    fire.querySelector('svg').outerHTML = icon(sb.aim >= 0 && !sb.st.cfg.salvo ? sb.wpn : 'shot');
    fire.hidden = !!passing;
    $('pass').hidden = !passing;
    $('resign').disabled = $('new').disabled = !!passing;
    stage.classList.toggle('passing', !!passing);
  }
  sb.passing = false;
  function pickWeapon(w) {
    if (sb.passing || sb.screen !== 'battle' || sb.st.turn !== sb.viewer || usable(w) <= 0) return;
    var was = sb.wpn;
    sb.wpn = w;
    if (w === 'twin' || was === 'twin') { sb.aim = -1; sb.aim2 = -1; }
    if (sb.aim >= 0 && SB.checkTurn(sb.st, sb.picks.concat([pickFor(sb.aim)]))) sb.aim = -1;
    renderBattle();
    if (sb.aim >= 0) previewMsg(); else msg(w === 'sub' ? subHint() : HINT[w]);
  }
  function flipDir() {
    if (!special() || !dirs[sb.wpn] || sb.passing) return;
    dirs[sb.wpn] = { left: 'right', right: 'left', across: 'down', down: 'across' }[dirs[sb.wpn]];
    if (sb.aim >= 0 && SB.checkTurn(sb.st, sb.picks.concat([pickFor(sb.aim)]))) sb.aim = -1;
    renderBattle();
    if (sb.aim >= 0) previewMsg();
    else msg(sb.RUN[sb.wpn] ? 'The ' + wName(sb.wpn) + ' comes in from the ' + dirs[sb.wpn] + '.' : sb.wpn === 'scout' ? 'The Scout plane flies over a ' + (dirs.scout === 'down' ? 'column.' : 'row.') :
      sb.wpn === 'bomber' ? 'The Bomber covers ' + (dirs.bomber === 'down' ? '3 rows by 2 columns.' : '2 rows by 3 columns.') : 'The Air strike goes ' + dirs.air + '.');
  }
  function previewMsg() {
    var cs = SB.area(sb.st.cfg, sb.wpn, sb.aim, dirs[sb.wpn]), t;
    var how = 'Tap it again, or press ' + (sb.st.cfg.salvo ? 'Add' : sb.wpn === 'radar' ? 'Scan' : sb.wpn === 'shot' || sb.wpn === 'twin' ? 'Fire' : VERB[sb.wpn].split(' ')[0]) + '.';
    if (sb.wpn === 'shot') t = 'Fire at <b>' + nm(sb.aim) + '</b>?';
    else if (sb.wpn === 'twin') t = sb.aim2 < 0 ? 'Twin shot: first square <b>' + nm(sb.aim) + '</b>. Tap a second square.' : 'Twin shot at <b>' + nm(sb.aim) + '</b> and <b>' + nm(sb.aim2) + '</b>?';
    else if (sb.wpn === 'radar') t = 'Scan the <b>' + cs.length + ' squares</b> around ' + nm(sb.aim) + '?';
    else if (sb.wpn === 'sonar') t = 'Sonar on <b>column ' + col(sb.aim) + '</b>?';
    else if (sb.wpn === 'scout') t = 'Scout plane over <b>' + tgt(sb.aim) + '</b>?';
    else if (sb.wpn === 'depth') {
      var dn = cs.filter(function (i) { return sb.st.shots[sb.viewer].indexOf(i) < 0; }).length;
      t = 'Depth charge at ' + nm(sb.aim) + ': <b>' + Math.min(3, dn) + ' random ' + (Math.min(3, dn) === 1 ? 'square' : 'squares') + '</b> of the ' + dn + ' new ones here?';
    }
    else if (sb.RUN[sb.wpn]) t = wName(sb.wpn) + ' along <b>row ' + row(sb.aim) + '</b>, from the ' + dirs[sb.wpn] + '?';
    else if (sb.wpn === 'bomber') {
      var bn = cs.filter(function (i) { return sb.st.shots[sb.viewer].indexOf(i) < 0; }).length;
      t = 'Bomber at ' + nm(sb.aim) + ': <b>' + Math.min(3, bn) + ' random ' + (Math.min(3, bn) === 1 ? 'square' : 'squares') + '</b> of the ' + bn + ' new ones here?';
    }
    else if (sb.wpn === 'sub') t = 'Sub strike from <b>' + nm(cs[0]) + ' to ' + nm(cs[2]) + '</b>? Each of its 3 shots' + subRun();
    else if (sb.wpn === 'dive') t = 'Dive bomb at <b>' + nm(sb.aim) + '</b>? If it misses next to a ship, it hits the ship.';
    else {
      var fresh = cs.filter(function (i) { return sb.st.shots[sb.viewer].indexOf(i) < 0; }).length;
      t = wName(sb.wpn) + ' on <b>' + fresh + (fresh < cs.length ? ' new' : '') + (fresh === 1 ? ' square' : ' squares') + '</b> at ' + nm(sb.aim) + '?';
    }
    msg(t + (sb.wpn === 'twin' && sb.aim2 < 0 ? '' : ' ' + how));
  }
  function tapTarget(i) {
    if (sb.passing || Date.now() < sb.guardUntil || sb.st.phase !== 'battle' || sb.st.turn !== sb.viewer) return;
    if (sb.st.cfg.salvo && sb.aim !== i) {
      for (var k = 0; k < sb.picks.length; k++) {
        if (sb.picks[k].at !== i && sb.picks[k].at2 !== i) continue;
        sb.picks.splice(k, 1);
        renderBattle();
        msg('Pick ' + (k + 1) + ' taken back. ' + (SB.perTurn(sb.st) - sb.picks.length) + ' to place.');
        return;
      }
    }
    if (sb.wpn === 'twin') {
      if (sb.aim >= 0 && sb.aim2 >= 0 && (i === sb.aim || i === sb.aim2)) { confirm(); return; }
      if (i === sb.aim) { sb.aim = -1; renderBattle(); msg(HINT.twin); return; }
      if (sb.aim >= 0) {
        var e2 = SB.checkTurn(sb.st, sb.picks.concat([{ w: 'twin', at: sb.aim, at2: i }]));
        if (e2) { msg(e2 === 'weapon' ? 'No Twin shot left.' : 'You already fired at ' + nm(i) + '.', 'bad'); return; }
        sb.aim2 = i; renderBattle(); previewMsg(); return;
      }
      var e1 = SB.checkTurn(sb.st, sb.picks.concat([{ w: 'shot', at: i }]));
      if (e1 === 'count') { msg('All ' + SB.perTurn(sb.st) + ' shots are placed. Press Fire salvo, or tap a number to take it back.', 'bad'); return; }
      if (e1) { msg('You already fired at ' + nm(i) + '.', 'bad'); return; }
      sb.aim = i; sb.aim2 = -1; renderBattle(); previewMsg(); return;
    }
    if (sb.aim === i) { confirm(); return; }
    var err = SB.checkTurn(sb.st, sb.picks.concat([pickFor(i)]));
    if (err === 'count') { msg('All ' + SB.perTurn(sb.st) + ' shots are placed. Press Fire salvo, or tap a number to take it back.', 'bad'); return; }
    if (err === 'weapon') { msg('No ' + wName(sb.wpn) + ' left.', 'bad'); return; }
    if (err) {
      if (sb.wpn === 'shot' && sb.st.shots[sb.viewer].indexOf(i) >= 0) msg('You already fired at ' + nm(i) + '.', 'bad');
      else if (sb.wpn === 'shot') msg(nm(i) + ' is already in your salvo.', 'bad');
      else msg('Nothing new to hit there. Try another square.', 'bad');
      return;
    }
    sb.aim = i;
    renderBattle();
    previewMsg();
  }
  // The confirm step: the second tap on the aimed square, or the Fire / Add button.
  function confirm() {
    if (sb.aim < 0 || (sb.wpn === 'twin' && sb.aim2 < 0)) return;
    var q = pickFor(sb.aim);
    if (!sb.st.cfg.salvo) { doTurn([q]); return; }
    if (SB.checkTurn(sb.st, sb.picks.concat([q]))) return;
    sb.picks.push(q); sb.aim = -1; sb.aim2 = -1;
    if (usable(sb.wpn) <= 0) sb.wpn = 'shot';
    var n = SB.perTurn(sb.st), more = n - sb.picks.length;
    renderBattle();
    msg(more ? 'Added, ' + sb.picks.length + ' of ' + n + '. Place ' + more + ' more, or press Fire salvo.' : 'All ' + n + ' placed. Press <b>Fire salvo</b>.');
  }
  function onFire() {
    if (sb.aim >= 0) confirm();
    else if (sb.st.cfg.salvo && sb.picks.length) doTurn(sb.picks.slice());
  }
})();
