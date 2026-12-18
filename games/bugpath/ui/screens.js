// Bug Path UI, part 4 of 5: the screens. The sheet under the board (build cards, the quarter picker, a tower's
// upgrade / fork pick / sell), the HUD and toast, world select, the tower tree, the loadout, setMode, and the
// next-wave list on the board.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var sheetEl = UI.sheetEl, saveRun = UI.saveRun, startBtn = UI.startBtn, startL = UI.startL, speedBtn = UI.speedBtn, nextEl = UI.nextEl, live = UI.live, toastEl = UI.toastEl, mapsEl = UI.mapsEl, LOCK_ICON = UI.LOCK_ICON, pnText = UI.pnText, write = UI.write, goBtn = UI.goBtn, pauseBtn = UI.pauseBtn, PLAY_ICON = UI.PLAY_ICON, PAUSE_ICON = UI.PAUSE_ICON, panel = UI.panel, againBtn = UI.againBtn, pnTitle = UI.pnTitle, drawTower = UI.drawTower, draw = UI.draw;
  UI.forkSay = forkSay; UI.hud = hud; UI.refresh = refresh; UI.tell = tell; UI.toast = toast; UI.setMode = setMode;

  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };

  var TIPS = UI.TIPS = {
    mite: 'Mites are fast.', beetle: 'Beetles have shells: Pins do nothing to them.', moth: 'Moths fly: only Pins and Lamps hit them.',
    shade: 'Shades hide: only a Lamp, or a level 3 Pin, sees them.', roach: 'Roaches split into 2 Ants.',
    grub: 'Grubs split into a Roach.', nurse: 'Nurse Ants heal bugs near them.', snail: 'Snails are tough, and a Beetle crawls out.',
    queen: 'Boss: the Queen Ant. She drops 6 Ants.', stag: 'Boss: the Stag Beetle. A shell, so no Pins.',
    mother: 'Boss: the Moth Mother. She flies: Pins and Lamps.', hive: 'Final boss: the Hive Queen. She heals.',
    hopper: 'Hoppers jump 2 squares on every 5 s, out of any glue.', leaf: 'Leafcutters carry a leaf: their first 2 hits do nothing.',
    mole: 'Boss: the Mole Cricket. It digs under (nothing hits it), then pops up 3 squares on. Never in the last 4 squares.',
    silver: 'Silverfish are small and fast: they take the short cut, and feel half the glue.', weevil: 'Weevils dig under for 2 s every 6 s: nothing can hit them then.',
    king: 'Boss: the Roach King. He splits into 4 Silverfish.',
    spider: 'Spiders web the nearest tower: it stops for 3 s.', wasp: 'Wasps fly fast and bite 2 lives.',
    smother: 'Boss: the Spider Mother. She webs 2 towers at a time.',
    pill: 'Pill Bugs curl up at half health: for 3 s they have a shell and roll fast. Torches burn them anyway.',
    hfly: 'Horseflies fly, and dash 1 square on when hit. A Fan blows them back.',
    rhino: 'Boss: the Rhino Beetle. A shell; every 8 s it charges and no glue holds it. 2 Pill Bugs crawl out.',
    strider: 'Striders never get wet, and they run fast through the rain.',
    crane: 'Crane Flies fly, but a wet Crane Fly lands: then ground towers hit it. A Rain Barrel wets it.',
    hornet: 'Boss: the Hornet Queen. She flies, calls 2 Wasps every 8 s, and 3 more come out when she dies.'
  };
  var UP_HINT = { pin: ['faster', 'hit 2, sees hidden'], ink: ['bigger blot', 'hit 6'], glue: ['3 bugs, 65%', 'acid hurts'],
    lamp: ['more range', 'slow flyers or speed up towers'], stamp: ['hit 14', 'hits all near'], sprinkler: ['range 2.1, 4 bugs', 'push 0.8, faster'],
    tack: ['hit 2', 'faster, range 1.4'], pepper: ['2 a second', 'bigger cloud, faster'],
    mirror: ['catches further, range 2.5', '+2 jumps a bounce'], trap: ['snaps for 50', 'resets in 2.5 s'],
    torch: ['hit 3, range 1.7', 'Blowtorch or Drip Torch'], fan: ['range 2.3, 4 flyers', 'Big Fan or Bellows'],
    rod: ['hit 8, range 2.9', 'Thunder Rod or Chain Rod'], barrel: ['splash 1.2, wet 5 s', 'Downpour or Cold Water'] };

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square on 7 x 11, 33 on the
  // Garden's 9 x 13, the design's option A)
  function NC() { return UI.s ? UI.s.cols : BP.COLS; }

  // ---- the sheet under the board: what you tapped
  function statLine(st) {
    st = UI.shown(st);
    var a = ['Range ' + st.range];
    if (st.kind === 'bolt') {
      a.push('a bolt: hit ' + st.dmg + ' to one bug, then ' + (st.jumps + ((UI.s.mods && UI.s.mods.rodChain) || 0)) + ' more ' + (st.any ? 'bugs' : 'wet bugs') + ' near it', 'every ' + st.rate + ' s', 'x' + BP.COMBO.wetSpark + ' on wet bugs', 'hits flyers');
      if (st.stun) a.push('stuns ' + st.stun + ' s');
      return a.filter(Boolean).join(' \u00b7 ');
    }
    if (st.kind === 'soak') {
      a.push('wets every bug within ' + st.splash + ' for ' + st.wet + ' s', 'every ' + st.rate + ' s', 'no damage', 'flyers too');
      if (st.cold) a.push('wet bugs ' + pc(st.cold) + ' slower for 2 s');
      return a.filter(Boolean).join(' \u00b7 ');
    }
    if (st.kind === 'flame') {
      a.push('fire: hit ' + st.dmg + (st.splash ? ' to the first bug and all within ' + st.splash : ' to one bug'), 'every ' + st.rate + ' s', 'x' + BP.COMBO.oilFire + ' on oiled bugs', 'x\u00bd on wet bugs', 'ground only', 'gets past shells');
      if (st.drip) a.push('oils each bug it hits ' + BP.STATUS.oil + ' s');
      if (st.bel) a.push('a Bellows near: hotter and longer');
      return a.filter(Boolean).join(' \u00b7 ');
    }
    if (st.kind === 'blow') {
      if (!st.push) return a.concat(['no push', 'Torches within ' + st.bellows + ' hit x' + st.bellowsX + ', +' + st.bellowsR + ' range']).join(' \u00b7 ');
      return a.concat(['blows ' + st.multi + ' flyers back ' + st.push, 'every ' + st.rate + ' s', 'no damage', 'flyers only', BP.PUSH_MAX + ' pushes a bug']).join(' \u00b7 ');
    }
    if (st.kind === 'push') a.push('wets bugs ' + BP.STATUS.sprWet + ' s: sparks hit them x' + BP.COMBO.wetSpark);
    if (st.kind === 'push' && st.flood) a.push('soaks ' + st.multi + ' ground bugs: ' + pc(st.flood) + ' slower for 2 s', 'every ' + st.rate + ' s', 'no damage', 'no push');
    else if (st.kind === 'push') a.push('pushes ' + st.multi + ' bugs back ' + st.push, 'every ' + st.rate + ' s', 'no damage', 'ground only', BP.PUSH_MAX + ' pushes a bug');
    else if (st.kind === 'mirror') a.push('bounces Lamp sparks that end within ' + st.reach, st.focus ? 'a bounced spark hits 1 bug for ' + st.focus + 'x' : 'a fresh chain at full power', 'no shot of its own');
    else if (st.kind === 'trap') a.push('snaps the first ground bug on its square for ' + st.dmg, st.hold ? 'holds it ' + st.hold + ' s' : '', 'resets in ' + st.rate + ' s', 'on the road');
    else if (st.kind === 'cloud') a.push('a cloud ' + st.cloud + ' wide for ' + st.last + ' s', st.dps + ' a second', '+' + BP.COMBO.gluePep + ' on glued bugs', 'every ' + st.rate + ' s', 'stops healing', 'ground only');
    else if (st.kind === 'glue') a.push('slows ' + pc(st.slow), st.multi + ' bugs', st.freeze ? 'stops a bug ' + st.freeze + ' s' : '', st.acid ? 'acid ' + st.acid + '/s' : 'no damage', 'glued bugs take +' + BP.COMBO.gluePep + '/s in pepper');
    else a.push('hit ' + st.dmg + (st.shots ? ' to ' + st.shots + ' bugs' : st.splash ? ' to all near' : st.chain ? ', jumps to ' + st.chain : ''), 'every ' + st.rate + ' s');
    if (st.pool) a.push('the blot stays ' + st.poolT + ' s: ' + pc(st.pool) + ' slower');
    if (st.airX) a.push('x' + st.airX + ' on flyers');
    if (st.lure) a.push('flyers in its light ' + pc(st.lure) + ' slower');
    if (st.glow) a.push('towers in its light fire ' + pc(st.glow) + ' faster');
    if (st.kind === 'spark') a.push('half on big bugs', 'x' + BP.COMBO.wetSpark + ' on wet bugs');
    if (st.kind === 'blast') a.push('inks bugs ' + BP.STATUS.ink + ' s: Stamps hit inked shells x' + BP.COMBO.inkStamp);
    if (st.kind === 'crush') a.push('x' + BP.BIG_X.crush + ' on big bugs', 'x' + BP.COMBO.inkStamp + ' on inked shells');
    if (st.warm) a.push('in a Warm Glow: ' + pc(st.warm) + ' faster');
    if (st.bossX) a.push('+' + pc(st.bossX) + ' on bosses');
    if (st.dark) a.push('in the dark: -30% range, no sight of hidden bugs');
    if (st.kind === 'push' || st.kind === 'cloud' || st.kind === 'mirror' || st.kind === 'trap') return a.filter(Boolean).join(' · ');
    if (st.small) a.push('small: fits a quarter');
    if (st.air) a.push('hits flyers'); else a.push('not flyers');
    if (st.see) a.push('sees hidden');
    if (st.kind === 'point') a.push(st.pierce ? 'goes through shells' : 'shells block it');
    return a.filter(Boolean).join(' · ');
  }
  function pc(f) { return Math.round(f * 100) + '%'; }
  // A fork side in a few words, read from its numbers in this run (a tower as it would be with that side).
  function forkSay(t, side) {
    var st = UI.shown(BP.stats({ k: t.k, lvl: 2, fork: side, mods: t.mods })), k = t.k, a = side === 'a';
    if (k === 'pin') return a ? 'Hit ' + st.dmg + ' every ' + st.rate + ' s, x' + st.airX + ' on flyers. Range ' + st.range + ', sees hidden. Shells block it.'
      : st.shots + ' needles at ' + st.shots + ' bugs, hit ' + st.dmg + ' each, every ' + st.rate + ' s. Range ' + st.range + ', sees hidden.';
    if (k === 'ink') return a ? 'Hit ' + st.dmg + ' to all near, every ' + st.rate + ' s.' : 'Hit ' + st.dmg + '. The blot stays ' + st.poolT + ' s as a pool: ground bugs in it ' + pc(st.pool) + ' slower.';
    if (k === 'glue') return a ? 'Stuck bugs take ' + st.acid + ' a second.' : 'Each blob stops the bug ' + st.freeze + ' s' + (t.mods && t.mods.glueBoss ? '' : ', bosses half') + '. Sticks ' + st.slowT + ' s.';
    if (k === 'lamp') return a ? 'Flyers in its light fly ' + pc(st.lure) + ' slower. Sparks hit flyers first. Hit ' + st.dmg + '.' : 'Towers in its light fire ' + pc(st.glow) + ' faster (the best glow counts, they do not add up). Any tower hits hidden bugs in its light.';
    if (k === 'stamp') return a ? 'Hits all within ' + st.splash + ', every ' + st.rate + ' s.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s, +' + pc(st.bossX) + ' on bosses.';
    if (k === 'sprinkler') return a ? 'Pushes ' + st.push + ' back, every ' + st.rate + ' s.' : 'No push. Soaks up to ' + st.multi + ' ground bugs: ' + pc(st.flood) + ' slower for 2 s.';
    if (k === 'tack') return a ? 'Every ' + st.rate + ' s, range ' + st.range + '.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s, range ' + st.range + '. Goes through shells.';
    if (k === 'pepper') return a ? 'A cloud ' + st.cloud + ' wide, every ' + st.rate + ' s.' : 'A small cloud ' + st.cloud + ' wide, ' + st.dps + ' a second.';
    if (k === 'mirror') return a ? 'A bounced spark jumps ' + st.bonus + ' more.' : 'A bounced spark hits 1 bug for ' + st.focus + 'x.';
    if (k === 'rod') return a ? 'Hit ' + st.dmg + ' every ' + st.rate + ' s, stuns ' + st.stun + ' s.' : 'Hit ' + st.dmg + ', jumps to ' + st.jumps + ' bugs near, wet or not.';
    if (k === 'barrel') return a ? 'Every ' + st.rate + ' s, splash ' + st.splash + '.' : 'Wet bugs in the splash ' + pc(st.cold) + ' slower for 2 s.';
    if (k === 'torch') return a ? 'Hit ' + st.dmg + ' to one bug every ' + st.rate + ' s.' : 'Hit ' + st.dmg + ' to all within ' + st.splash + '. Each hit oils the bug ' + BP.STATUS.oil + ' s: the next fire does x' + BP.COMBO.oilFire + '.';
    if (k === 'fan') return a ? 'Blows flyers ' + st.push + ' back, every ' + st.rate + ' s.' : 'No push. Torches within ' + st.bellows + ' hit x' + st.bellowsX + ' with +' + st.bellowsR + ' range.';
    return a ? 'Resets in ' + st.rate + ' s.' : 'Hit ' + st.dmg + ', holds the bug ' + st.hold + ' s, resets in ' + st.rate + ' s.';
  }
  function say(t) { sheetEl.innerHTML = t ? '<p class="say">' + t + '</p>' : ''; }
  function sheet() {
    sheetEl.classList.toggle('top', !!(UI.compact && UI.sel && UI.sel.r != null && UI.sel.r >= 5));
    if (UI.mode !== 'play') { say(''); return; }
    if (!UI.sel) { say((UI.compact ? '' : 'Tap an empty square to build. Tap a tower to upgrade or sell it.')); return; }
    if (UI.sel.path && UI.sel.road) {
      var rk = UI.s.kit.filter(function (k) { return BP.TOWERS[k].road; });
      sheetEl.innerHTML = '<p class="say">A road square: only a Snap Trap goes here.</p><div class="picks" style="--n:' + rk.length + '">' + rk.map(function (k) {
        var T = BP.TOWERS[k], c = BP.costOf(UI.s, k);
        return '<button class="btn pick" type="button" data-k="' + k + '"' + (UI.s.gold < c ? ' disabled' : '') + ' aria-label="Build ' + T.name + ', ' + c + ' gold"><canvas width="60" height="60" data-icon="' + k + '"></canvas><span class="nm">' + T.name + '</span><span class="cost">' + c + '</span></button>';
      }).join('') + '</div>';
      sheetEl.querySelectorAll('canvas[data-icon]').forEach(function (c) { var g = c.getContext('2d'); g.scale(2, 2); drawTower(g, c.dataset.icon, 15, 15, 28, 0); });
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.onclick = function () { buyRoad(b.dataset.k); }; });
      return;
    }
    if (UI.sel.path) { say(UI.sel.wet ? 'A puddle on the path: bugs walk 30% slower here and get Wet.' : 'Bugs walk here. Build on the ' + (BP.worldOf(UI.s.map).id === 2 ? 'grass.' : BP.worldOf(UI.s.map).id === 3 ? 'floor tiles.' : 'white squares.')); return; }
    if (UI.sel.pond) { say('A puddle: no building on water.'); return; }
    if (UI.sel.split) {
      var qs = [0, 1, 2, 3].map(function (q) {
        var lane = !!UI.s.laneQ[UI.sel.c + ',' + UI.sel.r + ',' + q], t = BP.towerAt(UI.s, UI.sel.c, UI.sel.r, q);
        return '<button class="btn quarter' + (lane ? ' lane' : t ? ' has' : '') + '" type="button" data-q="' + q + '"' + (lane ? ' disabled' : '') +
          ' aria-label="Quarter ' + (q + 1) + ': ' + UI.quarterSay(UI.sel.c, UI.sel.r, q) + '">' + (lane ? 'path<small>no build</small>' : t ? BP.TOWERS[t.k].name : 'free') + '</button>';
      }).join('');
      sheetEl.innerHTML = '<div class="qsheet"><div class="quarters" role="group" aria-label="The 4 quarters of this square">' + qs + '</div>' +
        '<p class="say"><b>Split square:</b> tap a free quarter, then a small tower (' + UI.s.kit.filter(function (k) { return BP.TOWERS[k].small; }).map(function (k) { return BP.TOWERS[k].name; }).join(', ') + '). Big towers need a whole square.</p></div>';
      sheetEl.querySelectorAll('.quarter').forEach(function (b) { b.onclick = function () { UI.pickQuarter(UI.sel.c, UI.sel.r, +b.dataset.q); }; });
      return;
    }
    if (UI.sel.tile) {
      var kit = UI.sel.q != null ? UI.s.kit.filter(function (k) { return BP.TOWERS[k].small; }) : UI.s.kit;
      if (!kit.length) { say('Only small towers fit a quarter, and none is in your loadout.'); return; }
      sheetEl.innerHTML = '<div class="picks" style="--n:' + (kit.length > 5 ? 3 : kit.length) + '">' + kit.map(function (k) {
        var T = BP.TOWERS[k], c = BP.costOf(UI.s, k);
        return '<button class="btn pick" type="button" data-k="' + k + '"' + (UI.s.gold < c ? ' disabled' : '') +
          ' aria-label="Build ' + T.name + ', ' + c + ' gold"><canvas width="60" height="60" data-icon="' + k + '"></canvas><span class="nm">' + T.name + '</span><span class="cost">' + c + '</span></button>';
      }).join('') + '</div>';
      sheetEl.querySelectorAll('canvas[data-icon]').forEach(function (c) { var g = c.getContext('2d'); g.scale(2, 2); drawTower(g, c.dataset.icon, 15, 15, 28, 0); });
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.onclick = function () { buy(b.dataset.k); }; });
      return;
    }
    var t = UI.sel.tower, T = BP.TOWERS[t.k], sv = BP.sellValue(t);
    if (t.lvl === 1) {   // the last upgrade: pick a side, A or B (kept: selling is the undo)
      sheetEl.innerHTML = '<div class="tinfo fork"><h3>' + T.name + ' · ' + T.ups[0].name + ' <small>level 2 of 3</small>' + LIB_BTN(t.k) + '</h3>' +
        '<p class="fh">Final upgrade: pick one</p>' + ['a', 'b'].map(function (sd) {
          var F = BP.FORKS[t.k][sd], c = BP.upCost(t, UI.s, sd), txt = forkSay(t, sd);
          return '<button class="btn fcard" type="button" id="fork-' + sd + '" data-side="' + sd + '"' + (UI.s.gold < c ? ' disabled' : '') +
            ' aria-label="' + sd.toUpperCase() + ': ' + F.name + ', ' + c + ' gold. ' + txt + ' Good vs ' + F.vs + '."><b><i>' + sd.toUpperCase() + '</i>' + F.name + '</b>' +
            '<small>' + txt + '</small><span class="vs">vs ' + F.vs + '</span><span class="fc">' + c + ' gold</span></button>';
        }).join('') +
        '<button class="btn" id="sell" type="button" aria-label="Sell for ' + sv + ' gold">Sell<small>+' + sv + ' gold' + (t.fresh ? ', all back' : '') + '</small></button>' +
        '<p class="fnote">You keep your pick. Sell the tower to choose again.</p></div>';
      sheetEl.querySelectorAll('.fcard').forEach(function (b) {
        b.onclick = function () { var sd = b.dataset.side; if (BP.upgrade(UI.s, t, sd)) { tell(BP.FORKS[t.k][sd].name + '. You keep it; sell the tower to choose again.'); saveRun(); refresh(); } };
      });
      $('sell').onclick = function () { var v = BP.sell(UI.s, t); UI.sel = null; tell('Sold for ' + v + ' gold.'); saveRun(); refresh(); };
      libHook(t.k);
      if (!UI.compact && sheetEl.scrollIntoView) sheetEl.scrollIntoView({ block: 'nearest' });   // the 2 cards: keep them on screen
      return;
    }
    var up = t.lvl < 2 ? T.ups[t.lvl] : null, uc = BP.upCost(t, UI.s), F = t.lvl === 2 && BP.FORKS[t.k] ? BP.FORKS[t.k][t.fork] : null;
    sheetEl.innerHTML = '<div class="tinfo"><h3><span>' + T.name + (F ? ' · <i class="fk">' + t.fork.toUpperCase() + '</i>' + F.name : t.lvl ? ' · ' + T.ups[t.lvl - 1].name : '') + '</span> <small>level ' + (t.lvl + 1) + ' of 3</small>' + LIB_BTN(t.k) + '</h3>' +
      '<p class="stat">' + statLine(BP.runStats(UI.s, t)) + '</p>' + aimRow(t) +
      (up ? '<button class="btn primary" id="up" type="button"' + (UI.s.gold < uc ? ' disabled' : '') + ' aria-label="Upgrade to ' + up.name + ', ' + uc + ' gold: ' + UP_HINT[t.k][t.lvl] + '">' + up.name + '<small>' + uc + ' gold · ' + UP_HINT[t.k][t.lvl] + '</small></button>'
          : '<button class="btn" type="button" disabled>Fully upgraded<small>' + (F ? 'sell to choose again' : '&nbsp;') + '</small></button>') +
      '<button class="btn" id="sell" type="button" aria-label="Sell for ' + sv + ' gold">Sell<small>+' + sv + ' gold' + (t.fresh ? ', all back' : '') + '</small></button></div>';
    sheetEl.querySelectorAll('.aimb').forEach(function (b) { b.onclick = function () { BP.setAim(t, b.dataset.aim); tell(T.name + ' shoots ' + AIM_WORD[b.dataset.aim] + ' first.'); saveRun(); refresh(); }; });
    if ($('up')) $('up').onclick = function () { if (BP.upgrade(UI.s, t)) { tell(T.ups[t.lvl - 1].name + '. Next: the final upgrade, pick A or B.'); saveRun(); refresh(); } };
    $('sell').onclick = function () { var v = BP.sell(UI.s, t); UI.sel = null; tell('Sold for ' + v + ' gold.'); saveRun(); refresh(); };
    libHook(t.k);
  }
  // v1.106.0 target modes (elites-routes section 3): 'Shoot first: First | Strongest | Leader' on towers that pick one bug.
  var AIM_WORD = { f: 'the bug nearest its store', s: 'the strongest bug', l: 'Leaders, then Elites,' };
  var AIM_ICON = { f: '<path d="M4 12h12M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    s: '<rect x="3" y="14" width="4" height="7" fill="currentColor"/><rect x="10" y="9" width="4" height="12" fill="currentColor"/><rect x="17" y="3" width="4" height="18" fill="currentColor"/>',
    l: '<path d="M3 19V7l5 5 4-7 4 7 5-5v12z" fill="#c0261f" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/>' };
  function aimRow(t) {
    if (!BP.AIMED[t.k]) return '';
    var on = t.aim || 'f';
    return '<p class="aimh">Shoot first</p><div class="aimrow" role="group" aria-label="Shoot first">' + [['f', 'First'], ['s', 'Strongest'], ['l', 'Leader']].map(function (x) {
      return '<button class="btn aimb" type="button" data-aim="' + x[0] + '" aria-pressed="' + (on === x[0]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + AIM_ICON[x[0]] + '</svg>' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  // v1.102.0: the Library button on the tower sheet opens that tower's card (the run pauses first).
  function LIB_BTN(k) { return window.BugPathLib ? '<button class="btn libt" id="libt" type="button" aria-label="' + BP.TOWERS[k].name + ' in the Library">Library</button>' : ''; }
  function libHook(k) { if ($('libt')) $('libt').onclick = function () { UI.pause(); BugPathLib.open({ tower: k }); }; }
  function buy(k) {
    if (!UI.sel || !UI.sel.tile || UI.mode !== 'play') return;
    var t = BP.build(UI.s, k, UI.sel.c, UI.sel.r, UI.sel.q);
    if (t) { UI.sel = { tower: t, r: t.r }; tell(BP.TOWERS[k].name + ' built.'); saveRun(); }
    refresh();
  }
  function buyRoad(k) {
    if (!UI.sel || !UI.sel.path || UI.mode !== 'play') return;
    var t = BP.build(UI.s, k, UI.sel.c, UI.sel.r);
    if (t) { UI.sel = { tower: t, r: t.r }; tell(BP.TOWERS[k].name + ' built on the road.'); saveRun(); }
    refresh();
  }
  function nextNote() {
    if (!UI.s || UI.s.running || UI.s.over || UI.mode !== 'play') return '';
    var w = UI.s.wave + 1, ks = BP.newKinds(UI.s.map, w), boss = BP.bossOf(UI.s.map, w);
    var parts = BP.MAPS[UI.s.map].waves[w - 1].map(function (g) { return g[1] + ' ' + plural(BP.BUGS[g[0]].name, g[1]); });
    var tips = ks.map(function (k) { return TIPS[k]; }).filter(Boolean);
    if (boss && ks.indexOf(boss) < 0) tips.push(TIPS[boss]);
    var ht = hitTip(BP.MAPS[UI.s.map].waves[w - 1].map(function (g) { return g[0]; }));
    return '<b>Wave ' + w + ':</b> ' + parts.join(', ') + '.' + (tips.length ? ' ' + tips.join(' ') : '') + (ht ? ' ' + ht : '');
  }

  // v1.104.0 the hit table in the next-wave tip: for the first 2 traits the wave has (shells, flyers, hidden, big),
  // your towers, best first: 'Shells: Stamp x1, Ink Pot x1, Pin \u2013.' Read from BP.HITS.
  var TIP_TRAITS = [['shell', function (B) { return B.shell; }], ['fly', function (B) { return B.fly; }], ['hide', function (B) { return B.hide; }], ['big', function (B) { return B.big && !B.boss; }]];
  function hitMark(v) { return v === 0 ? '\u2013' : v === 0.5 ? 'x\u00bd' : 'x' + v; }
  function hitTip(kinds) {
    if (!BP.HITS) return '';
    var kit = (UI.s.kit || BP.ORDER).filter(function (k) { return BP.HITS[k] && BP.TOWERS[k].kind !== 'mirror'; });
    var out = TIP_TRAITS.filter(function (tt) { return kinds.some(function (k) { return tt[1](BP.BUGS[k]); }); }).slice(0, 2).map(function (tt) {
      var t = tt[0], ks = kit.slice().sort(function (a, b) { return BP.HITS[b][t] - BP.HITS[a][t]; });
      var good = ks.filter(function (k) { return BP.HITS[k][t] >= 1; }).slice(0, 2), bad = ks.filter(function (k) { return BP.HITS[k][t] < 1; }).slice(-1);
      return BP.TRAIT_NAME[t] + ': ' + good.concat(bad).map(function (k) { return BP.TOWERS[k].name + ' ' + hitMark(BP.HITS[k][t]); }).join(', ') + '.';
    });
    return out.join(' ');
  }
  UI.hitTip = hitTip;

  // ---- HUD and flow
  UI.shownGold = -1;
  function hud() {
    $('lives').textContent = UI.s ? UI.s.lives : BP.LIVES;
    $('gold').textContent = UI.s ? UI.s.gold : BP.GOLD;
    $('wave').textContent = UI.s ? UI.s.wave + '/' + UI.s.waves : '0/20';
    $('lives-box').classList.toggle('low', !!UI.s && UI.s.lives <= 5);
  }
  function refresh() {
    hud();
    var can = UI.mode === 'play' && UI.s && !UI.s.running && !UI.s.over;
    startBtn.disabled = !can;
    startL.textContent = UI.s && UI.s.over ? (UI.s.won ? 'Stage held' : 'Stage lost') : UI.s && UI.s.running ? 'Wave ' + UI.s.wave + ' coming' : (UI.compact || NC() > 7 ? 'Wave ' : 'Start wave ') + (UI.s ? Math.min(UI.s.wave + 1, UI.s.waves) : 1);
    speedBtn.setAttribute('aria-pressed', UI.speed === 2 ? 'true' : 'false');
    nextEl.innerHTML = nextNote();
    nextList();
    nextEl.hidden = UI.compact;
    UI.shownGold = UI.s ? UI.s.gold : -1;
    sheet();
    draw();
  }
  function tell(t) { live.textContent = UI.tidy(t); }
  function toast(t) {
    toastEl.textContent = UI.tidy(t); clearTimeout(toast.h);
    toast.h = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }

  // ---- the world select (bug-path-2/bp2-world mock): a card a world, its stages as chips with stars,
  // locked worlds 'Coming soon', and the Tower tree button with your Crumbs.
  var STAR = '\u2605';
  function starRow(n) { return '<span class="stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i' + (i < n ? ' class="on"' : '') + '>' + STAR + '</i>'; }).join('') + '</span>'; }
  function stageNote(m) {
    var b = UI.save.best[m], w = BP.worldOf(m), i = w.stages.indexOf(m), n = BP.starsOf(b), W = BP.MAPS[m].waves.length;
    if (!BP.unlocked(UI.save, m)) return 'Win ' + BP.MAPS[w.stages[i - 1]].name + ' to open';
    return b && b.won ? 'Won · ' + n + (n === 1 ? ' star' : ' stars') + ' · best ' + b.lives + ' lives' : b ? 'Best: ' + b.wave + ' of ' + W + ' waves' : BP.MAPS[m].about;
  }
  // v1.102.3: a locked world names the world before it and the stars so far: '10 Desk stars to open · 6/10'.
  function openNote(w) {
    var p = BP.WORLDS[w.id - 2]; if (!p) return '';
    return BP.STARS_TO_OPEN + ' ' + p.name.replace(/^The /, '') + ' stars to open · ' + Math.min(BP.STARS_TO_OPEN, BP.worldStars(UI.save, p)) + '/' + BP.STARS_TO_OPEN;
  }
  UI.openNote = openNote;
  // v1.103.0: the world list is Home (ui/home.js, UI.renderHome).

  // ---- the tower tree: a tab a branch, rows of pick-pairs. Tap a side of an open row to buy it with that
  // side; tap the other side of a bought row to swap (free). Respec: 70% back, after a second tap.
  var treeBr = 'common', respecArm = false;
  function treeView() {
    mapsEl.className = 'maps tree';
    var B = BP.TREE[treeBr], spent = BP.treeSpent(UI.save.tree);
    var tabs = '<div class="ttabs" role="group" aria-label="Branches">' + BP.BRANCHES.map(function (br) {
      var n = BP.TREE[br].rows.filter(function (r, i) { return UI.save.tree[BP.treeKey(br, i)]; }).length;
      var shut = br !== 'common' && BP.owned(UI.save).indexOf(br) < 0;
      return '<button class="btn ttab" type="button" data-br="' + br + '" aria-pressed="' + (br === treeBr) + '"' + (shut ? ' disabled title="Opens with ' + BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name + '"' : '') + '>' + BP.TREE[br].name + '<small>' + (shut ? BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name.replace('The ', '') : n + '/' + BP.TREE[br].rows.length) + '</small></button>';
    }).join('') + '</div>';
    var rows = B.rows.map(function (row, i) {
      var key = BP.treeKey(treeBr, i), got = UI.save.tree[key], prev = i === 0 || !!UI.save.tree[BP.treeKey(treeBr, i - 1)];
      var can = BP.canBuyRow(UI.save, treeBr, i), cost = BP.ROW_COST[i];
      var state = got ? 'bought' : !prev ? 'opens after row ' + i : can ? cost + ' crumbs: tap a side' : cost + ' crumbs';
      return '<div class="trow' + (got ? ' got' : '') + '"><p class="th">Row ' + (i + 1) + ' <small>' + state + '</small></p><div class="pair">' +
        row.map(function (box, j) {
          var side = j ? 'b' : 'a', on = got === side, dis = got ? false : !can;
          return '<button class="btn side" type="button" data-row="' + i + '" data-side="' + side + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') +
            ' aria-label="' + box.name + ': ' + box.text + (box.fork ? ', helps ' + box.fork.toUpperCase() + ' ' + BP.FORKS[treeBr][box.fork].name : '') + (on ? ', picked' : got ? ', tap to swap' : can ? ', buy for ' + cost + ' crumbs' : '') + '"><b>' + box.name + (box.fork ? ' <i class="fk" title="Helps the ' + BP.FORKS[treeBr][box.fork].name + ' side">' + box.fork.toUpperCase() + '</i>' : '') + '</b><small>' + UI.tidy(box.text) + '</small></button>';
        }).join('') + '</div></div>';
    }).join('');
    mapsEl.innerHTML = tabs + rows + '<button class="btn" id="respec" type="button"' + (spent ? '' : ' disabled') + '>' +
      (respecArm ? 'Tap again: ' + Math.floor(spent * BP.RESPEC) + ' crumbs back' : 'Respec · 70% back') + '</button>';
    pnText.textContent = UI.save.crumbs + ' crumbs. Each box helps one tower. Swap sides free between runs; a run keeps the tree it began with.';
    mapsEl.querySelectorAll('.ttab').forEach(function (b) { b.onclick = function () { treeBr = b.dataset.br; respecArm = false; treeView(); }; });
    mapsEl.querySelectorAll('.side').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.row, sd = b.dataset.side, box = BP.TREE[treeBr].rows[i][sd === 'a' ? 0 : 1];
        if (UI.save.tree[BP.treeKey(treeBr, i)]) { BP.pickSide(UI.save, treeBr, i, sd); tell(box.name + ' picked.'); }
        else if (BP.buyRow(UI.save, treeBr, i, sd)) tell(box.name + ' bought. ' + UI.save.crumbs + ' crumbs left.');
        respecArm = false; write(); treeView();
        var f = mapsEl.querySelector('.side[data-row="' + i + '"][data-side="' + sd + '"]'); if (f) f.focus({ preventScroll: true });
      };
    });
    $('respec').onclick = function () {
      if (!respecArm) { respecArm = true; treeView(); $('respec').focus({ preventScroll: true }); return; }
      var back = BP.respec(UI.save); respecArm = false; write(); tell('Tree cleared: ' + back + ' crumbs back.'); treeView();
    };
  }

  // ---- the loadout: with more than 6 towers you take 6 into a stage. The world's required towers
  // (BP.REQUIRED) sit first with a pin and cannot be taken off; you pick the rest.
  UI.kitFor = 0; UI.kitPick = [];
  function kitView() {
    mapsEl.className = 'maps kit';
    var own = BP.owned(UI.save), req = BP.required(BP.worldOf(UI.kitFor).id, own), free = BP.KIT - req.length;
    var btn = function (k) {
      var r = req.indexOf(k) >= 0;
      return '<button class="btn kitb' + (r ? ' req' : '') + '" type="button" data-k="' + k + '" aria-pressed="' + (r || UI.kitPick.indexOf(k) >= 0) + '"' +
        (r ? ' aria-disabled="true" aria-label="' + BP.TOWERS[k].name + ': must come"' : '') + '>' + BP.TOWERS[k].name + (r ? '<span class="pinr" aria-hidden="true"></span>' : '') + '</button>';
    };
    var picked = UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }).length;
    mapsEl.innerHTML = (req.length ? '<p class="kith">Must take <small>this world\u2019s towers</small></p><div class="kitg" role="group" aria-label="Towers that must come">' + req.map(btn).join('') + '</div>' +
      '<p class="kith">Pick ' + free + ' <small>' + picked + ' of ' + free + ' picked</small></p>' : '') +
      '<div class="kitg" role="group" aria-label="Towers to take">' + own.filter(function (k) { return req.indexOf(k) < 0; }).map(btn).join('') + '</div>';
    pnText.textContent = 'Take ' + BP.KIT + ' towers into ' + BP.MAPS[UI.kitFor].name + (req.length ? ', ' + req.length + ' must come: ' + picked + ' of ' + free : ': ' + UI.kitPick.length + ' of ' + BP.KIT) + ' picked.';
    goBtn.disabled = !UI.kitPick.length || UI.kitPick.length > BP.KIT;
    mapsEl.querySelectorAll('.kitb').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k, i = UI.kitPick.indexOf(k);
        if (req.indexOf(k) >= 0) { tell(BP.TOWERS[k].name + ' must come to ' + BP.worldOf(UI.kitFor).name + '.'); return; }
        if (i >= 0) UI.kitPick.splice(i, 1); else if (UI.kitPick.length < BP.KIT) UI.kitPick.push(k);
        kitView();
      };
    });
  }

  function setMode(m, opts) {
    opts = opts || {};
    UI.mode = m;
    var paused = m === 'paused', menu = m === 'pick' || m === 'tree' || m === 'kit';
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = menu || m === 'over';
    panel.hidden = m === 'play' || m === 'pick';
    if (UI.showHome) UI.showHome(m);   // v1.103.0: Home, the tree and the loadout are pages of their own
    panel.classList.toggle('long', menu);
    goBtn.hidden = !(paused || m === 'kit'); againBtn.hidden = !(paused || m === 'over' || m === 'tree' || m === 'kit');
    $('libp').hidden = !paused;   // v1.102.0: the Library from the pause menu
    $('helpp').hidden = !paused;  // v1.103.0: How to play from the pause menu
    goBtn.disabled = false;
    mapsEl.innerHTML = ''; mapsEl.className = 'maps';
    if (m === 'pick') {
      pnTitle.textContent = 'Bug Path';
      pnText.textContent = 'Pick a stage.';
      UI.renderHome(opts);
    } else if (m === 'tree') {
      pnTitle.textContent = 'Tower tree';
      againBtn.textContent = 'Home';
      treeView();
    } else if (m === 'kit') {
      pnTitle.textContent = 'Pick your towers';
      goBtn.textContent = 'Start'; againBtn.textContent = 'Home';
      kitView();
    } else if (paused) {
      pnTitle.textContent = 'Paused';
      pnText.textContent = BP.MAPS[UI.s.map].name + ' · wave ' + UI.s.wave + ' of ' + UI.s.waves + ' · ' + UI.s.lives + ' lives · ' + UI.s.gold + ' gold';
      goBtn.textContent = 'Resume'; againBtn.textContent = 'Home';
    } else if (m === 'over') {
      pnTitle.textContent = UI.s.won ? 'Stage held' : 'The bugs got in';
      var nx = UI.nextStage(UI.s.map), n = BP.starsOf({ won: UI.s.won, lives: UI.s.lives }), cr = opts.crumbs ? ' +' + opts.crumbs + ' crumbs.' : '';
      pnText.textContent = UI.s.won ? 'All ' + UI.s.waves + ' waves held with ' + UI.s.lives + ' lives left: ' + n + (n === 1 ? ' star.' : ' stars.') + cr + (opts.opened && nx ? ' ' + BP.MAPS[nx].name + ' is open.' : '')
        : 'You held ' + Math.max(0, UI.s.wave - 1) + ' of ' + UI.s.waves + ' waves on ' + BP.MAPS[UI.s.map].name + '.' + cr;
      againBtn.textContent = 'Home';
      goBtn.hidden = false;
      goBtn.textContent = UI.s.won ? (nx ? 'Next: ' + BP.MAPS[nx].name : 'Play again') : 'Try again';
    }
    if (m !== 'play') { UI.sel = null; live.textContent = pnTitle.textContent + '. ' + pnText.textContent; }
    refresh();
    if (m === 'pick') { /* Home sets its own focus */ }
    else if (m === 'tree' || m === 'kit') { var t = mapsEl.querySelector('button:not([disabled])'); if (t && !opts.noFocus) t.focus({ preventScroll: true }); }
    else if (m !== 'play' && !opts.noFocus) goBtn.focus({ preventScroll: true });
  }

  // ---- v1.116.0 the next-wave list (design bug-path-2/next-wave, option A): on the board, 70% see-through, a row
  // a bug kind ('12x' + the bug's own drawing). Gates once in the header ('A 12 B 12'). Marks: boss = a yellow crown,
  // Elite = a gold ring with a star + count, Leader = a thick red ring with an L + count, flyer = a small wing.
  // Build time: the whole next wave. During the wave: 55%, smaller, rows count down and drop off. Taps pass through
  // (pointer-events none), but the hide button (24 px, a 44 px tap). Sits bottom left, or the nearest corner or side
  // whose box holds no gate or store (Slate Cross: left middle). Rows come from BP.waveList.
  var NW_SVG = {
    wing: '<path d="M12 12c-3-5-8-6-9-3s4 5 9 3zm0 0c3-5 8-6 9-3s-4 5-9 3z" fill="#fff" stroke="#24548a" stroke-width="2" stroke-linejoin="round"/>',
    crown: '<path d="M3 18h18l-1.5-10-5 4L12 4l-2.5 8-5-4z" fill="#f2c230" stroke="#111" stroke-width="2" stroke-linejoin="round"/>',
    star: '<path d="M12 3l2.6 6 6.4.6-4.9 4.2 1.5 6.3L12 16.8 6.4 20.1l1.5-6.3L3 9.6 9.4 9z" fill="#e0a800" stroke="#5a3d00" stroke-width="1.6" stroke-linejoin="round"/>',
    down: '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    up: '<path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  // 'Crane Fly' -> 'Crane Flies', 'Silverfish' stays, 'Roach' -> 'Roaches'.
  function plural(nm, n) { return n === 1 || /s$|fish$/.test(nm) ? nm : /[^aeiou]y$/.test(nm) ? nm.slice(0, -1) + 'ies' : /(ch|sh|x)$/.test(nm) ? nm + 'es' : nm + 's'; }
  UI.plural = plural;
  function rowSay(r) {
    var B = BP.BUGS[r.k], a = (B.boss ? 'Boss: ' : '') + r.n + ' ' + plural(B.name, r.n);
    if (r.fly) a += ', flying';
    if (r.e) a += ', ' + r.e + (r.e === 1 ? ' Elite' : ' Elites');
    if (r.l) a += ', ' + r.l + (r.l === 1 ? ' Leader' : ' Leaders');
    return a;
  }
  function listSay(L) {
    return (L.live ? 'Wave ' + L.w + ', still to come: ' : 'Next wave ' + L.w + ': ') + L.n + ' bugs' +
      (L.gates.length ? ' (' + L.gates.map(function (g) { return g.n + ' at gate ' + g.g; }).join(', ') + ')' : '') + '. ' + L.rows.map(rowSay).join('; ') + '.';
  }
  function nwRow(r) {
    return '<div class="nw-row" role="listitem" data-k="' + r.k + '" data-n="' + r.n + '" data-e="' + r.e + '" data-l="' + r.l + '" aria-label="' + rowSay(r) + '">' +
      '<span class="n">' + r.n + 'x</span>' + (r.boss ? '<svg class="nw-cr" viewBox="0 0 24 24" aria-hidden="true">' + NW_SVG.crown + '</svg>' : '') +
      '<span class="nw-ic"><canvas data-k="' + r.k + '" width="60" height="60"></canvas>' + (r.fly ? '<svg class="wg" viewBox="0 0 24 24" aria-hidden="true">' + NW_SVG.wing + '</svg>' : '') + '</span>' +
      (r.e ? '<span class="nw-t e"><i><svg viewBox="0 0 24 24">' + NW_SVG.star + '</svg></i>' + r.e + '</span>' : '') +
      (r.l ? '<span class="nw-t l"><i>L</i>' + r.l + '</span>' : '') + '</div>';
  }
  // The places to try, nearest to bottom left first: [left or right, top / middle / bottom].
  var SPOTS = [['l', 'b'], ['r', 'b'], ['l', 'm'], ['r', 'm'], ['l', 't'], ['r', 't']];
  function spotOf(s, wT, hT) {
    var ends = [];
    s.paths.forEach(function (p) { [0, p.len].forEach(function (d) { var q = BP.posAt(p, d); ends.push([Math.max(0, Math.min(s.cols - 1, Math.floor(q[0]))), Math.max(0, Math.min(s.rows - 1, Math.floor(q[1])))]); }); });
    for (var i = 0; i < SPOTS.length; i++) {
      var sp = SPOTS[i], x0 = sp[0] === 'l' ? 0 : s.cols - wT, y0 = sp[1] === 'b' ? s.rows - hT : sp[1] === 't' ? 0 : (s.rows - hT) / 2;
      if (!ends.some(function (e) { return e[0] + 1 > x0 && e[0] < x0 + wT && e[1] + 1 > y0 && e[1] < y0 + hT; })) return sp;
    }
    return SPOTS[0];
  }
  UI.nwSpot = spotOf;
  var nwEl = null, nwKey = '', nwPrev = {};
  UI.nwMin = false;
  function nextList() {
    var s = UI.s, on = UI.mode === 'play' && s && !s.over && (s.running || s.wave < s.waves);
    var L = on ? BP.waveList(s) : null;
    if (L && !L.rows.length) L = null;
    if (!nwEl) {
      nwEl = document.createElement('div'); nwEl.id = 'nwl'; nwEl.className = 'nwl'; nwEl.setAttribute('role', 'list'); nwEl.hidden = true;
      $('wrap').appendChild(nwEl);
    }
    if (!L) { if (nwKey) { nwEl.hidden = true; nwEl.innerHTML = ''; nwKey = ''; nwPrev = {}; } return; }
    var key = L.live + ':' + L.w + ':' + UI.nwMin + ':' + JSON.stringify(L.rows) + JSON.stringify(L.gates);
    if (key === nwKey) return;
    var fresh = !nwKey || nwKey.split(':')[0] !== String(L.live) || nwKey.split(':')[1] !== String(L.w);
    nwKey = key;
    nwEl.hidden = false;
    nwEl.classList.toggle('live', L.live);
    nwEl.classList.toggle('min', UI.nwMin);
    nwEl.setAttribute('aria-label', listSay(L));
    nwEl.innerHTML = '<div class="nw-hd"><b>' + (L.gates.length ? L.gates.map(function (g) { return '<i class="nw-g">' + g.g + '</i>' + g.n; }).join(' ') : L.n) +
      '</b><button class="nw-x" type="button" aria-expanded="' + !UI.nwMin + '" aria-label="' + (UI.nwMin ? 'Show' : 'Hide') + ' the next wave list"><span class="bx"><svg viewBox="0 0 24 24" aria-hidden="true">' + (UI.nwMin ? NW_SVG.up : NW_SVG.down) + '</svg></span></button></div>' +
      L.rows.map(nwRow).join('');
    nwEl.querySelector('.nw-x').onclick = function () { UI.nwMin = !UI.nwMin; nextList(); };
    nwEl.querySelectorAll('canvas[data-k]').forEach(function (c) { if (window.BugPathLib && BugPathLib.icon) BugPathLib.icon(c, 'bug', c.dataset.k); });
    // a row whose count went down flashes once (no flash under reduced motion: the CSS turns it off)
    if (!fresh) nwEl.querySelectorAll('.nw-row').forEach(function (el) { if (nwPrev[el.dataset.k] > +el.dataset.n) el.classList.add('drop'); });
    nwPrev = {}; L.rows.forEach(function (r) { nwPrev[r.k] = r.n; });
    if (fresh && !L.live) { nwEl.classList.remove('enter'); void nwEl.offsetWidth; nwEl.classList.add('enter'); }
    // the spot: measured at build time, at full size (the live list is smaller and only loses rows, so it still fits)
    if (!L.live) {
      var sp = spotOf(s, nwEl.offsetWidth / UI.tile + 0.15, nwEl.offsetHeight / UI.tile + 0.15);
      nwEl.dataset.spot = sp.join('');
      nwEl.style.top = sp[1] === 'm' ? Math.round(2 + (s.rows * UI.tile - nwEl.offsetHeight) / 2) + 'px' : '';
    }
  }
  UI.nextList = nextList;
})();
