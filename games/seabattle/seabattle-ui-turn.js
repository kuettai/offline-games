// Sea Battle screens, part 4 of 5: a turn: the shot, what it did, the pass, effects, resign and a new game.
(function () {
  'use strict';
  var priv = window.SeaBattleUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var sb = priv.st;
  var $ = priv.$, P = priv.P, PASS_MS = priv.PASS_MS, SB = priv.SB, SUNK_MS = priv.SUNK_MS, WIN_MS = priv.WIN_MS,
      col = priv.col, cssVar = priv.cssVar, inProgress = priv.inProgress, msg = priv.msg, nm = priv.nm,
      readSet = priv.readSet, renderBattle = priv.renderBattle, row = priv.row, save = priv.save,
      scanShort = priv.scanShort, shipName = priv.shipName, showChooser = priv.showChooser, size = priv.size,
      sunkLabel = priv.sunkLabel, wName = priv.wName;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  function hideCover() { return priv.hideCover.apply(this, arguments); }   // in a later part
  function showCover() { return priv.showCover.apply(this, arguments); }   // in a later part
  function showOver() { return priv.showOver.apply(this, arguments); }   // in a later part
  priv.coverLine = coverLine; priv.doTurn = doTurn; priv.incoming = incoming; priv.newGame = newGame;
  priv.onNew = onNew; priv.onResign = onResign; priv.passNow = passNow;
  function doTurn(list) {
    var r = SB.turn(sb.st, list);
    if (!r) return;
    sb.aim = -1; sb.aim2 = -1; sb.picks = [];
    if (!SB.left(sb.st, sb.viewer, sb.wpn)) sb.wpn = 'shot';
    save();
    var d = describe(r.acts);
    if (r.win) {
      sb.passing = true;
      renderBattle(true);
      $('pass').hidden = true;
      msg(d.html + ' The whole fleet is down.', 'hit');
      effects(r, true);
      finishSoon();
      return;
    }
    if (r.again) {
      renderBattle();
      msg(d.html + (sb.st.cfg.pity ? ' Pity: one more shot.' : ' Shoot again.'), d.hit ? 'hit' : '');
      effects(r);
      return;
    }
    sb.passing = true;
    renderBattle(true);
    msg(d.html, d.hit ? 'hit' : '');
    effects(r);
    clearTimeout(sb.passTimer);
    sb.passTimer = setTimeout(passNow, d.sunk.length ? SUNK_MS : PASS_MS);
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
      if (sb.INFO[a.w]) scans.push(a);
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
    else if (sb.RUN[a.w]) {
      var end = a.cells[a.cells.length - 1], met = (a.defs || []).filter(function (x) { return x.how !== 'shot'; }).length;
      h = wName(a.w) + ', row ' + row(a.at) + ': ' + (hits ? '<b>' + (sunk.length ? sunkLabel(sunk[0]) : 'Hit') + '</b> at ' + nm(end) + '.'
        : met || a.defs ? '<b>Miss</b>.' : '<b>Miss</b>. It crossed the whole row.') + defMine(a);
    } else if (a.w === 'dive' && a.to != null) {
      h = 'Dive bomb at ' + nm(a.at) + ' swerved to ' + nm(a.to) + ': <b>' + (sunk.length ? sunkLabel(sunk[0]) : 'Hit') + '</b>.';
    } else if (a.w === 'sub') {
      h = 'Sub strike from ' + nm(SB.area(sb.st.cfg, 'sub', a.at)[0]) + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') + defMine(a);
    } else h = wName(a.w) + ' at ' + nm(a.at) + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') + defMine(a);
    if (acts.length === 1 && (a.w === 'shot' || a.w === 'twin' || (a.w === 'dive' && a.to != null))) h += defMine(a);
    return { html: h, hit: hits > 0, sunk: sunk };
  }
  // What the other player is told when their turn starts.
  // A turn with several actions (Hit = shoot again, Pity) is told action by action.
  function incoming(l) {
    var by = P(l.p), hits = 0, miss = 0, sunk = [];
    l.acts.forEach(function (x) { if (!sb.INFO[x.w]) { hits += x.hits; miss += x.cells.length - x.hits; } sunk = sunk.concat(x.sunk); });
    if (l.acts.length > 1 && sb.st.cfg.salvo) return by + ' fired a salvo of ' + l.acts.length + ': <b>' + tally(hits, miss) + '</b>.' + (sunk.length ? ' ' + sunkText(sunk) + '.' : '') +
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
    if (sb.RUN[a.w]) return by + ' sent a' + (a.w === 'torpedo' ? ' Torpedo' : ' Torpedo bomber') + ' along row ' + row(a.at) + ': <b>' + (a.hits ? 'Hit' : 'Miss') + '</b>.' + s;
    if (a.w === 'dive' && a.to != null) return by + ' sent a Dive bomb at ' + nm(a.at) + '. It swerved to ' + nm(a.to) + ': <b>Hit</b>.' + s;
    if (a.w === 'twin') return by + ' fired a Twin shot at ' + nm(a.at) + ' and ' + nm(a.at2) + ': <b>' + t + '</b>.' + s;
    return by + ' used the ' + wName(a.w) + ' at ' + nm(a.at) + ': <b>' + t + '</b>.' + s;
  }
  // The cover's line: where, never what was hit.
  function coverLine(l) {
    if (!l) return '';
    var by = P(l.p), a = l.acts[0];
    if (l.acts.length > 1 && sb.st.cfg.salvo) return by + ' fired a salvo of ' + l.acts.length + '.';
    if (l.acts.length > 1) return by + ' took ' + l.acts.length + ' shots: ' + l.acts.map(function (x) { return x.w === 'shot' ? nm(x.at) : 'the ' + wName(x.w); }).join(', ') + '.';
    if (a.w === 'shot') return by + ' fired at ' + nm(a.at) + '.';
    return by + ' used the ' + wName(a.w) + '.';
  }
  function passNow() {
    clearTimeout(sb.passTimer);
    if (!sb.passing) return;
    sb.passing = false;
    showCover(sb.st.turn, 'pass', coverLine(sb.st.last));
  }
  // Effects only, after the turn is made, saved and drawn. Each under 1 s; FX skips them all
  // when Effects is off, and keeps only colour cues (no movement) with reduced motion.
  function effects(r, win) {
    var FX = window.FX;
    if (!FX || !FX.on() || !sb.targetSea) return;
    var sea0 = sb.targetSea, g = sea0.querySelector('.grid'), pencil = cssVar('--pencil'), spot = cssVar('--spot'), n = size(), o = 1 - sb.viewer;
    var el = function (i) { return sea0.querySelector('.cell[data-i="' + i + '"]'); };
    var anyHit = false, sunk = [];
    r.acts.forEach(function (a, k) {
      if (a.hits) anyHit = true;
      sunk = sunk.concat(a.sunk);
      setTimeout(function () {
        if (sb.targetSea !== sea0) return;
        defFx(a, el);
        if (a.nul) return;
        if (sb.INFO[a.w] && a.w !== 'radar') {
          // Sonar and Scout: a sweep along the line, then the result pops.
          FX.sweep(a.cells.map(el).filter(Boolean), pencil);
          var at0 = el(a.at);
          setTimeout(function () { if (at0 && sb.targetSea === sea0) FX.pop(at0.querySelector('.scan-n') || at0, 0.3); }, 300);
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
          setTimeout(function () { if (mid && sb.targetSea === sea0) FX.pop(mid.querySelector('.scan-n') || mid, 0.3); }, 260);
          return;
        }
        var els = a.cells.map(el).filter(Boolean), step = sb.RUN[a.w] || a.w === 'sub' ? 28 : 0;
        if (sb.RUN[a.w] || a.w === 'air' || a.w === 'sub') FX.sweep(els, pencil);       // the trail
        if (a.w === 'cross' || a.w === 'xbomb' || a.w === 'depth' || a.w === 'bomber') FX.burst(el(a.at), 12, 0.9);   // the blast
        if (a.w === 'atomic') { FX.burst(el(a.at), 26, 1.5); FX.glow(el(a.at), spot, 600); }
        if (a.w === 'gun' && els[0]) FX.burst(els[0], 12, 0.9);
        els.forEach(function (e, j) {
          setTimeout(function () {
            if (sb.targetSea !== sea0) return;
            if (e.classList.contains('hit')) { FX.pop(e, 0.14); FX.burst(e, 9, 0.6); }
            else { FX.pop(e, 0.08); FX.glow(e, pencil, 380); }                // the splash
          }, j * step);
        });
      }, k * 150);
    });
    if (anyHit) FX.vibrate(sunk.length ? 25 : 12);
    if (!sunk.length) return;
    setTimeout(function () {
      if (sb.targetSea !== sea0) return;
      sunk.forEach(function (id) {
        var s = (sb.st.fleets[o] || []).filter(function (x) { return x.id === id; })[0];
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
    setTimeout(function () { sb.passing = false; finish(); showOver(true); }, WIN_MS);
  }
  function onResign() {
    var p = sb.viewer, o = 1 - p;
    if (!window.confirm(P(p) + ': resign this game? ' + P(o) + ' wins.')) return;
    SB.resign(sb.st, p);
    finish();
    showOver(true);
  }
  function onNew() {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    newGame();
  }
  function newGame() {
    clearTimeout(sb.passTimer); sb.passing = false;
    sb.st = SB.create(readSet()); sb.draft = []; sb.ddraft = []; sb.sel = null; sb.vert = false; sb.rec = false;
    save();
    hideCover();
    showChooser();
  }

})();
