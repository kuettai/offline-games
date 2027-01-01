// Bug Path UI, part 5 of 5: the game flow (begin, start, pause, a wave held, a run over), the frame loop (fixed
// step, 1x, 2x or 3x), taps and keys, the start, the Library hook (window.BugPathArt) and the test hooks (BugPath.ui).
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var C = UI.C, record = UI.record, write = UI.write, saveRun = UI.saveRun, cv = UI.cv, saveSet = UI.saveSet, startBtn = UI.startBtn, speedBtn = UI.speedBtn, pauseBtn = UI.pauseBtn, goBtn = UI.goBtn, againBtn = UI.againBtn, readSaved = UI.readSaved, STILL = UI.STILL, DRAW = UI.DRAW, fxTick = UI.fxTick, harvest = UI.harvest, shk = UI.shk, drawTower = UI.drawTower, drawBug = UI.drawBug, fit = UI.fit, draw = UI.draw, readColors = UI.readColors, TIPS = UI.TIPS, forkSay = UI.forkSay, setMode = UI.setMode, toast = UI.toast, tell = UI.tell, refresh = UI.refresh, hud = UI.hud;
  UI.nextStage = nextStage; UI.hasRun = hasRun; UI.begin = begin; UI.beginChallenge = beginChallenge; UI.pause = pause; UI.quarterSay = quarterSay; UI.pickQuarter = pickQuarter;

  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square on 7 x 11, 33 on the
  // Garden's 9 x 13, the design's option A)
  function NC() { return UI.s ? UI.s.cols : BP.COLS; }
  function NR() { return UI.s ? UI.s.rows : BP.ROWS; }

  // ---- v1.102.0 Library hook (ui/library.js): the game's own drawing on another canvas. scene() swaps
  // ctx, tile, the state (st: { paths, towers }) and the clock for the call only, then puts them back.
  window.BugPathArt = {
    tips: TIPS, still: STILL, reduced: reduced, colors: function () { return C; },
    forkSay: function (k, side) { return forkSay({ k: k, mods: {} }, side); },   // the tower sheet's own fork words (no tree)
    icon: function (g, k, x, y, z, lvl) { drawTower(g, k, x, y, z, lvl); },
    base: function (g, k, x, y, z) { UI.drawBase(g, k, x, y, z); },   // v1.135.0 the Library Bases tab
    place: function (g, kd, x0, y0, z, o) { UI.drawPlace(g, kd, x0, y0, z, o); },   // v1.140.1 the Library Places tab: the board's own squares
    aura: function (g, k, x, y, r, elder, br) { UI.drawAura(g, k, x, y, r, elder, br); }, cloud: function (g, x, y, r, a, dr, rm) { UI.drawCloud(g, x, y, r, a, dr, rm); },   // v1.140.2 the Library combos
    badge: function (g, k, x, y, r) { UI.auraBadge(k, x, y, r, g); }, elder: function (g, x, y, w) { UI.elderCrown(x, y, w, g); }, auraCol: function (k) { return UI.AURA_COL[k]; },   // v1.130.0
    scene: function (g, z, clock, st, fn) {
      var c0 = UI.ctx, t0 = UI.tile, s0 = UI.s, T0 = UI.T; UI.ctx = g; UI.tile = z; UI.s = st; UI.T = clock;
      try { fn({ bug: function (b) { drawBug(b, { burn: 1 }); }, fx: function (type, f, p) { UI.ctx.save(); DRAW[type](f, p); UI.ctx.restore(); } }); }
      finally { UI.ctx = c0; UI.tile = t0; UI.s = s0; UI.T = T0; }
    }
  };
  // The next stage of the same world, or 0.
  function nextStage(m) { var w = BP.worldOf(m), i = w.stages.indexOf(m); return i < 0 ? (UI.extrasAfter ? UI.extrasAfter(m)[0] || 0 : 0) : w.stages[i + 1] || 0; }   // v1.268.0 an extra map: the extra it opens
  function hasRun() { return !!(UI.s && !UI.s.over && UI.save.run); }
  // Leaving a run that was under way: its best still counts, Stats gets a loss, and its Crumbs are paid.
  function abandon() {
    // (v1.140.0 a challenge run left: no best, no Stats, no Crumbs)
    if (UI.s && UI.s.endless) UI.pantryEnd();   // v1.238.0 Pantry Raid: its own record, no best, Stats or Crumbs
    else if (UI.s && !UI.s.over && UI.s.wave > 0 && !UI.s.ch) { BP.noteBest(UI.save, UI.s); record(false); BP.payCrumbs(UI.save, UI.s); }
    UI.save.run = null; write();
  }
  // v1.129.0: once a world's marks are open, every stage there opens the loadout (the marks sit under the towers).
  function begin(m, kit, mk) {
    var PT = m === BP.PANTRY_MAP;   // v1.238.0 Pantry Raid: open by its lock (ui/pantry.js), no marks, a new seed a run
    if (PT ? !(UI.pantryOpen && UI.pantryOpen()) : !BP.unlocked(UI.save, m)) return;
    var own = BP.owned(UI.save), wid = BP.worldOf(m).id, mo = !PT && BP.marksOpen(UI.save, wid);
    if (!kit && (own.length > BP.KIT || mo)) {
      UI.kitFor = m; UI.kitPick = BP.kitOf(own, UI.save.kit, BP.kitWorld(m), BP.bansOf(UI.save, m)); UI.ptFull = null;
      if (PT && UI.kitPick.length > BP.pchKit(UI.ptCh)) { UI.ptFull = UI.kitPick.slice(); UI.kitPick = UI.kitPick.slice(0, BP.pchKit(UI.ptCh)); }   // v1.255.0 One Jar
      UI.mkPick = mo ? (UI.save.mkOn && UI.save.mkOn[wid]) || 0 : 0; setMode('kit'); return;
    }
    mk = mo ? (mk | 0) & 31 : 0;
    if (mo && kit) { UI.save.mkOn = UI.save.mkOn || {}; if (mk) UI.save.mkOn[wid] = mk; else delete UI.save.mkOn[wid]; }
    abandon();
    var bans = BP.bansOf(UI.save, m), k = BP.kitOf(own, kit || UI.save.kit, BP.kitWorld(m), bans);   // v1.143.0 the stage's bans
    if (kit && !(PT && BP.pchKit(UI.ptCh) < BP.KIT)) UI.save.kit = BP.keepBanned(k, UI.save.kit, bans);   // (v1.255.0 a One Jar pick is not kept)
    var grid = UI.s ? UI.s.cols : 0;
    UI.s = BP.newGame(m, { tree: UI.save.tree, kit: k, mk: mk, seed: PT ? UI.pantrySeed() : 0, pch: PT ? UI.ptCh : '', loan: true }); UI.sel = null; UI.cursor = null; UI.acc = 0;
    if (UI.s.cols !== grid) fit();   // a 9 x 13 Garden map after a 7 x 11 Desk map, or back
    saveRun();
    setMode('play');
    var PC = PT && BP.pchOf(UI.ptCh);
    var tip = !PT && BP.MAPS[m].tip && !UI.save.best[m] ? BP.MAPS[m].tip : '';   // v1.268.0 an extra map's tip, on its first play
    toast(PC ? PC.name + ': ' + PC.rule.toLowerCase() + '. Hold ' + PC.goal + ' waves for the jar.' : PT ? 'Pantry Raid. The waves never stop: how far can you go?' : BP.MAPS[m].name + '. ' + (tip || (UI.s.loan ? loanSay(UI.s.loan) : 'Tap a square by the path to build.')), tip || UI.s.loan ? 5000 : 0);
    if (!tip && UI.s.loan) UI.tell(BP.MAPS[m].name + '. ' + loanSay(UI.s.loan));
    if (tip) UI.tell(BP.MAPS[m].name + '. ' + tip);
    UI.firstTip = tip; UI.placeNew(); UI.firstTip = '';   // v1.148.0 floor tips (the tip goes in their card when it shows)
  }
  // v1.140.0 Challenge mode (challenge.js, ui/challenge.js): the set kit, tree off, 180 gold; never saved for Continue.
  function beginChallenge(m) {
    if (!BP.chOpen(UI.save, m)) return;
    abandon();
    var grid = UI.s ? UI.s.cols : 0;
    UI.s = BP.newChallenge(m, UI.save.tree); UI.sel = null;   // combo-balance: the kit towers' own tree rows count
    UI.cursor = null; UI.acc = 0; UI.last = 0; UI.chReset();
    if (UI.s.cols !== grid) fit();
    setMode('play');
    toast(BP.MAPS[m].name + ' challenge: ' + BP.CHALLENGES[m].name + '.'); tell(BP.MAPS[m].name + ' challenge. ' + BP.CHALLENGES[m].name + '. Tap Hint for the first step.');
    UI.placeNew();
  }
  function start() {
    if (UI.mode !== 'play' || !UI.s || UI.s.over) return;
    var early = null;
    if (UI.s.running) {   // review fix 12: call the next wave early (the held wave pays now, + the early gold)
      var heldW = UI.s.wave; early = BP.callEarly(UI.s); if (!early) return;   // (Restart wave still goes back to the last wave started from a break)
      early.w = heldW;
    } else {
      // v1.140.2 Restart wave: the run and the save as Start is pressed (the run save is this point too, for Continue)
      saveRun();
      var snap = { s: BP.cloneRun(UI.s), save: JSON.parse(JSON.stringify(UI.save)) };
      if (!BP.startWave(UI.s)) return;
      snap.run = UI.s; UI.waveSnap = snap;
    }
    UI.placeNewClose(false); UI.bugNewClose();   // v1.148.0; review fix 1
    UI.sel = UI.sel && UI.sel.tower ? UI.sel : null;
    var boss = BP.bossOf(UI.s, UI.s.wave);
    var es = early ? 'Wave ' + early.w + ' held: +' + early.pay + ' gold' + (early.gold ? ', ' + early.gold + ' for calling early' : '') + '. ' : '';
    tell(es + 'Wave ' + UI.s.wave + ' started.' + (boss ? ' ' + BP.BUGS[boss].name + ' is coming.' : ''));
    if (boss) toast(BP.BUGS[boss].name + ' is coming!'); else if (early) toast('Called early: +' + early.pay + ' gold');
    // elites-mid: the first Elite a player meets (no first-time card for bugs): a short toast, once a save (save.el; not for Roof players, who met them there)
    if (!UI.save.el && !UI.save.best[28] && UI.s.queue.some(function (q) { return q.tier; })) { UI.save.el = 1; write(); var et = 'Elites! Gold ring: x' + BP.TIER_HP[2] + ' health, x' + BP.TIER_GOLD[2] + ' gold.'; if (!boss) toast(et); tell(et); }
    if (UI.s.lean && UI.s.wave === UI.s.lean[0]) { var ln = 'From now on, bugs and waves pay ' + Math.round(UI.s.lean[1] * 100) + '% gold.'; if (!boss) toast(ln); tell(ln); }   // v1.148.1 a challenge's lean waves
    refresh();
  }
  // v1.123.0 Restart stage (pause menu): the same stage from wave 1 with the same loadout and the tree as it is now.
  // Bug Path review bug 7: the run left pays like leaving it (abandon): its best counts, Stats gets a loss, and its
  // Crumbs are paid (it paid none before, so Maps then the same stage paid more). Its saved run is cleared.
  var askWave = false;   // v1.140.2 the dialog asks about the wave (Restart wave), not the stage
  function askRestart() {
    if (UI.mode !== 'paused' || !UI.s) return;
    askWave = false; $('restart-h').textContent = 'Restart this stage?';
    $('restart-t').textContent = UI.s.ch ? 'The ' + BP.MAPS[UI.s.map].name + ' challenge starts again at wave 1. It is not a lost try.' : BP.MAPS[UI.s.map].name + ' starts again at wave 1 with the same towers.' + (UI.s.wave > 0 ? ' This run pays ' + BP.crumbsOf(UI.s) + ' crumbs, as leaving does.' : '');
    $('restart').hidden = false; $('restart-keep').focus({ preventScroll: true });
  }
  // v1.140.2 Restart wave (pause menu during a wave, and the loss panel): back to the moment Start was pressed for
  // this wave: the run (towers, bases, gold, lives, marks, the next-wave list) and the save (Crumbs, best, combo
  // banners seen, a challenge's tries and hints) as they were. Not a lost try. Stats keep a loss already shown.
  function waveOk() { var W = UI.waveSnap; return !!(W && UI.s && !UI.s.endless && W.run === UI.s && (UI.s.running || (UI.s.over && !UI.s.won))); }
  UI.waveOk = waveOk;
  function askRestartWave() {
    if ((UI.mode !== 'paused' && UI.mode !== 'over') || !waveOk()) return;
    askWave = true; $('restart-h').textContent = 'Restart this wave?';
    $('restart-t').textContent = 'Wave ' + UI.s.wave + ' starts again as it was when you pressed Start: the same towers, gold and lives.' + (UI.s.ch ? ' It is not a lost try.' : '');
    $('restart').hidden = false; $('restart-keep').focus({ preventScroll: true });
  }
  function restartWave() {
    var W = UI.waveSnap; if (!waveOk()) return;
    UI.s = BP.cloneRun(W.s); W.run = UI.s;
    UI.save = JSON.parse(JSON.stringify(W.save)); write();
    UI.sel = null; UI.cursor = null; UI.acc = 0; UI.last = 0;
    setMode('play');
    toast('Wave ' + (UI.s.wave + 1) + ': back to its start.'); tell('Wave ' + (UI.s.wave + 1) + ' restarted. Press Start when you are ready.');
  }
  function closeRestart(back) { $('restart').hidden = true; if (back) $(askWave ? 'rewavep' : 'restartp').focus({ preventScroll: true }); }
  function restart() {
    if (!UI.s) return;
    if (UI.s.ch) { beginChallenge(UI.s.ch); return; }   // v1.140.0 a challenge starts over as a challenge
    var m = UI.s.map, k = UI.s.kit.slice(), mk = UI.s.mk || 0;
    var cr = 0; if (UI.s.endless) UI.pantryEnd(); else if (UI.s.wave > 0 && !UI.s.over) { BP.noteBest(UI.save, UI.s); record(false); cr = BP.payCrumbs(UI.save, UI.s); }
    UI.s.paid = 1; UI.save.run = null; write();
    UI.s = BP.newGame(m, { tree: UI.save.tree, kit: k, mk: mk, seed: UI.s.endless ? UI.pantrySeed() : 0, pch: UI.s.pch || '', loan: true }); UI.sel = null; UI.cursor = null; UI.acc = 0; UI.last = 0;
    saveRun();
    setMode('play');
    var crS = cr ? ' +' + cr + ' crumbs.' : '';
    toast(BP.MAPS[m].name + ': back to wave 1.' + crS); tell(BP.MAPS[m].name + ' restarted at wave 1.' + crS);
  }
  $('restartp').addEventListener('click', askRestart);
  $('restart-keep').addEventListener('click', function () { closeRestart(true); });
  $('restart-go').addEventListener('click', function () { closeRestart(false); if (askWave) restartWave(); else restart(); });
  $('rewavep').addEventListener('click', askRestartWave);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('restart').hidden) { e.preventDefault(); e.stopPropagation(); closeRestart(true); }
  }, true);
  // v1.295.0 Starter help (gamer review BUG-1): the loaners left, and a first build to try
  function loanSay(n) { return 'Starter help: your first ' + (n === 1 ? 'tower is a free loaner' : n + ' towers are free loaners') + '. Try 2 Pins by a bend.'; }
  function pause() { if (UI.mode === 'play') { setMode('paused'); saveRun(); } }
  function resume() { if (UI.mode === 'paused') { UI.last = 0; setMode('play'); } }
  // Skins L1: the Looks sheet (js/look-row.js 'oglooks') pauses a wave while it is open, and goes on when it closes.
  var lookHeld = false;
  window.addEventListener('oglooks', function (e) { if (e.detail && e.detail.open) { lookHeld = UI.mode === 'play'; pause(); } else if (lookHeld) { lookHeld = false; resume(); } });
  function waveDone(w) {
    if (UI.s.endless && UI.s.over) {   // v1.238.0 Pantry Raid: the run ends; its waves held and best (ui/pantry.js)
      var pr = UI.pantryEnd(); UI.toastEl.textContent = '';
      setMode('over', { pt: pr });
      if (pr && pr.newBest && window.FX) FX.confetti(50);
      return;
    }
    if (UI.s.ch && UI.s.over) {   // v1.140.0 a challenge run: a flag and its Crumbs (won), or 1 more hint (lost)
      var res = BP.payChallenge(UI.save, UI.s); write();
      UI.toastEl.textContent = '';   // (a boss toast left from the last wave)
      setMode('over', { ch: res });
      if (UI.s.won && window.FX) FX.confetti(70);
      return;
    }
    if (UI.s.won) {
      var nx = nextStage(UI.s.map), had = nx && BP.unlocked(UI.save, nx);
      var xs = (UI.extrasAfter ? UI.extrasAfter(UI.s.map) : []).filter(function (x) { return x !== nx && !BP.unlocked(UI.save, x); });   // v1.268.0 extra maps this win opens
      var st = BP.payStars(UI.save, UI.s);   // v1.123.0: before noteBest (it reads the old best)
      var mb = BP.payMarks(UI.save, UI.s);   // review fix 6: new best mark levels (before noteBest too)
      BP.noteBest(UI.save, UI.s); record(true);
      var cr = BP.payCrumbs(UI.save, UI.s);
      UI.save.run = null; write();
      setMode('over', { opened: nx && !had && BP.unlocked(UI.save, nx), crumbs: cr, star: st, mark: mb, xopen: xs.filter(function (x) { return BP.unlocked(UI.save, x); }).map(function (x) { return BP.MAPS[x].name; }).join(', ') });
      if (window.FX) FX.confetti(70);
      if (window.SFX) SFX.play('win');
    } else if (UI.s.over) {
      BP.noteBest(UI.save, UI.s); record(false);
      var cl = BP.payCrumbs(UI.save, UI.s);
      UI.save.run = null; write();
      setMode('over', { crumbs: cl });
    } else {
      saveRun();
      if (window.SFX) SFX.play('clear');   // v1.253.0 a wave held
      toast('Wave ' + w + ' held: +' + Math.floor(BP.waveGold(UI.s, w) * (1 - (UI.s.mkGold || 0))) + ' gold');
      if (window.FX) FX.confetti(24);   // a short shower; js/fx.js has its own off switch and reduced motion
      var hn = UI.honeyNote ? 'Honey Pot paid out. Sell it?' : ''; UI.honeyNote = 0; if (hn) toast(hn);   // v1.159.0 a pot that paid out this wave
      tell('Wave ' + w + ' held. ' + UI.s.lives + ' lives, ' + UI.s.gold + ' gold.' + (hn ? ' ' + hn : ''));
      refresh();
    }
  }

  // Bug Path review fix 7: lives lost are said (polite, at most once every 1.5 s, the bites in between added up)
  UI.lostN = 0; UI.lostAt = 0;
  function lostSay(before, now) {
    if (UI.s.lives < before) UI.lostN += before - UI.s.lives;
    if (!UI.lostN || now - UI.lostAt < 1500 || UI.s.over) { if (UI.s.over) UI.lostN = 0; return; }
    var n = UI.lostN; UI.lostN = 0; UI.lostAt = now;
    tell('Lost ' + n + (n === 1 ? ' life. ' : ' lives. ') + UI.s.lives + ' left.' + (UI.s.lives <= 5 ? ' Low lives.' : ''));
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = UI.last ? Math.min(0.1, (now - UI.last) / 1000) : 0; UI.last = now;
    if (UI.mode !== 'play' || !UI.s) { holdView(false); return; }
    // v1.295.0 (gamer review BUG-2) Pause while building: an open menu (or a Move / Move flag square to pick) holds the wave
    var held = !!(UI.buildHold && UI.s.running && !UI.s.over && (UI.sel || UI.moveT || UI.flagT));
    holdView(held);
    if (held) { UI.acc = 0; draw(); return; }
    var wasRun = UI.s.running, w = UI.s.wave, lives = UI.s.lives;
    UI.acc += dt * UI.speed;
    var n = 0;
    fxTick(dt);
    while (UI.acc >= DT && n < 8) { BP.step(UI.s, DT); harvest(); UI.acc -= DT; n++; }
    if (n === 8) UI.acc = 0;
    if (UI.s.lives < lives && window.FX) FX.flash($('lives-box'), C.spot);
    lostSay(lives, now);
    if (wasRun && !UI.s.running) { waveDone(w); return; }
    if (UI.s.gold !== UI.shownGold) {         // gold came in: only the numbers and the buy buttons change
      UI.shownGold = UI.s.gold; hud();
      UI.menuGold();
    } else if (UI.s.running) hud();
    if (UI.s.running) UI.nextList();
    if (UI.s.running && UI.earlyNow() !== UI.egShown) UI.startView();   // review fix 12: the call-early gold counts down
    draw();
  }

  var holdEl = $('holdtag'), holdOn = false;
  function holdView(on) { if (on === holdOn) return; holdOn = on; holdEl.hidden = !on; UI.holdN = (UI.holdN || 0) + (on ? 1 : 0); }   // (holdN: e2e)
  UI.held = function () { return holdOn; };

  // ---- input
  // v1.144.0 Free Move (Common row 7): after Move on a tower's card, the next square tapped is where it goes
  function moveTo(c, r, q) {
    var mt = UI.moveT, nm = BP.TOWERS[mt.k].name; UI.moveT = null; UI.sel = null;
    if (BP.moveTower(UI.s, mt, c, r, q)) { say(nm + ' moved. Free Move is used for this run.'); saveRun(); } else say('The ' + nm + ' cannot go there. Free Move is still open.');
    refresh();
  }
  // v1.146.0 Move flag (the Factory): after Move flag on its card, the next road square tapped in its ring gets the flag
  function flagTo(c, r) {
    var ft = UI.flagT; UI.flagT = null; UI.sel = null;
    if (BP.moveFlag(UI.s, ft, c, r)) { say('Flag moved. The soldiers hold bugs there.'); saveRun(); } else say('The flag goes on a road square in the Factory\u2019s ring. It stayed.');
    refresh();
  }
  UI.flagTo = flagTo;
  function pick(c, r) {
    if (UI.mode !== 'play' || c < 0 || r < 0 || c >= NC() || r >= NR()) return;
    UI.placeNewClose(false); UI.bugNewClose();   // v1.148.0 a tap on the board closes the first-time card (review fix 1: and the new-bugs card)
    if (UI.moveT) { moveTo(c, r); return; }
    if (UI.flagT) { flagTo(c, r); return; }
   
    var key = c + ',' + r, t = UI.s.split && UI.s.split[key] ? null : BP.towerAt(UI.s, c, r);
    if (t && t.mini) { if (UI.sel) { UI.sel = null; refresh(); } say('A mini cube from the Candy Press: bugs stop to chew it. It is gone at the wave end.'); return; }   // v1.146.0
    // v1.120.0: with a menu open, a tap on another tower moves the menu there; any other tap closes it
    if (UI.sel) { UI.sel = t && UI.sel.tower !== t ? { tower: t, r: r } : null; refresh(); return; }
    if (UI.s.split && UI.s.split[key]) UI.sel = { split: 1, c: c, r: r };
    else if (t) UI.sel = { tower: t, r: r };
    else if (UI.s.pathTiles[key]) {
      var road = UI.s.kit.some(function (k) { return BP.TOWERS[k].road && BP.canBuild(UI.s, c, r, null, k); });
      if (road) UI.sel = { path: 1, c: c, r: r, road: true };
      else if (UI.placeAt && UI.placeAt(c, r)) UI.sel = { tip: 1, c: c, r: r };   // v1.148.0 floor tips: a special road square says its rule
      else say(UI.s.water[key] ? 'A puddle on the path: bugs walk 30% slower here and get Wet.' : 'Bugs walk here. Build on the ' + (BP.worldOf(UI.s.map).id === 2 ? 'grass.' : BP.worldOf(UI.s.map).id === 3 ? 'floor tiles.' : 'white squares.'));
    }
    else if (BP.waterSq(UI.s, c, r)) UI.sel = { tile: 1, c: c, r: r, water: 1 };   // v1.124.0 water towers, or a Bottle Cap first
    else UI.sel = { tile: 1, c: c, r: r };
    refresh();
  }
  // a square with nothing to build says why, on the board (the toast) and to screen readers
  function say(t) { toast(t); tell(t); }
  function closeMenu(back) { if (!UI.sel) return; UI.sel = null; refresh(); if (back) cv.focus({ preventScroll: true }); }
  // Esc closes a menu (and gives focus back to the board) before it would pause; a tap off the menu closes it
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && UI.sel && UI.mode === 'play' && !UI.menuEl.hidden) { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
  }, true);
  // v1.251.6 tap freeze: while a finger is down the live bug list and the kill coins add no new nodes, so the tap's
  // target and what is round it stay as they were until the finger lifts (a phone browser can drop a tap when the page
  // changes under it)
  UI.finger = false;
  UI.hands = function () { return UI.finger; };
  document.addEventListener('pointerdown', function () { UI.finger = true; }, true);
  ['pointerup', 'pointercancel'].forEach(function (k) { document.addEventListener(k, function () { UI.finger = false; }, true); });
  document.addEventListener('pointerdown', function (e) {
    if (!UI.sel || UI.mode !== 'play' || e.target === cv || UI.menuEl.contains(e.target)) return;
    closeMenu(false);
  }, true);
  cv.addEventListener('click', function (e) {
    var b = cv.getBoundingClientRect();
    UI.cursor = null;
    pick(Math.floor((e.clientX - b.left - 2) / UI.tile), Math.floor((e.clientY - b.top - 2) / UI.tile));
  });
  cv.addEventListener('keydown', function (e) {
    var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d && UI.mode === 'play') {
      e.preventDefault();
      UI.cursor = UI.cursor || { c: 3, r: 5 };
      UI.cursor = { c: Math.max(0, Math.min(NC() - 1, UI.cursor.c + d[0])), r: Math.max(0, Math.min(NR() - 1, UI.cursor.r + d[1])) };   // no quarter
      tell(squareSay(UI.cursor.c, UI.cursor.r));   // review fix 7
      draw();
    } else if ((e.key === 'q' || e.key === 'Q') && UI.cursor && UI.s && UI.s.split[UI.cursor.c + ',' + UI.cursor.r] && UI.mode === 'play') {
      e.preventDefault();                       // Q: the next quarter of a split square
      UI.cursor = { c: UI.cursor.c, r: UI.cursor.r, q: UI.cursor.q == null ? 0 : (UI.cursor.q + 1) % 4 };
      tell('Quarter ' + (UI.cursor.q + 1) + ' of 4: ' + quarterSay(UI.cursor.c, UI.cursor.r, UI.cursor.q) + '.'); draw();
    } else if (e.key === 'Enter' && UI.cursor) {
      e.preventDefault();
      if (UI.cursor.q != null && UI.s.split[UI.cursor.c + ',' + UI.cursor.r]) pickQuarter(UI.cursor.c, UI.cursor.r, UI.cursor.q); else pick(UI.cursor.c, UI.cursor.r);
    }
  });
  cv.addEventListener('blur', draw);
  // Bug Path review fix 7: a sheet (How to play, the challenge card, Leave, Restart) keeps the keyboard inside it: Tab
  // and Shift+Tab wrap round its buttons, and focus that lands outside goes back in (aria-modal tells screen readers).
  var SHEETS = ['help', 'chsheet', 'leave', 'restart'];
  function openSheet() { for (var i = SHEETS.length - 1; i >= 0; i--) { var el = $(SHEETS[i]); if (el && !el.hidden) return el; } return null; }
  function focusables(el) { return [].filter.call(el.querySelectorAll('button, a[href], summary, input, select, [tabindex]:not([tabindex="-1"])'), function (b) { return !b.disabled && b.offsetParent !== null; }); }
  UI.openSheet = openSheet;
  document.addEventListener('keydown', function (e) {
    var sh = openSheet(); if (e.key !== 'Tab' || !sh) return;
    var f = focusables(sh); if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  }, true);
  document.addEventListener('focusin', function (e) {
    var sh = openSheet(); if (!sh || sh.contains(e.target)) return;
    var f = focusables(sh); if (f.length) f[0].focus();
  });
  // Bug Path review fix 7: the square under the keyboard cursor, in words, for screen readers.
  function squareSay(c, r) {
    var key = c + ',' + r, at = 'Column ' + (c + 1) + ', row ' + (r + 1) + ': ', t = BP.towerAt(UI.s, c, r), base = BP.baseAt(UI.s, c, r);
    if (UI.s.split && UI.s.split[key]) return at + 'split square, ' + [0, 1, 2, 3].map(function (q) { return quarterSay(c, r, q); }).join('; ') + '. Q picks a quarter.';
    if (t) return at + BP.TOWERS[t.k].name + ', level ' + (t.lvl + 1) + (t.webT > 0 ? ', stopped' : '') + '. Enter opens it.';
    if (UI.s.pathTiles[key]) return at + (UI.s.water[key] ? 'road, a puddle' : 'road') + '. Bugs walk here.';
    var p = UI.placeAt && UI.placeAt(c, r);
    return at + (base ? BP.BASES[base.k].name + ' base, ' : '') + (BP.waterSq(UI.s, c, r) ? 'water' : 'empty') + (p && p.name ? ', ' + p.name : '') + '. Enter builds here.';
  }
  UI.squareSay = squareSay;
  function quarterSay(c, r, q) {
    var t = BP.towerAt(UI.s, c, r, q);
    return UI.s.laneQ[c + ',' + r + ',' + q] ? 'short cut path, no build' : t ? BP.TOWERS[t.k].name : 'free, small towers';
  }
  // A quarter of a split square: its tower, or (free) the small-tower cards; a short cut quarter says so.
  function pickQuarter(c, r, q) {
    if (UI.mode !== 'play') return;
    UI.placeNewClose(false);
    if (UI.moveT) { moveTo(c, r, q); return; }
    if (UI.flagT) { flagTo(c, r); return; }
    var t = BP.towerAt(UI.s, c, r, q);
    if (UI.s.laneQ[c + ',' + r + ',' + q]) { UI.sel = { split: 1, c: c, r: r, lane: q }; say('Quarter ' + (q + 1) + ' is the short cut path: no building.'); }
    else if (t) UI.sel = { tower: t, r: r };
    else UI.sel = { tile: 1, c: c, r: r, q: q };
    refresh();
  }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !$('restart').hidden) return;
    var k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (UI.mode === 'play') { e.preventDefault(); pause(); } else if (UI.mode === 'paused') { e.preventDefault(); resume(); }
      return;
    }
    if (k === '2') { toggleSpeed(); return; }
    if (e.target.closest && e.target.closest('button, a, summary, input, select')) return;
    if (k === ' ' && UI.mode === 'play') { e.preventDefault(); start(); }
  });
  function toggleSpeed() { UI.speed = UI.speed % 3 + 1; saveSet(); refresh(); tell(UI.speed === 1 ? 'Normal speed.' : UI.speed === 2 ? 'Double speed.' : 'Triple speed.'); }   // review fix 3: 1x -> 2x -> 3x -> 1x
  startBtn.addEventListener('click', start);
  speedBtn.addEventListener('click', toggleSpeed);
  pauseBtn.addEventListener('click', function () { if (UI.mode === 'play') pause(); else resume(); });
  goBtn.addEventListener('click', function () {
    if (UI.mode === 'kit') { if (UI.kitPick.length) begin(UI.kitFor, UI.kitPick.slice(), UI.mkPick || 0); return; }
    if (UI.mode === 'paused' || (UI.mode === 'pick' && hasRun())) { UI.last = 0; setMode('play'); }
    else if (UI.mode === 'over' && UI.s.ch) beginChallenge(UI.s.ch);
    else if (UI.mode === 'over') begin(UI.s.won && nextStage(UI.s.map) ? nextStage(UI.s.map) : UI.s.map);
  });
  // Home shows the worlds; the run you were in stays (the Continue card) until you pick a stage.
  againBtn.addEventListener('click', function () { if (UI.s && UI.s.endless && !UI.s.over && UI.mode === 'paused') UI.pantryEnd(); setMode('pick'); });   // v1.238.0 a Pantry Raid run left for Home ends (no Continue)
  $('libp').addEventListener('click', function () { if (window.BugPathLib) BugPathLib.open({}); });
  // v1.251.6 Live bug counter (og.bugpath.settings live): on, the bugs-left list counts down during a wave; off, it
  // shows between waves only (a slow phone's taps then never wait behind it)
  UI.liveView = function () { var b = $('livecp'); b.setAttribute('aria-pressed', String(UI.liveCount)); b.textContent = 'Live bug counter: ' + (UI.liveCount ? 'On' : 'Off'); };
  UI.holdSet = function () { var b = $('holdp'); b.setAttribute('aria-pressed', String(UI.buildHold)); b.textContent = 'Pause while building: ' + (UI.buildHold ? 'On' : 'Off'); };
  $('holdp').addEventListener('click', function () { UI.buildHold = !UI.buildHold; saveSet(); UI.holdSet(); tell(UI.buildHold ? 'Pause while building on: a wave waits while a menu is open.' : 'Pause while building off: the wave keeps going while a menu is open.'); });
  $('livecp').addEventListener('click', function () { UI.liveCount = !UI.liveCount; saveSet(); UI.liveView(); UI.nextList(); tell(UI.liveCount ? 'Live bug counter on: the list counts down during a wave.' : 'Live bug counter off: the list shows between waves only.'); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', pause);
  window.addEventListener('resize', fit);

  // ---- start
  readColors();
  UI.save = readSaved();
  // v1.123.0: an old save's stars pay their star Crumbs once (save.starBack), with a toast on Home
  var back = BP.starBackPay(UI.save), mback = BP.markBackPay(UI.save);   // review fix 6: and the best marks, once (save.mkBack)
  var farm = window.OGMail ? OGMail.take(localStorage, 'bugpath') : 0;   // v1.167.0 Pip Farm Trade (js/mail.js)
  if (farm) UI.save.crumbs = Math.min(1e7, (UI.save.crumbs || 0) + farm);
  if (UI.migrated || back || mback || farm) write();
  // v1.103.0: a saved run opens on Home with its Continue card on top (Q1), not in the paused stage.
  UI.s = UI.save.run ? BP.restore(UI.save.run) : BP.newGame(1);
  setMode('pick', { noFocus: true });
  var bsay = [];
  if (back && back.crumbs) bsay.push('Star bonus: +' + back.crumbs + ' crumbs for your ' + back.stars + (back.stars === 1 ? ' star' : ' stars'));
  if (mback && mback.crumbs) bsay.push('Mark bonus: +' + mback.crumbs + ' crumbs for your best marks');
  if (farm) bsay.push('Pip Farm sent you ' + farm + ' crumbs');
  if (UI.linkNew && UI.linkNew.length) bsay.push('Pen Pals: ' + UI.linkNew.map(function (k) { return BP.TREE.common.rows[10].filter(function (b) { return b.link === k; })[0].name; }).join(', ') + ' open in the Common tree');   // v1.226.0
  if (bsay.length && UI.homeToast) UI.homeToast(bsay.join('. '), 5000);
  fit();
  requestAnimationFrame(frame);
  // For tests: the state, the save and a few actions.
  window.BugPath.ui = {
    get s() { return UI.s; }, get mode() { return UI.mode; }, get sel() { return UI.sel; }, get speed() { return UI.speed; }, get tile() { return UI.tile; }, get zones() { return UI.zonesDrawn || 0; },
    get save() { return UI.save; }, begin: begin, beginChallenge: beginChallenge, pick: pick, start: start, draw: draw, setMode: setMode, waveList: function () { return BugPath.waveList(UI.s); },
    get fx() { return { live: UI.ufx.length, coins: UI.coins, shakes: UI.shakes, bgDraws: UI.bgDraws, darkDraws: UI.darkDraws, glow: UI.glowDrawn, shake: [shk.x, shk.y], marks: UI.ufx.filter(function (f) { return f.type === 'mult'; }).map(function (f) { return UI.markText(f.v); }), dots: UI.dotsDrawn || 0, wetDots: UI.wetDrawn || 0, honeyOut: UI.honeyOut || 0, wetR: UI.wetR || 0, wetMarks: UI.wetMarks || 0, wetLive: UI.ufx.filter(function (f) { return f.type === 'mult' && f.wet; }).map(function (f) { return UI.markText(f.v); }), rain: UI.rainDrawn || 0, arrows: UI.arrows || [], tiers: UI.tierDrawn || 0 }; },
    tick: function (dt) { fxTick(dt); draw(); },
    step: function (n) { for (var i = 0; i < n && UI.s && UI.mode === 'play'; i++) { var was = UI.s.running, w = UI.s.wave, lv0 = UI.s.lives; BP.step(UI.s, DT); harvest(); fxTick(DT); lostSay(lv0, performance.now()); if (was && !UI.s.running) { waveDone(w); break; } } refresh(); }
  };
})();
