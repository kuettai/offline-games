// Bug Path UI, part 4 of 5: the screens. The menus on the board (the build ring, the quarter card, a tower's
// popover: upgrade / fork pick / aim / sell), the HUD and toast, world select, the tower tree, the loadout, setMode, and the
// next-wave list on the board.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var cv = UI.cv, saveRun = UI.saveRun, startBtn = UI.startBtn, startL = UI.startL, speedBtn = UI.speedBtn, nextEl = UI.nextEl, live = UI.live, toastEl = UI.toastEl, mapsEl = UI.mapsEl, LOCK_ICON = UI.LOCK_ICON, pnText = UI.pnText, write = UI.write, goBtn = UI.goBtn, pauseBtn = UI.pauseBtn, PLAY_ICON = UI.PLAY_ICON, PAUSE_ICON = UI.PAUSE_ICON, panel = UI.panel, againBtn = UI.againBtn, pnTitle = UI.pnTitle, drawTower = UI.drawTower, draw = UI.draw;
  UI.forkSay = forkSay; UI.drawIcs = drawIcs; UI.hud = hud; UI.refresh = refresh; UI.tell = tell; UI.toast = toast; UI.setMode = setMode;

  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };

  var TIPS = UI.TIPS = {
    mite: 'Mites are fast.', beetle: 'Beetles have shells: Pins do nothing to them.', moth: 'Moths fly: on the Desk only Pins and Lamps hit them. The Library shows every tower that does.',
    shade: 'Shades hide: a Lamp\u2019s light shows them; a Big Needle Pin sees them too.', roach: 'Roaches split into 2 Ants.',
    grub: 'Grubs split into a Roach.', nurse: 'Nurse Ants heal bugs near them. Ink or pepper stops it.', snail: 'Snails are tough, and a Beetle crawls out.',
    queen: 'Boss: the Queen Ant. She drops 6 Ants.', stag: 'Boss: the Stag Beetle. A shell, so no Pins.',
    mother: 'Boss: the Moth Mother. She flies: use towers that hit flyers, like Pins and Lamps.', hive: 'Final boss: the Hive Queen. She heals. Ink or pepper stops it.',
    hopper: 'Hoppers jump 2 squares on every 5 s, out of any glue.', leaf: 'Leafcutters carry a leaf: their first 2 hits do nothing.',
    mole: 'Boss: the Mole Cricket. It digs under (nothing hits it), then pops up 2 squares on, every 8 s. Never in the last 4 squares.',
    silver: 'Silverfish are small and fast: they take the short cut, and feel half the glue.', weevil: 'Weevils dig under for 2 s every 6 s: nothing can hit them then.',
    king: 'Boss: the Roach King. He splits into 4 Silverfish.',
    spider: 'Spiders web the nearest tower within 2.5 every 6 s: it stops 3 s. A Sugar Cube or a Snap Trap takes the web.', wasp: 'Wasps fly fast and bite 2 lives.',
    smother: 'Boss: the Spider Mother. She webs 2 towers at a time.',
    pill: 'Pill Bugs curl up at half health: for 3 s they have a shell and roll fast. Torches burn them anyway.',
    hfly: 'Horseflies fly, and dash 1 square on when hit. A Fan blows them back.',
    rhino: 'Boss: the Rhino Beetle. A shell; every 8 s it charges and no glue holds it. 2 Pill Bugs crawl out.',
    strider: 'Striders never get wet, and they run fast through the rain.',
    crane: 'Crane Flies fly, but a wet Crane Fly lands: then ground towers hit it. A Rain Barrel wets it.',
    hornet: 'Boss: the Hornet Queen. She flies, calls 2 Wasps every 8 s, and 3 more come out when she dies.',
    // v1.149.0 trouble bugs
    stink: 'Stink Bugs puff a cloud every 6 s: towers in it have 40% less range for 5 s. A Wet one cannot puff.',
    click: 'Click Beetles jam a tower whose hit does not kill them: it waits 1.2 s. One big hit or a cloud kills with no click.',
    termite: 'Termites gnaw the nearest tower within 1.5 every 5 s: it works a level lower for 4 s.',
    bomb: 'Bombardiers spray when they die: the 2 nearest towers within 1.2 stop 2 s. A Wet one fizzles.'
  };

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square on 7 x 11, 33 on the
  // Garden's 9 x 13, the design's option A)
  function NC() { return UI.s ? UI.s.cols : BP.COLS; }

  // ---- what a tower does, in words: a fork side (the popover's A / B lines)
  function pc(f) { return Math.round(f * 100) + '%'; }
  // A fork side in a few words, read from its numbers in this run (a tower as it would be with that side).
  function forkSay(t, side) {
    var st = UI.shown(BP.stats({ k: t.k, lvl: 2, fork: side, mods: t.mods })), k = t.k, a = side === 'a';
    if (k === 'pin') return a ? 'Hit ' + st.dmg + ' every ' + st.rate + ' s, x' + st.airX + ' on flyers. Range ' + st.range + ', sees hidden. Shells block it.'
      : st.shots + ' needles at ' + st.shots + ' bugs, hit ' + st.dmg + ' each, every ' + st.rate + ' s. Range ' + st.range + '.';
    if (k === 'ink') return a ? 'Hit ' + st.dmg + ' to all near, every ' + st.rate + ' s.' : 'Hit ' + st.dmg + '. Inked bugs take +' + Math.round(BP.WELL * 100) + '% (at most +' + BP.WELL_MAX + ') from every tower\u2019s hits for ' + BP.STATUS.ink + ' s.';
    if (k === 'glue') return a ? 'Stuck bugs take ' + st.acid + ' a second.' : 'Each blob stops the bug ' + st.freeze + ' s' + (t.mods && t.mods.glueBoss ? '' : ', bosses half') + '. Sticks ' + st.slowT + ' s.';
    if (k === 'lamp') return a ? 'Light ' + st.range + ': every tower hits hidden bugs in it. Spark hit ' + st.dmg + '.' : 'Towers in its light fire ' + pc(st.glow) + ' faster (the best glow counts, they do not add up). Any tower hits hidden bugs in its light.';
    if (k === 'stamp') return a ? 'Hits all within ' + st.splash + ', every ' + st.rate + ' s.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s, +' + pc(st.bossX) + ' on bosses.';
    if (k === 'sprinkler') return a ? 'Pushes ' + st.push + ' back, every ' + st.rate + ' s.' : 'No push. Soaks up to ' + st.multi + ' ground bugs: ' + pc(st.flood) + ' slower for 2 s.';
    if (k === 'tack') return a ? 'Every ' + st.rate + ' s, range ' + st.range + '.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s, range ' + st.range + '. Goes through shells.';
    if (k === 'pepper') return a ? 'A cloud ' + st.cloud + ' wide, every ' + st.rate + ' s.' : 'A small cloud ' + st.cloud + ' wide, ' + st.dps + ' a second.';
    if (k === 'mirror') return a ? 'A bounced spark jumps ' + st.bonus + ' more.' : 'Towers within ' + st.lensR + ' get +' + st.lens + ' range (not Mirrors; the best Lens counts). Still bounces sparks.';
    if (k === 'rod') return a ? 'Hit ' + st.dmg + ' every ' + st.rate + ' s, stuns ' + st.stun + ' s.' : 'Hit ' + st.dmg + ', jumps to ' + st.jumps + ' bugs near, wet or not.';
    if (k === 'barrel') return a ? 'Every ' + st.rate + ' s, splash ' + st.splash + '.' : 'Wet bugs in the splash ' + pc(st.cold) + ' slower for 2 s.';
    if (k === 'torch') return a ? 'Hit ' + st.dmg + ' to one bug every ' + st.rate + ' s.' : 'Hit ' + st.dmg + ' to all within ' + st.splash + '. Each hit oils the bug ' + BP.STATUS.oil + ' s: the next fire does x' + BP.COMBO.oilFire + '.';
    if (k === 'sugar') return a ? 'Health ' + st.hp + ': it holds bugs longer.' : 'Health ' + st.hp + '; each bug chewing it takes ' + st.sour + ' a second.';
    if (k === 'candle') return a ? 'Flame ' + st.range + ': lit shots burn ' + st.burn + ' a second for ' + st.burnT + ' s.' : 'Flame ' + st.range + ': burning bugs walk ' + pc(st.wax) + ' slower.';
    if (k === 'honey') return a ? 'Pays ' + st.pay + ' a wave, ' + st.hold + ' in all.' : 'Pays ' + st.pay + ' a wave, ' + st.hold + ' in all; towers within ' + st.keeperR + ' pay ' + pc(st.keeper) + ' less for upgrades.';
    if (k === 'flytrap') return a ? 'Eats ' + st.eat + ' bugs at once, digests ' + st.rate + ' s.' : 'Bites bosses, Elites and Leaders for ' + st.bite + '.';
    if (k === 'factory') return a ? 'Every ' + st.drop + ' s a mix on the road at the flag for ' + st.life + ' s (2 at most): Water slows and wets, Ink, or Oil.' : 'Every ' + st.drop + ' s a mini Sugar Cube (' + st.mini + ' bites) 1 square before the flag (2 at most). Bugs chew it first.';   // v1.146.0
    if (k === 'sniper') return a ? 'Hit ' + st.dmg + ' to every bug on its line, every ' + st.rate + ' s.' : 'Hit ' + st.dmg + '. The bug takes +' + pc(st.markX) + ' from every tower for ' + UI.num(st.markS + ((t.mods && t.mods.snMarkL) || 0)) + ' s.';
    if (k === 'sling') return a ? 'Hit ' + st.dmg + ' to every flyer within ' + st.splash + ', every ' + st.rate + ' s.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s. The flyer falls in a net for ' + UI.num(st.net + ((t.mods && t.mods.slNet) || 0)) + ' s (bosses half): it walks, so ground towers hit it.';
    if (k === 'fan') return a ? 'Blows flyers ' + st.push + ' back, every ' + st.rate + ' s.' : 'No push. Torches within ' + st.bellows + ' hit x' + st.bellowsX + ' with +' + st.bellowsR + ' range.';
    return a ? 'Resets in ' + st.rate + ' s.' : 'Hit ' + st.dmg + ', holds the bug ' + st.hold + ' s, resets in ' + st.rate + ' s.';
  }
  // ---- v1.120.0 the tower menus on the board (design bug-path-2/tower-menu). A tower: a popover card beside it
  // with an arrow (option A): name + level, Upgrade (cost, what it adds) or the A/B pick, Shoot first, Sell, the
  // Library. One tap buys. An empty square: a ring of round tower buttons round it (option B), the name and a
  // note in a caption; tap a button to read it, tap it again to build. A split square: a card with its 4
  // quarters. Where they go: ui/place.js. The game keeps running; a tap outside, the same square again or Esc
  // closes (ui/main.js). Under reduced motion nothing pops and no coins fly.
  var PL = window.BugPathPlace;
  var NOTE = {
    pin: 'Cheap and fast. Hits flyers for 2/3. Shells block it.', ink: 'Splashes a group and cracks shells.', glue: 'Slows bugs. Bosses feel half, but take +55% while glued.',
    lamp: 'The light tower: hidden bugs in its light can be hit. A small spark.', stamp: 'One big, slow hit: x1.5 on big bugs.', tack: 'Small and cheap: fits a quarter. Shells block it.',
    pepper: 'A pepper cloud: hurts ground bugs, stops healing.', mirror: 'Small. Bounces Lamp sparks on at full power.',
    trap: 'On the road: snaps the first ground bug.', torch: 'Fire: x2 on oiled bugs, gets past shells.', fan: 'No damage: blows flyers back.',
    rod: 'A bolt that jumps to wet bugs. Hits flyers.', barrel: 'No damage: splashes bugs and makes them wet.', sprinkler: 'No damage: pushes ground bugs back.',
    sling: 'Anti-air: hits flyers first, and every flyer near them. Weak on the ground.',
    sugar: 'On the road: ground bugs stop to chew it (health 20). No damage.', candle: 'No shot: Pin, Tack and Ink shots through its flame set bugs burning.',
    honey: 'Gold: 20 at each wave held, 120 in all: 40 more than it cost. One a map.', flytrap: 'Eats one ground bug whole (not bosses), then digests 4 s.',
    factory: 'Toy soldiers on the road: each holds a ground bug and hits it. Bugs hit back.',   // v1.146.0
    sniper: 'The whole map: one bug every 6 s, hit 10, flyers too. One a map, Garage and Roof only.'
  };
  var menuEl = UI.menuEl, menuKey = '';
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function narrow() { return UI.tile * NC() < 330; }
  function one(txt) { var i = txt.indexOf('. '); return i > 0 ? txt.slice(0, i + 1) : txt; }
  // v1.135.0 the icon wording (design bug-path-2/stat-icons): ic() turns '+1 {fist}' into the number + its icon; the
  // icons carry words for screen readers, and each button keeps its full sentence in aria-label (and a long press).
  var IC = window.BugPathIcons, W = BP.words;
  function ic(t) { return IC ? IC.render(t) : String(t).replace(/\{[a-z]+\}/g, ''); }
  function say(t) { return IC ? IC.words(t) : t; }
  function lines(t) { return t.split(' \u00b7 ').map(function (x) { return '<span class="icl">' + ic(x) + '</span>'; }).join(''); }
  UI.ic = ic; UI.say = say; UI.icLines = lines;
  // a long press (0.5 s) on anything with data-long shows its full sentence in a bubble at the bottom (role=status);
  // the tap that ends a long press does nothing. Screen readers already get it in the button's aria-label.
  var lpT = 0, lpFired = false, lpEl = null;
  function bubble(t) {
    if (!lpEl) { lpEl = document.createElement('p'); lpEl.className = 'lpb'; lpEl.setAttribute('role', 'status'); document.body.appendChild(lpEl); }
    lpEl.textContent = t; lpEl.hidden = false; clearTimeout(bubble.h); bubble.h = setTimeout(function () { lpEl.hidden = true; }, 4000);
  }
  UI.bubble = bubble;
  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-long]') : null; clearTimeout(lpT); lpFired = false; if (lpEl) lpEl.hidden = true; if (!el) return;
    lpT = setTimeout(function () { lpFired = true; bubble(el.dataset.long); }, 500);
  }, true);
  ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(lpT); }, true); });
  document.addEventListener('click', function (e) { if (lpFired) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', function (e) { if (e.target && e.target.closest && e.target.closest('[data-long]')) e.preventDefault(); }, true);
  // the range preview (Library tower card, Tower tree): the level 1 ring dashed, then each step as a ring, the gaps shaded
  function rangeSteps(k) {
    var T = BP.TOWERS[k], r = T.range, out = [['Level 1', r, '#4a4a47']];
    if (!r || r >= 50 || T.road) return null;
    if (T.ups[0].range) out.push([T.ups[0].name, T.ups[0].range, '#2f6a30']);
    var tb = BP.TREE[k] && BP.TREE[k].rows[0].filter(function (b) { return /Range \+/.test(b.text); })[0], base = out[out.length - 1][1];
    if (tb) { base = Math.round((base + tb.v) * 100) / 100; out.push([tb.name + ' +' + tb.v, base, '#24548a']); }
    base = Math.round((base + BP.BASES.cork.range) * 100) / 100; out.push(['Cork Coaster +' + BP.BASES.cork.range, base, '#8a5a00']);
    out.push(['High shelf +' + BP.ENVX.shelfR, Math.round((base + BP.ENVX.shelfR) * 100) / 100, '#7a5a2a']);
    return out;
  }
  function rangeBox(k) {
    var st = rangeSteps(k); if (!st) return '';
    return '<div class="rngp"><canvas class="rngc" data-rng="' + k + '" aria-hidden="true"></canvas><ul class="rngk" aria-label="Range">' + st.map(function (s, i) {
      return '<li><i style="border-color:' + s[2] + (i ? '' : ';border-top-style:dashed') + '"></i>' + s[0] + ' \u2192 ' + UI.num(s[1]) + '</li>'; }).join('') + '</ul></div>';
  }
  function drawRange(root) {
    root.querySelectorAll('canvas[data-rng]').forEach(function (cv) {
      var k = cv.dataset.rng, st = rangeSteps(k), w = Math.max(100, cv.clientWidth || 130), h = 130, d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
      var z = (Math.min(w, h) - 10) / 2 / st[st.length - 1][1], cx = w / 2, cy = h / 2;
      g.fillStyle = '#fbfaf3'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(36,84,138,.12)'; g.lineWidth = 1;
      for (var x = cx % z; x < w; x += z) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (var y = cy % z; y < h; y += z) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (var i = st.length - 1; i >= 1; i--) { g.fillStyle = st[i][2]; g.globalAlpha = 0.14; g.beginPath(); g.arc(cx, cy, st[i][1] * z, 0, 7); g.arc(cx, cy, st[i - 1][1] * z, 0, 7, true); g.fill(); g.globalAlpha = 1; }
      st.forEach(function (s, j) { g.strokeStyle = s[2]; g.lineWidth = 2; g.setLineDash(j ? [] : [5, 4]); g.beginPath(); g.arc(cx, cy, s[1] * z, 0, 7); g.stroke(); g.setLineDash([]); });
      drawTower(g, k, cx, cy, Math.max(16, z * 0.9), 0); UI.rngDrawn = (UI.rngDrawn || 0) + 1;
    });
  }
  UI.rangeBox = rangeBox; UI.drawRange = drawRange;
  // v1.159.0 (rain-marks) a Honey Pot's card: paid so far of what this level holds, the profit over all it cost (when
  // it has paid out), waves left; then what selling gives (the engine's sell value once it is not fresh)
  function honeySay(t, st) {
    var paid = Math.min(st.hold, t.paid || 0), wl = Math.ceil((st.hold - paid) / st.pay), pr = st.hold - t.spent;
    return st.pay + ' {reward} a wave \u00b7 Paid ' + paid + '/' + st.hold + ' \u00b7 Profit ' + (pr >= 0 ? '+' : '') + pr + ' \u00b7 ' + (wl ? wl + (wl === 1 ? ' wave' : ' waves') + ' left' : 'paid out');
  }
  function honeySell(t) { return '<p class="tm-hon">Sell it once it has paid out: you keep half its cost (' + BP.sellValue({ k: 'honey', spent: t.spent }) + ').</p>'; }
  function shortStat(t) {   // the tower card's now-line: its numbers in this run, with icons
    var st = UI.shown(BP.runStats(UI.s, t)), a = [st.range >= 50 ? 'whole map' : st.range + ' {ring}'];
    if (t.k === 'sugar') return UI.num(Math.max(0, t.hp)) + ' / ' + st.hp + ' {heart} \u00b7 {crown} chew x' + st.bossChew;   // v1.128.0
    if (t.k === 'honey') return honeySay(t, st);
    if (t.k === 'candle') return st.range + ' {ring} \u00b7 ' + st.burn + '/s {flame}, ' + st.burnT + ' s';
    if (t.k === 'factory') { var up = (t.men || []).filter(function (u) { return u.hp > 0; }).length; return up + ' / ' + st.men + ' soldiers \u00b7 ' + st.manHp + ' {heart} \u00b7 ' + st.dmg + ' {fist} a second \u00b7 back in ' + st.respawn + ' s'; }   // v1.146.0
    if (t.k === 'flytrap') return st.range + ' {ring} \u00b7 eats ' + st.eat + ' {bug} \u00b7 digests ' + st.rate + ' s';
    if (st.kind === 'glue') a.push('{snail} ' + pc(st.slow)); else if (st.dmg && st.kind !== 'mirror') a.push(st.dmg + ' {fist}'); else a.push('no {fist}');
    if (st.kind !== 'mirror') a.push('every ' + st.rate + ' s {clock}');
    if (st.lens) a.push('Lens +' + st.lens + ' {ring}');
    if (st.onWater) a.push('on water: ' + WATER_SAY[t.k]);
    if (st.onSq) a.push({ top: 'stove top: 25% faster', shelf: 'shelf: +0.5 {ring}', vent: 'vent: +0.2 {push}' }[st.onSq]);
    return a.join(' \u00b7 ');
  }
  // the board box of what was tapped: a tower, a square or a quarter (board px)
  function boxOf(sel) {
    var z = UI.tile;
    if (sel.tower) { var p = BP.towerPos(sel.tower), w = BP.TOWERS[sel.tower.k].small && sel.tower.q != null ? z / 2 : z; return { x: p[0] * z - w / 2, y: p[1] * z - w / 2, w: w, h: w }; }
    if (sel.q != null) { var q = BP.quarterXY(sel.c, sel.r, sel.q); return { x: (q[0] - 0.25) * z, y: (q[1] - 0.25) * z, w: z / 2, h: z / 2 }; }
    return { x: sel.c * z, y: sel.r * z, w: z, h: z };
  }
  // the next-wave list on the board, in board px (with 2 px air); none when it is hidden
  function avoidBoxes() {
    var nw = document.getElementById('nwl');
    if (!nw || nw.hidden || !nw.offsetWidth) return [];
    var b = cv.getBoundingClientRect(), q = nw.getBoundingClientRect();
    return [{ x: q.left - b.left - 2 - 2, y: q.top - b.top - 2 - 2, w: q.width + 4, h: q.height + 4 }];
  }
  UI.menuAvoid = avoidBoxes;
  function closeMenu() { menuEl.hidden = true; menuEl.innerHTML = ''; menuEl.className = 'tmenu'; menuKey = ''; }
  UI.closeMenu = closeMenu;
  function iconAll(root) { root.querySelectorAll('canvas[data-icon]').forEach(function (c) { var g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); drawTower(g, c.dataset.icon, 13, 13, 24, 0); }); }
  function menu() {
    var sel = UI.sel;
    if (UI.mode !== 'play' || !sel || !UI.s) { if (menuKey) closeMenu(); return; }
    var key = (sel.tower ? 't' + sel.tower.id : sel.split ? 's' : sel.tip ? 'i' : sel.path ? 'p' : 'b') + ':' + sel.c + ',' + sel.r + ',' + sel.q;
    var had = menuEl.contains(document.activeElement) ? document.activeElement.dataset.f : null, fresh = key !== menuKey;
    var z = UI.tile, bw = z * NC(), bh = z * (UI.s ? UI.s.rows : BP.ROWS);
    menuEl.style.width = bw + 'px'; menuEl.style.height = bh + 'px';
    menuEl.hidden = false; menuEl.className = 'tmenu' + (narrow() ? ' sm' : '') + (UI.byKey ? '' : ' pt');   // pt: opened by a tap, no focus ring
    if (sel.tower) popover(sel.tower, bw, bh);
    else if (sel.split) quarterCard(bw, bh);
    else if (sel.tip) tipCard(bw, bh);
    else if (sel.tile || (sel.path && sel.road)) ring(bw, bh);
    else { closeMenu(); return; }
    menuKey = key;
    var f = had && menuEl.querySelector('[data-f="' + had + '"]');
    if (f && !f.disabled) f.focus({ preventScroll: true });
    else if (fresh || had) { var first = menuEl.querySelector('button:not([disabled])'); if (first) first.focus({ preventScroll: true }); }
    if (fresh && !reducedMotion()) { var card = menuEl.firstElementChild; if (card) card.classList.add('pop'); }
  }
  // the last input: keys show the focus ring in a menu, a tap does not (the focus still moves, for screen readers)
  UI.byKey = false;
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key.indexOf('Arrow') === 0 || e.key === 'Enter' || e.key === ' ') { UI.byKey = true; menuEl.classList.remove('pt'); } }, true);
  document.addEventListener('pointerdown', function () { UI.byKey = false; }, true);
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  UI.reducedMotion = reducedMotion;
  // the card goes where ui/place.js says; its arrow points at the tower (or square)
  function placeCard(el, box, bw, bh) {
    var sp = PL.cardSpot({ w: bw, h: bh }, box, el.offsetWidth, el.offsetHeight, avoidBoxes());
    el.style.left = sp.x + 'px'; el.style.top = sp.y + 'px';
    el.dataset.side = sp.side;
    var a = el.querySelector('.tm-arrow');
    a.style.left = sp.ax + 'px'; a.style.top = sp.ay + 'px';
    el.style.transformOrigin = sp.ax + 'px ' + sp.ay + 'px';
    return sp;
  }
  // v1.149.0 trouble bugs (design bug-path-2/disruptors section 1): what a bug is doing to this tower, one line each
  // (shown at 320 too, where the stat line hides)
  var TROUBLE_IC = '<svg class="wbi" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M8 1v14M1 8h14M3 3l10 10M13 3 3 13"/><path d="M8 4.2 10.7 5.3 11.8 8 10.7 10.7 8 11.8 5.3 10.7 4.2 8 5.3 5.3Z"/></svg>';
  function trouble(t) {
    var out = [], n = UI.num, by = function (k, d) { return BP.BUGS[k] ? BP.BUGS[k].name : d; };
    if (t.webT > 0) {
      var K = t.stopK || 'web', what = K === 'click' ? 'Jammed by a ' + by(t.stopBy, 'Click Beetle') : K === 'spray' ? 'Sprayed by a ' + by(t.stopBy, 'Bombardier Beetle') : 'Webbed by a ' + by(t.stopBy, 'Spider');
      out.push([K, what, 'stops ' + n(Math.round(t.webT * 10) / 10) + ' s']);
    } else if (t.graceT > 0) out.push(['grace', 'Freed: no stop can hit it', n(Math.round(t.graceT * 10) / 10) + ' s']);
    if (t.gnawT > 0 && t.lvl > 0) out.push(['gnaw', 'Gnawed by a Termite: works as level ' + t.lvl, n(Math.round(t.gnawT * 10) / 10) + ' s']);
    var sk = BP.stinkAt ? BP.stinkAt(UI.s, t) : null; if (sk && BP.TOWERS[t.k].range < 50) out.push(['stink', 'In a stink cloud', 'range -' + Math.round(sk.cut * 100) + '%']);
    var TI = { web: 'web', stink: 'stink', click: 'jolt', gnaw: 'gnaw', spray: 'spray' };   // the kit chips' icons
    return out.map(function (x) { return '<p class="tm-web" data-trouble="' + x[0] + '" role="status">' + (TI[x[0]] && window.BugPathIcons ? '<span class="wbi" aria-hidden="true">' + BugPathIcons.render('{' + TI[x[0]] + '}') + '</span>' : TROUBLE_IC) + '<span>' + esc(x[1]) + '</span><small>' + esc(x[2]) + '</small></p>'; }).join('');
  }
  function popover(t, bw, bh) {
    var T = BP.TOWERS[t.k], sv = BP.sellValue(t), sm = narrow(), F = t.lvl === 2 && BP.FORKS[t.k] ? BP.FORKS[t.k][t.fork] : null;
    var up1 = F ? '<i class="fk">' + t.fork.toUpperCase() + '</i>' + F.name : t.lvl ? T.ups[t.lvl - 1].name : '';
    var lv = 'level ' + (t.lvl + 1) + ' of 3', fork = t.lvl === 1 && BP.FORKS[t.k];
    // at 320 the upgrade name goes on the small line, so the title stays one line
    var bz = BP.baseAt(UI.s, t.c, t.r), onB = t.q == null && bz ? ' \u00b7 on a ' + BP.BASES[bz.k].name : '';   // v1.124.0 the base on the small line
    var nm = sm ? T.name : T.name + (up1 ? ' \u00b7 ' + up1 : ''), lvS = (sm && up1 ? up1 + ' \u00b7 ' + lv : lv) + onB;
    var lib = window.BugPathLib ? '<button class="btn tm-i" type="button" id="libt" data-f="lib" aria-label="' + T.name + ' in the Library">i</button>' : '';
    var sell = sellBtn(t, sv, '');
    // v1.123.0: Sell sits in ONE spot on every card: the bottom row, right half, styled apart from the buy
    // buttons. The left half holds Upgrade, a 'Fully upgraded' note, or (at the fork pick) nothing.
    var h = '<div class="tm-pop' + (fork ? ' fork' : '') + '" role="dialog" aria-label="' + esc(T.name + ', ' + lv) + '">';
    if (fork) {
      h += '<h3><span>' + nm + '<small>' + lvS + (sm ? ' \u00b7 pick one' : ' \u00b7 last upgrade: pick one') + '</small></span>' + lib + '</h3><div class="tm-fks">' + ['a', 'b'].map(function (sd) {
        var Fk = BP.FORKS[t.k][sd], c = BP.upCost(t, UI.s, sd), txt = one(forkSay(t, sd));
        return '<button class="btn fcard" type="button" id="fork-' + sd + '" data-f="fork-' + sd + '" data-side="' + sd + '"' + (UI.s.gold < c ? ' disabled' : '') +
          ' aria-label="' + sd.toUpperCase() + ': ' + Fk.name + ', ' + c + ' gold. ' + esc(txt) + ' Good vs ' + Fk.vs + '." data-long="' + esc(Fk.name + ': ' + forkSay(t, sd)) + '"><span class="fc1"><i>' + sd.toUpperCase() + '</i><span class="fc">' + ic(c + ' {coin}') + '</span></span><b>' + Fk.name + '</b>' +
          '<small class="sls">' + lines(W.upLine(t.k, 2, sd)) + '</small>' + '<span class="vs">vs ' + Fk.vs + '</span></button>';   // v1.135.0 the change, one a line (also at 320)
      }).join('') + '</div>' + trouble(t) + flagRow(t) + moveRow(t) + '<div class="tm-two tm-foot"><span class="tm-gap"></span>' + sell + '</div>';
    } else {
      var up = t.lvl < 2 ? T.ups[t.lvl] : null, uc = BP.upCost(t, UI.s);
      h += '<h3><span>' + nm + '<small>' + lvS + '</small></span>' + lib + '</h3>' + trouble(t) + (sm && t.k !== 'honey' ? '' : '<p class="tm-stat">' + ic(shortStat(t)) + '</p>') + (t.k === 'honey' ? honeySell(t) : '') + aimRow(t) + mixRow(t) + flagRow(t) + moveRow(t) +
        ('<div class="tm-two tm-foot">' + (up ? '<button class="btn primary" id="up" type="button" data-f="up"' + (UI.s.gold < uc ? ' disabled' : '') + ' aria-label="Upgrade to ' + up.name + ', ' + uc + ' gold: ' + esc(say(W.upLine(t.k, t.lvl + 1))) + '">' + up.name + '<small>' + ic(uc + ' {coin} \u00b7 ' + W.upLine(t.k, t.lvl + 1)) + '</small></button>'
          : '<button class="btn" type="button" disabled>' + (sm ? 'Max' : 'Fully upgraded') + '<small>' + (F ? 'sell to choose again' : '&nbsp;') + '</small></button>') + sell + '</div>');
    }
    h += '<span class="tm-arrow" aria-hidden="true"></span></div>';
    menuEl.innerHTML = h;
    placeCard(menuEl.firstElementChild, boxOf({ tower: t }), bw, bh);
    menuEl.querySelectorAll('.fcard').forEach(function (b) {
      b.onclick = function () { var sd = b.dataset.side; if (BP.upgrade(UI.s, t, sd)) { spent(t); tell(BP.FORKS[t.k][sd].name + '. You keep it; sell the tower to choose again.'); saveRun(); refresh(); } };
    });
    menuEl.querySelectorAll('.aimb').forEach(function (b) { b.onclick = function () { BP.setAim(t, b.dataset.aim); tell(T.name + ' shoots ' + AIM_WORD[b.dataset.aim] + ' first.'); saveRun(); refresh(); }; });
    if ($('up')) $('up').onclick = function () { if (BP.upgrade(UI.s, t)) { spent(t); tell(T.ups[t.lvl - 1].name + '. Next: the final upgrade, pick A or B.'); saveRun(); refresh(); } };
    menuEl.querySelectorAll('.mixb').forEach(function (b) { b.onclick = function () { BP.setMix(t, b.dataset.mix); tell('Mixer: ' + MIX_WORD[b.dataset.mix] + '.'); saveRun(); refresh(); }; });   // v1.146.0
    if ($('flagt')) $('flagt').onclick = function () { UI.flagT = t; UI.sel = null; refresh(); var m = 'Tap a blue road square in the ring to move the flag there.'; toast(m); tell(m); };
    if ($('movet')) $('movet').onclick = function () { UI.moveT = t; UI.sel = null; refresh(); var m = 'Tap a free square to move the ' + T.name + ' there (free, once a run).'; toast(m); tell(m); };
    $('sell').onclick = function () { var v = BP.sell(UI.s, t); UI.sel = null; tell('Sold for ' + v + ' gold.'); saveRun(); refresh(); cv.focus({ preventScroll: true }); };
    if ($('libt')) $('libt').onclick = function () { UI.pause(); BugPathLib.open({ tower: t.k }); };
  }
  // v1.146.0 the Factory: Move flag (any time), and on a Mixer the Mix chip (the 'Shoot first' row's look)
  var MIX_WORD = { water: 'Water, 30% slower and Wet (Storm Rod and Lamp x2)', ink: 'Ink, Inked 2 s (Stamp x1.5 on shells)', oil: 'Oil, Oiled 3 s (Torch x2)' };
  var MIX_COL = { water: '#2e7fc4', ink: '#1f2d5a', oil: '#6b4a1a' };
  function flagRow(t) { return t.k === 'factory' ? '<button class="btn tm-move" id="flagt" type="button" data-f="flag" aria-label="Move flag: tap a road square in the ring next">Move flag<small>' + (t.flag ? 'a road square in the ring' : 'no road in its ring') + '</small></button>' : ''; }
  function mixRow(t) {
    if (t.k !== 'factory' || t.lvl < 2 || t.fork !== 'a') return '';
    var on = t.mix || 'water';
    return '<p class="aimh">Mix</p><div class="aimrow" role="group" aria-label="Mix">' + BP.MIXES.map(function (m) {
      return '<button class="btn aimb mixb" type="button" data-f="mix-' + m + '" data-mix="' + m + '" aria-pressed="' + (on === m) + '" aria-label="' + esc(MIX_WORD[m]) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="' + MIX_COL[m] + '"/></svg>' + m.charAt(0).toUpperCase() + m.slice(1) + '</button>';
    }).join('') + '</div>';
  }
  // v1.144.0 Free Move: a Move button while it is unused this run
  function moveRow(t) { return BP.canMove(UI.s, t) ? '<button class="btn tm-move" id="movet" type="button" data-f="move" aria-label="Move this tower to a free square, free, once a run">Move<small>free, once a run</small></button>' : ''; }
  function sellBtn(t, sv, more) { var bz = t.q == null && BP.baseAt(UI.s, t.c, t.r), keep = bz ? ', ' + BP.BASES[bz.k].name.replace('Bottle ', '').toLowerCase() + ' stays' : ''; return '<button class="btn tm-sell" id="sell" type="button" data-f="sell" aria-label="Sell for ' + sv + ' gold' + keep + '">Sell<small>+' + sv + ' gold' + (t.fresh ? ', all back' : '') + keep + more + '</small></button>'; }
  // coins fly from the Gold box to the tower (none under reduced motion: the gold number just changes)
  function spent(t) { if (UI.spendFly) { var p = BP.towerPos(t); UI.spendFly(p[0] * UI.tile, p[1] * UI.tile); } }
  // v1.106.0 target modes (elites-routes section 3): 'Shoot first: First | Strongest | Leader' on towers that pick one bug.
  var AIM_WORD = { f: 'the bug nearest its store', s: 'the strongest bug', l: 'Leaders, then Elites,' };
  var AIM_ICON = { f: '<path d="M4 12h12M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    s: '<rect x="3" y="14" width="4" height="7" fill="currentColor"/><rect x="10" y="9" width="4" height="12" fill="currentColor"/><rect x="17" y="3" width="4" height="18" fill="currentColor"/>',
    l: '<path d="M3 19V7l5 5 4-7 4 7 5-5v12z" fill="#c0261f" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/>' };
  function aimRow(t) {
    if (!BP.aimOk(t)) return '';   // v1.144.0 Aim All: any shooter
    var on = t.aim || 'f';
    return '<p class="aimh">Shoot first</p><div class="aimrow" role="group" aria-label="Shoot first">' + [['f', 'First'], ['s', 'Strongest'], ['l', 'Leader']].map(function (x) {
      return '<button class="btn aimb" type="button" data-f="aim-' + x[0] + '" data-aim="' + x[0] + '" aria-pressed="' + (on === x[0]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + AIM_ICON[x[0]] + '</svg>' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  // the build ring: one round button a tower (icon + cost). The first tap picks one and the caption says what it
  // does; a second tap on it builds. Too little gold: the caption says how much it needs.
  function ring(bw, bh) {
    var sel = UI.sel, road = !!sel.path, kit = road ? UI.s.kit.filter(function (k) { return BP.TOWERS[k].road; }) : sel.q != null ? UI.s.kit.filter(function (k) { return BP.TOWERS[k].small; }) : UI.s.kit;
    // v1.124.0 a whole square: its bases too (a Bottle Cap on water), and Sell base on an empty base. A water square
    // with no cap takes the water towers only.
    var whole = !road && sel.q == null, base = whole ? BP.baseAt(UI.s, sel.c, sel.r) : null;
    if (whole && sel.water && !base) kit = kit.filter(function (k) { return BP.WATER_T[k]; });
    var bases = whole ? (UI.s.chBases || BP.ownedBases(UI.save)).filter(function (b) { return BP.canBase(UI.s, b, sel.c, sel.r); }) : [];
    // v1.128.0 on land the bases sit behind one Base button (a ring of their own, with Back); on water the cap shows at once
    var landB = whole && !sel.water && bases.length;
    var items = sel.baseRing && landB ? bases.map(function (b) { return { b: b }; }).concat([{ back: 1 }])
      : kit.map(function (k) { return { k: k }; }).concat(landB ? [{ bmenu: 1 }] : bases.map(function (b) { return { b: b }; })).concat(base ? [{ sell: base }] : []);
    if (!items.length) { UI.sel = null; closeMenu(); toast(sel.water ? 'Water: only a Sprinkler, Rain Barrel or Storm Rod stands here, or any tower on a Bottle Cap.' : 'Only small towers fit a quarter, and none is in your loadout.'); return; }
    var box = boxOf(sel), avoid = avoidBoxes(), slots = PL.ringSlots({ w: bw, h: bh }, box, items.length, avoid);
    var where = road ? 'the road' : sel.q != null ? 'this quarter' : sel.water ? 'this water square' : 'this square';
    var h = '<div class="tm-ring" role="dialog" aria-label="Build on ' + where + '">' + (road ? '<span class="tm-sq" aria-hidden="true" style="left:' + box.x + 'px;top:' + box.y + 'px;width:' + box.w + 'px;height:' + box.h + 'px"></span>' : '');
    items.forEach(function (it, i) {
      var s = slots[i]; if (!s) return;
      var pos = '" style="left:' + (s.x - PL.BTN / 2) + 'px;top:' + (s.y - PL.BTN / 2) + 'px">';
      if (it.bmenu) { h += '<button class="tm-rb bmenu" type="button" data-f="bmenu" aria-label="Bases: ' + bases.map(function (b) { return BP.BASES[b].name; }).join(', ') + pos + '<canvas width="52" height="52" data-base="cork"></canvas><span class="c">Base</span></button>'; return; }
      if (it.back) { h += '<button class="tm-rb bback" type="button" data-f="bback" aria-label="Back to the towers' + pos + '<span class="c">Back</span></button>'; return; }
      if (it.sell) { var sv = BP.baseSellValue(it.sell);
        h += '<button class="tm-rb sellb" type="button" data-f="sellbase" data-sellbase="1" aria-label="Sell the ' + BP.BASES[it.sell.k].name + ', +' + sv + ' gold' + pos + '<canvas width="52" height="52" data-base="' + it.sell.k + '"></canvas><span class="c">+' + sv + '</span></button>'; return; }
      if (it.b) { var B = BP.BASES[it.b], bpoor = UI.s.gold < B.cost, bon = sel.pick === 'base:' + it.b;
        h += '<button class="tm-rb base' + (bpoor ? ' poor' : '') + '" type="button" data-f="base-' + it.b + '" data-base="' + it.b + '" aria-pressed="' + bon + '" aria-label="' + B.name + ' (a base), ' + B.cost + ' gold' + (bpoor ? ', not enough gold' : '') + pos + '<canvas width="52" height="52" data-base="' + it.b + '"></canvas><span class="c">' + B.cost + '</span></button>'; return; }
      var k = it.k, T = BP.TOWERS[k], c = costHere(k), poor = UI.s.gold < c, on = sel.pick === k, no = whole && notHere(k);
      h += '<button class="tm-rb pick' + (poor ? ' poor' : '') + (no ? ' no' : '') + '" type="button" data-f="b-' + k + '" data-k="' + k + '" aria-pressed="' + on + '" aria-label="' + T.name + ', ' + c + ' gold' + (no ? ', ' + no : poor ? ', not enough gold' : '') + pos +
        '<canvas width="52" height="52" data-icon="' + k + '"></canvas><span class="c">' + c + '</span></button>';
    });
    var pk = sel.pick && kit.indexOf(sel.pick) >= 0 ? sel.pick : null, T0 = pk && BP.TOWERS[pk], c0 = pk && costHere(pk), pb = sel.pick && sel.pick.indexOf('base:') === 0 && bases.indexOf(sel.pick.slice(5)) >= 0 ? sel.pick.slice(5) : null;
    // v1.135.0 the caption: the name, then one line of numbers (cost here first); the tower's note is kept for screen readers
    var line = pk ? '<b>' + T0.name + '</b><br><span class="icl">' + ic(W.towerLine(pk).replace(/^\d+ \{coin\}/, c0 + ' {coin}')) + '</span><span class="sr-only"> ' + NOTE[pk] + '</span>' + wetLine(pk) + (whole && notHere(pk) ? '<br>' + notHere(pk) + '.' : BP.atCap(UI.s) ? '<br>Tower limit ' + UI.s.cap + '/' + UI.s.cap + '. Sell one first.' : UI.s.gold < c0 ? '<br>Needs ' + ic((c0 - UI.s.gold) + ' {coin}') + ' more.' : '<br><small>Tap it again to build.</small>')
      : pb ? '<b>' + BP.BASES[pb].name + '</b> \u00b7 a base<br><span class="icl">' + ic(BP.BASES[pb].cost + ' {coin} \u00b7 ' + W.BASES[pb]) + '</span><span class="sr-only"> ' + BP.BASES[pb].text + '</span>' + (UI.s.gold < BP.BASES[pb].cost ? '<br>Needs ' + ic((BP.BASES[pb].cost - UI.s.gold) + ' {coin}') + ' more.' : '<br><small>Tap it again to place it.</small>')
      : sel.baseRing && landB ? '<b>Bases</b><br>A base goes under a tower and stays when you sell it. Tap one to read it, again to place it.' : '<b>' + (road ? 'A road square' : sel.q != null ? 'A free quarter' : base ? 'On a ' + BP.BASES[base.k].name : sel.water ? 'A water square' : 'Build a tower') + '</b><br>' + (road ? 'Only a Snap Trap goes here. ' : sel.q != null ? 'Small towers only. ' : sel.water && !base ? 'Water towers only, or a Bottle Cap first. ' : '') + 'Tap one to read it, again to build.';
    // v1.127.0 a special square says its rule first; v1.148.0 (floor tips) from data/places.js, and with a tower
    // picked, what that tower gets here ('Here: +25% fire rate', or 'Here: nothing for a Pin')
    var spk = sel.q == null ? placeAt(sel.c, sel.r) : null;
    if (spk) { var fx = pk && spk.fx ? spk.fx(pk, UI.s) : null;
      line = '<span class="sqk"><b>' + spk.name + '</b>: ' + esc(spk.tip()) + (pk && spk.fx ? '<br><span class="sqfx">' + (fx ? 'Here: ' + esc(fx) : 'Here: nothing for a ' + esc(BP.TOWERS[pk].name)) + '</span>' : '') + '</span><br>' + line; }
    h += '<p class="tm-cap" aria-live="polite">' + line + '</p></div>';
    menuEl.innerHTML = h;
    iconAll(menuEl);
    menuEl.querySelectorAll('canvas[data-base]').forEach(function (c) { var g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); UI.drawBase(g, c.dataset.base, 13, 13, 24); });
    var cap = menuEl.querySelector('.tm-cap'), btns = slots.slice(0, items.length).map(function (s) { return { x: s.x - PL.BTN / 2, y: s.y - PL.BTN / 2, w: PL.BTN, h: PL.BTN }; });
    placeCap(cap, bw, bh, btns.concat([box], avoid));
    menuEl.querySelectorAll('.tm-rb.pick').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k;
        if (UI.sel.pick !== k) { UI.sel.pick = k; refresh(); return; }
        if (whole && notHere(k)) { tell(BP.TOWERS[k].name + ': ' + notHere(k) + '.'); return; }
        if (UI.s.gold < costHere(k)) { tell(BP.TOWERS[k].name + ' needs ' + costHere(k) + ' gold.'); return; }
        buy(k);
      };
    });
    var bm = menuEl.querySelector('.tm-rb.bmenu'); if (bm) bm.onclick = function () { UI.sel.baseRing = 1; UI.sel.pick = null; refresh(); var f = menuEl.querySelector('.tm-rb.base'); if (f) f.focus({ preventScroll: true }); };
    var bb = menuEl.querySelector('.tm-rb.bback'); if (bb) bb.onclick = function () { UI.sel.baseRing = 0; UI.sel.pick = null; refresh(); var f = menuEl.querySelector('.tm-rb.bmenu'); if (f) f.focus({ preventScroll: true }); };
    menuEl.querySelectorAll('.tm-rb.base').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.base, B = BP.BASES[k];
        if (UI.sel.pick !== 'base:' + k) { UI.sel.pick = 'base:' + k; refresh(); return; }
        if (UI.s.gold < B.cost) { tell(B.name + ' needs ' + B.cost + ' gold.'); return; }
        if (BP.placeBase(UI.s, k, UI.sel.c, UI.sel.r)) {
          UI.sel = { tile: 1, c: UI.sel.c, r: UI.sel.r, water: UI.sel.water };   // the ring stays: now a tower for it
          tell(B.name + ' placed. Now pick a tower for it. ' + UI.s.gold + ' gold left.'); saveRun(); refresh();
          var f = menuEl.querySelector('.tm-rb.pick'); if (f) f.focus({ preventScroll: true });
        }
      };
    });
    var sb = menuEl.querySelector('.tm-rb.sellb');
    if (sb) sb.onclick = function () { var nm = BP.BASES[base.k].name, v = BP.sellBase(UI.s, sel.c, sel.r); UI.sel = null; tell(nm + ' sold for ' + v + ' gold.'); saveRun(); refresh(); cv.focus({ preventScroll: true }); };
  }
  // v1.148.0 (floor tips) a tapped special road square with nothing to build: a small bubble with its one line
  function tipCard(bw, bh) {
    var p = placeAt(UI.sel.c, UI.sel.r); if (!p) { UI.sel = null; closeMenu(); return; }
    menuEl.innerHTML = '<div class="tm-pop ptb" role="dialog" aria-label="' + esc(p.name + ': ' + p.tip()) + '"><canvas width="44" height="44" data-place="' + p.id + '" aria-hidden="true"></canvas><p><b>' + esc(p.name) + '</b>' + esc(p.tip()) + '</p><span class="tm-arrow" aria-hidden="true"></span></div>';
    var cv2 = menuEl.querySelector('canvas[data-place]'); if (window.BugPathLib && BugPathLib.icon) { cv2.width = 60; cv2.height = 60; BugPathLib.icon(cv2, 'place', p.id); }
    placeCard(menuEl.firstElementChild, boxOf(UI.sel), bw, bh);
    tell(p.name + ': ' + p.tip());
  }
  // v1.148.0 (floor tips) the first stage with a place kind: a small card at the stage start, once a kind ever
  // (save.pt: a bit per DATA.PLACES index). It sits at the board's top or bottom, never over the next-wave list;
  // It never takes a tap (the tap goes on to the board): the first tap on the board or the first wave closes it.
  var pnEl = null;
  UI.placeNew = function () {
    var D = window.BugPathData; if (!D.placesOn || !UI.s) return;
    var bits = UI.save.pt || 0, nw = D.placesOn(UI.s.map).filter(function (p) { return !(bits & (1 << D.PLACES.indexOf(p))); });
    if (!nw.length) return;
    nw.forEach(function (p) { bits |= 1 << D.PLACES.indexOf(p); }); UI.save.pt = bits; write();
    if (!pnEl) { pnEl = document.createElement('div'); pnEl.id = 'pnew'; pnEl.className = 'pnew'; pnEl.setAttribute('role', 'note'); pnEl.setAttribute('aria-labelledby', 'pnew-h'); $('wrap').appendChild(pnEl); }
    pnEl.innerHTML = '<h3 id="pnew-h">New on this stage</h3>' + nw.map(function (p) {
      return '<p class="pnr" data-k="' + p.id + '"><canvas width="60" height="60" data-place="' + p.id + '" aria-hidden="true"></canvas><span><b>' + esc(p.name) + '</b>' + esc(p.tip()) + '</span></p>'; }).join('') +
      '<p class="pnx">It goes at your first tap or wave.</p>';
    pnEl.hidden = false; UI.bugNewClose();   // review fix 1: this card goes first (the wave's tips stay in the list and for screen readers)
    pnEl.querySelectorAll('canvas[data-place]').forEach(function (c) { if (window.BugPathLib && BugPathLib.icon) BugPathLib.icon(c, 'place', c.dataset.place); });
    // top or bottom of the board: the first that misses the next-wave list (and the toast at the top)
    var nl = $('nwl'), wr = $('wrap').getBoundingClientRect(), bh = UI.tile * UI.s.rows, h = pnEl.offsetHeight;
    var L = nl && !nl.hidden ? nl.getBoundingClientRect() : null, ys = [bh - h - 6, 6];
    clearTimeout(toast.h); toastEl.textContent = '';   // the card names the stage's news; the start toast would sit under it
    var y = ys.filter(function (v) { return !L || v + wr.top + h <= L.top - 2 || v + wr.top >= L.bottom + 2; })[0];
    pnEl.style.top = Math.max(2, y != null ? y : 6) + 'px';
    tell('New on this stage. ' + nw.map(function (p) { return p.name + ': ' + p.tip(); }).join(' '));
  };
  UI.placeNewClose = function () { if (pnEl) pnEl.hidden = true; };
  // v1.158.1 (rain-marks) a spark or bolt tower in the ring, once bugs can get Wet (the Garden on): what Wet does to its hits
  function wetLine(k) { var kd = BP.TOWERS[k].kind; return (kd === 'spark' || kd === 'bolt' || kd === 'mirror') && UI.s && BP.worldOf(UI.s.map).id >= 2 ? '<br><span class="wetx">' + ic('{wet}') + ' Wet bugs: x' + BP.COMBO.wetSpark + '</span>' : ''; }
  // v1.148.0 the place on a square of this run (data/places.js), or null
  function placeAt(c, r) { var D = window.BugPathData; return D.placeAt ? D.placeOf(D.placeAt(UI.s, c, r)) : null; }
  UI.placeAt = placeAt;
  function costHere(k) { var sel = UI.sel || {}; return sel.c != null && sel.q == null && !sel.path ? BP.buildCost(UI.s, k, sel.c, sel.r) : BP.costOf(UI.s, k); }
  // v1.124.0 why a tower in the loadout cannot go on the picked square ('' when it can, gold aside)
  function notHere(k) {
    var T = BP.TOWERS[k];
    if (T.rooms && T.rooms.indexOf(BP.worldOf(UI.s.map).id) < 0) return 'only in the Garage and the Roof';
    if (T.one && UI.s.towers.some(function (t) { return t.k === k; })) return 'one ' + T.name + ' a map';
    return '';
  }
  var WATER_SAY = { sprinkler: 'push +0.3', barrel: 'splash +0.3', rod: '+1 jump to wet bugs' };
  UI.waterSay = WATER_SAY;
  // the caption: a bar across the board, top first, else bottom, else the nearest row clear of the buttons
  function placeCap(cap, bw, bh, boxes) {
    var H = cap.offsetHeight, ys = [4, bh - 4 - H];
    for (var y = 4; y <= bh - 4 - H; y += 6) ys.push(y);
    for (var i = 0; i < ys.length; i++) {
      var r = { x: 4, y: ys[i], w: bw - 8, h: H };
      if (!boxes.some(function (b) { return PL.hit(r, b); })) { cap.style.top = ys[i] + 'px'; return; }
    }
    // nothing clear (a tall list beside a full ring): keep off the buttons and the square, over the list
    for (var j = 0; j < ys.length; j++) {
      var r2 = { x: 4, y: ys[j], w: bw - 8, h: H };
      if (!boxes.slice(0, -1).some(function (b) { return PL.hit(r2, b); })) { cap.style.top = ys[j] + 'px'; return; }
    }
    cap.style.top = '4px';
  }
  // a split square: its 4 quarters in a card beside it (a free one opens the ring round that quarter)
  function quarterCard(bw, bh) {
    var sel = UI.sel;
    var qs = [0, 1, 2, 3].map(function (q) {
      var lane = !!UI.s.laneQ[sel.c + ',' + sel.r + ',' + q], t = BP.towerAt(UI.s, sel.c, sel.r, q);
      return '<button class="btn quarter' + (lane ? ' lane' : t ? ' has' : '') + '" type="button" data-f="q' + q + '" data-q="' + q + '"' + (lane ? ' disabled' : '') +
        ' aria-label="Quarter ' + (q + 1) + ': ' + UI.quarterSay(sel.c, sel.r, q) + '">' + (lane ? 'path<small>no build</small>' : t ? BP.TOWERS[t.k].name : 'free') + '</button>';
    }).join('');
    menuEl.innerHTML = '<div class="tm-pop tm-q" role="dialog" aria-label="Split square: 4 quarters"><div class="quarters" role="group" aria-label="The 4 quarters of this square">' + qs + '</div>' +
      '<p class="say"><b>Split square:</b> tap a free quarter, then a small tower (' + UI.s.kit.filter(function (k) { return BP.TOWERS[k].small; }).map(function (k) { return BP.TOWERS[k].name; }).join(', ') + '). Big towers need a whole square.</p><span class="tm-arrow" aria-hidden="true"></span></div>';
    placeCard(menuEl.firstElementChild, boxOf(sel), bw, bh);
    menuEl.querySelectorAll('.quarter').forEach(function (b) { b.onclick = function () { UI.pickQuarter(sel.c, sel.r, +b.dataset.q); }; });
  }
  // gold came in or went out: the buy buttons follow (ui/main.js calls this each time the gold changes)
  UI.menuGold = function () {
    if (!UI.sel || !UI.s) return;
    if (UI.sel.tower) {
      var t = UI.sel.tower, up = $('up');
      if (up) { var uc = BP.upCost(t, UI.s); up.disabled = uc == null || UI.s.gold < uc; }
      menuEl.querySelectorAll('.fcard').forEach(function (b) { var fc = BP.upCost(t, UI.s, b.dataset.side); b.disabled = fc == null || UI.s.gold < fc; });
    } else if (menuEl.querySelector('.tm-rb')) {
      var cost = function (b) { return b.dataset.k ? costHere(b.dataset.k) : b.dataset.base && !b.dataset.sellbase ? BP.BASES[b.dataset.base].cost : 0; };
      var poorNow = [].map.call(menuEl.querySelectorAll('.tm-rb'), function (b) { return UI.s.gold < cost(b); }).join();
      if (poorNow !== [].map.call(menuEl.querySelectorAll('.tm-rb'), function (b) { return b.classList.contains('poor'); }).join()) menu();
    }
  };
  function buy(k) {
    if (!UI.sel || UI.mode !== 'play') return;
    var road = !!UI.sel.path;
    if (!road && !UI.sel.tile) return;
    if (BP.atCap(UI.s)) { toast('Tower limit ' + UI.s.cap + '/' + UI.s.cap + '. Sell one first.'); tell('Tower limit: ' + UI.s.cap + ' towers. Sell one to build another.'); return; }   // v1.144.1
    var t = BP.build(UI.s, k, UI.sel.c, UI.sel.r, road ? undefined : UI.sel.q);
    if (t) { UI.sel = null; tell(BP.TOWERS[k].name + ' built' + (road ? ' on the road' : BP.onWaterSq(UI.s, t) ? ' on water' : '') + '. ' + UI.s.gold + ' gold left.'); spent(t); saveRun(); cv.focus({ preventScroll: true }); }
    refresh();
  }
  function nextNote() {
    if (!UI.s || UI.s.running || UI.s.over || UI.mode !== 'play') return '';
    var w = UI.s.wave + 1, ks = BP.newKinds(UI.s, w), boss = BP.bossOf(UI.s, w);
    var parts = BP.wavesOf(UI.s)[w - 1].map(function (g) { return g[1] + ' ' + plural(BP.BUGS[g[0]].name, g[1]); });
    var tips = ks.map(function (k) { return TIPS[k]; }).filter(Boolean);
    if (boss && ks.indexOf(boss) < 0) tips.push(TIPS[boss]);
    if (boss && BP.elderOn(UI.s.map) && ELDER_TIP[boss]) tips.push(ELDER_TIP[boss]);   // v1.130.0 an Elder's tip
    var T = BP.MAPS[UI.s.map].tiers; if (T && w === T.from) tips.push(T.per20[1] ? 'Elites and Leaders from this wave.' : 'Elites from this wave: x' + BP.TIER_HP[2] + ' health, x' + BP.TIER_GOLD[2] + ' gold.');   // elites-mid: the stage's first tier wave
    if (w === 1) (BP.COMBOS || []).forEach(function (c, i) { if (c.stage === UI.s.map && !((UI.save.cb || 0) & (1 << i))) tips.push(c.tip); });   // v1.130.0 the teaching stage's combo tip (until it is found)
    var ht = hitTip(BP.wavesOf(UI.s)[w - 1].map(function (g) { return g[0]; }));
    // v1.126.0 hidden tags: '3 hidden Roaches.' (the bugs that come hidden this wave; Shades are hidden anyway)
    var hd = BP.waveList(UI.s).rows.filter(function (r) { return r.hid && !BP.BUGS[r.k].hide; }).map(function (r) { return r.n + ' hidden ' + plural(BP.BUGS[r.k].name, r.n); });
    // v1.139.0 packs: '8 Hoppers and 6 Beetles come together, in one pack.'
    var pks = BP.packList(UI.s.map, w).map(function (p) { return p.map(function (g) { return g[1] + ' ' + plural(BP.BUGS[g[0]].name, g[1]); }).join(' and ') + ' come together, in one pack.'; });
    if (boss && BP.BUGS[boss].dig && UI.s.map === MOLE_HILL) tips.push(DIG_TIP);   // v1.139.0 Mole Hill stays a Stamp stage (the user's ok)
    UI.nextTips = { w: w, ks: ks.filter(function (k) { return TIPS[k]; }).concat(boss && ks.indexOf(boss) < 0 && TIPS[boss] ? [boss] : []), more: tips.filter(function (t) { return ks.concat([boss]).every(function (k) { return TIPS[k] !== t; }); }).concat(hd.length ? [hd.join(', ') + ': a Lamp shows them.'] : []) };
    return '<b>Wave ' + w + ':</b> ' + parts.join(', ') + '.' + (pks.length ? ' ' + pks.join(' ') : '') + (hd.length ? ' ' + hd.join(', ') + ': a Lamp shows them.' : '') + (tips.length ? ' ' + tips.join(' ') : '') + (ht ? ' ' + ht : '');
  }
  // Bug Path review fix 1: a short screen (760 px tall or less) has no room for the tip line under the board, so before a
  // wave with something new (a new bug, a boss, Elites, a combo, hidden bugs) its tips come as a card on the board, once a
  // wave. A tap on the board (taps go through it, as on the first-time card) or Start closes it. The tip line stays for screen readers (sr-only, not hidden).
  var bnEl = null;
  function bugNew() {
    var N = UI.nextTips; if (!UI.compact || !N || !(N.ks.length || N.more.length) || UI.mode !== 'play' || UI.s.running || UI.s.over) return;
    var id = UI.s.map + ':' + N.w + ':' + (UI.s.ch || 0); if (UI.bugNewFor === id) return;
    if ($('pnew') && !$('pnew').hidden) return;   // the stage's own first-time card goes first
    UI.bugNewFor = id;
    if (!bnEl) { bnEl = document.createElement('div'); bnEl.id = 'bnew'; bnEl.className = 'pnew bnew'; bnEl.setAttribute('role', 'note'); bnEl.setAttribute('aria-labelledby', 'bnew-h'); $('wrap').appendChild(bnEl); }
    bnEl.innerHTML = '<h3 id="bnew-h">Wave ' + N.w + ': new</h3>' + N.ks.map(function (k) {
      return '<p class="pnr" data-k="' + k + '"><canvas width="60" height="60" data-k="' + k + '" aria-hidden="true"></canvas><span>' + esc(TIPS[k]) + '</span></p>'; }).join('') +
      N.more.map(function (t) { return '<p class="bnm">' + esc(t) + '</p>'; }).join('') + '<p class="pnx">It goes at your first tap or wave.</p>';
    bnEl.hidden = false;
    bnEl.querySelectorAll('canvas[data-k]').forEach(function (c) { if (window.BugPathLib && BugPathLib.icon) BugPathLib.icon(c, 'bug', c.dataset.k); });
    var nl = $('nwl'), wr = $('wrap').getBoundingClientRect(), bh = UI.tile * UI.s.rows, h = bnEl.offsetHeight;
    var L = nl && !nl.hidden ? nl.getBoundingClientRect() : null, ys = [6, bh - h - 6];
    var y = ys.filter(function (v) { return !L || v + wr.top + h <= L.top - 2 || v + wr.top >= L.bottom + 2; })[0];
    bnEl.style.top = Math.max(2, y != null ? y : 6) + 'px';
  }
  UI.bugNewClose = function () { if (bnEl) bnEl.hidden = true; };

  var MOLE_HILL = 10, DIG_TIP = UI.DIG_TIP = 'Dig boss: Stamp hits it when it pops up.';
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
    var mkn = UI.s ? BP.markCount(UI.s.mk) : 0, mh = $('mkhud');   // v1.129.0 the run's marks
    if (mh) { mh.hidden = !mkn; mh.textContent = mkn ? '\u25c6' + mkn : ''; mh.setAttribute('aria-label', mkn + (mkn === 1 ? ' mark' : ' marks')); }
    $('lives-box').classList.toggle('low', !!UI.s && UI.s.lives <= 5);
    var cb = $('cap-box'), cap = UI.s && UI.s.ch && UI.s.cap;   // v1.144.1 a Challenge's tower limit: Towers 7/9
    cb.hidden = !cap; if (cap) { $('caphud').textContent = UI.s.towers.length + '/' + cap; cb.classList.toggle('full', BP.atCap(UI.s)); cb.setAttribute('aria-label', 'Towers: ' + UI.s.towers.length + ' of ' + cap); }
  }
  // The Start button. Review fix 12: once a wave's last bug is out it calls the next wave early: 'Wave 8 +7' (the gold
  // left to get for calling now, after Lean Purse; it counts down each second). UI.egShown: the value on show (frame).
  function earlyNow() { var s = UI.s; return UI.mode === 'play' && s && BP.canCall(s) ? Math.floor(BP.earlyGold(s) * (1 - (s.mkGold || 0)) + 1e-9) : -1; }
  function startView() {
    var can = UI.mode === 'play' && UI.s && !UI.s.running && !UI.s.over, eg = earlyNow();
    UI.egShown = eg;
    startBtn.disabled = !can && eg < 0;
    startBtn.classList.toggle('early', eg >= 0);
    if (eg >= 0) {
      startL.innerHTML = 'Wave ' + (UI.s.wave + 1) + ' <b class="eg">+' + eg + '</b>';
      startBtn.setAttribute('aria-label', 'Call wave ' + (UI.s.wave + 1) + ' early: ' + eg + ' gold more');
      return;
    }
    startBtn.removeAttribute('aria-label');
    startL.textContent = UI.s && UI.s.over ? (UI.s.ch ? (UI.s.won ? 'Challenge held' : 'Challenge lost') : UI.s.won ? 'Stage held' : 'Stage lost') : UI.s && UI.s.running ? 'Wave ' + UI.s.wave + ' of ' + UI.s.waves :   // v1.151.0 (it said 'coming' while the wave was on)
      (UI.compact || NC() > 7 ? 'Wave ' : 'Start wave ') + (UI.s ? Math.min(UI.s.wave + 1, UI.s.waves) : 1);
  }
  UI.earlyNow = earlyNow; UI.startView = startView;
  function refresh() {
    hud();
    startView();
    // Bug Path review fix 3: one button cycles 1x, 2x, 3x (pressed: faster than 1x)
    speedBtn.textContent = UI.speed + 'x';
    speedBtn.setAttribute('aria-pressed', UI.speed > 1 ? 'true' : 'false');
    speedBtn.setAttribute('aria-label', 'Speed ' + UI.speed + 'x. Tap for ' + (UI.speed % 3 + 1) + 'x');
    nextEl.innerHTML = nextNote();
    nextList();
    nextEl.classList.toggle('sr-only', UI.compact);   // review fix 1 (it was hidden on short screens, for screen readers too)
    nextEl.hidden = false;
    if (UI.compact && UI.mode === 'play' && UI.s && !UI.s.running) bugNew(); else if (!UI.compact || UI.mode !== 'play') UI.bugNewClose();
    // Bug Path review bug 10: the app's "New version ready" bar waits for the wave to end (bugpath.css body.bp-wave)
    document.body.classList.toggle('bp-wave', !!(UI.s && UI.s.running && !UI.s.over && UI.mode !== 'pick'));
    UI.shownGold = UI.s ? UI.s.gold : -1;
    menu();
    if (UI.chRefresh) UI.chRefresh();   // v1.140.0 Challenge: the Hint button, the ghost, the HUD flag
    draw();
  }
  function tell(t) { live.textContent = UI.tidy(t); }
  // v1.130.0 Elder tips; a new combo's first-time banner (once a save: save.cb, a bit per COMBOS index)
  var ELDER_TIP = UI.ELDER_TIP = { stag: 'Elder Stag Beetle: shields come back every 3 s.', mother: 'Elder Moth Mother: her Dust hides bugs near her.', king: 'Elder Roach King: he feasts once a second.' };
  UI.comboNew = function (id) {
    var i = (BP.COMBOS || []).map(function (c) { return c.id; }).indexOf(id); if (i < 0) return;
    var bit = 1 << i; if ((UI.save.cb || 0) & bit) return;
    UI.save.cb = (UI.save.cb || 0) | bit; write();
    var c = BP.COMBOS[i]; if (UI.addFx) UI.addFx('banner', 2.0, { title: c.name, sub: 'NEW COMBO' });
    toast('New combo: ' + c.name); tell('New combo: ' + c.name + '. ' + c.text);
  };
  function toast(t) {
    toastEl.textContent = UI.tidy(t); clearTimeout(toast.h);
    toast.h = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }

  // ---- the world select (bug-path-2/bp2-world mock): a card a world, its stages as chips with stars,
  // locked worlds 'Coming soon', and the Tower tree button with your Crumbs.
  var STAR = '\u2605', STAR0 = '\u2606';   // Bug Path review fix 14: a lit star is filled, an unlit one an outline
  function starRow(n) { return '<span class="stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i' + (i < n ? ' class="on"' : '') + '>' + (i < n ? STAR : STAR0) + '</i>'; }).join('') + '</span>'; }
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
  // v1.131.1 a tower's icon (the Library's drawing) on the tree and the loadout: a canvas filled by drawIcs
  function towerIc(k, px) { px = px || 30; return '<canvas class="tic" width="' + px * 2 + '" height="' + px * 2 + '" style="width:' + px + 'px;height:' + px + 'px" data-tic="' + k + '" aria-hidden="true"></canvas>'; }
  function drawIcs(root) {
    root.querySelectorAll('canvas[data-tic]').forEach(function (c) {
      var g = c.getContext('2d'), h = c.width / 2; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, h, h);
      drawTower(g, c.dataset.tic, h / 2, h / 2, h * 0.93, 0); UI.icsDrawn = (UI.icsDrawn || 0) + 1;
    });
  }
  function treeView() {
    mapsEl.className = 'maps tree';
    var B = BP.TREE[treeBr], spent = BP.treeSpent(UI.save.tree);
    var tabs = '<div class="ttabs" role="group" aria-label="Branches">' + BP.BRANCHES.map(function (br) {
      var n = BP.TREE[br].rows.filter(function (r, i) { return UI.save.tree[BP.treeKey(br, i)]; }).length;
      var shut = br !== 'common' && BP.owned(UI.save).indexOf(br) < 0;
      return '<button class="btn ttab" type="button" data-br="' + br + '" aria-pressed="' + (br === treeBr) + '"' + (shut ? ' disabled title="Opens with ' + BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name + '"' : '') + '>' + BP.TREE[br].name + '<small>' + (shut ? BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name.replace('The ', '') : n + '/' + BP.TREE[br].rows.length) + '</small></button>';
    }).join('') + '</div>';
    var head = treeBr === 'common' ? '' : '<div class="trh">' + towerIc(treeBr, 40) + '<b>' + BP.TOWERS[treeBr].name + '</b><small>' + BP.WORLDS[(BP.TOWER_WORLD[treeBr] || 1) - 1].name + '</small></div>' +   // v1.131.1 the tower's icon on top of its tree
      '<p class="trl">Level 2 <b>' + BP.TOWERS[treeBr].ups[0].name + '</b> <span class="icl">' + ic(BP.TOWERS[treeBr].ups[0].cost + ' {coin} \u00b7 ' + W.upLine(treeBr, 1)) + '</span></p>' + rangeBox(treeBr);   // v1.135.0 the first upgrade, the range preview
    var rows = B.rows.map(function (row, i) {
      var key = BP.treeKey(treeBr, i), got = UI.save.tree[key], prev = i === 0 || !!UI.save.tree[BP.treeKey(treeBr, i - 1)];
      var can = BP.canBuyRow(UI.save, treeBr, i), cost = BP.rowCost(treeBr, i), three = row.length === 3;   // v1.144.0 a 3-pick row
      var state = got ? 'bought' : !prev ? 'opens after row ' + i : can ? cost + ' crumbs: tap a side' : cost + ' crumbs';
      return '<div class="trow' + (got ? ' got' : '') + (three ? ' three' : '') + '"><p class="th">Row ' + (i + 1) + (three ? ' <span class="p3">pick 1 of 3</span>' : '') + ' <small>' + state + '</small></p><div class="pair">' +
        row.map(function (box, j) {
          var side = 'abc'[j], on = got === side, dis = got ? false : !can;
          return '<button class="btn side" type="button" data-row="' + i + '" data-side="' + side + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') +
            ' aria-label="' + box.name + ': ' + box.text + (box.fork ? ', helps ' + box.fork.toUpperCase() + ' ' + BP.FORKS[treeBr][box.fork].name : '') + (on ? ', picked' : got ? ', tap to swap' : can ? ', buy for ' + cost + ' crumbs' : '') + '"><b>' + box.name + (box.fork ? ' <i class="fk" title="Helps the ' + BP.FORKS[treeBr][box.fork].name + ' side">' + box.fork.toUpperCase() + '</i>' : '') + '</b><small class="icl" data-long="' + esc(box.name + ': ' + box.text) + '">' + (W.TREE[box.id] ? ic(W.TREE[box.id]) : UI.tidy(box.text)) + '</small></button>';   // v1.135.0 the icon line; the sentence on a long press and in aria-label
        }).join('') + '</div></div>';
    }).join('');
    // v1.133.1 two respecs: this branch only (its rows, 70% of what it cost) and all; each asks for a second tap
    var bsp = BP.branchSpent(UI.save.tree, treeBr), bnm = B.name;
    mapsEl.innerHTML = tabs + head + rows + '<div class="rsp">' +
      '<button class="btn" id="respec-br" type="button"' + (bsp ? '' : ' disabled') + ' aria-label="' + (respecArm === 'br' ? 'Tap again: ' + bnm + ' rows back, ' + Math.floor(bsp * BP.RESPEC) + ' crumbs' : 'Respec ' + bnm + ' only, 70% of its ' + bsp + ' crumbs back') + '">' +
      (respecArm === 'br' ? 'Tap again: ' + ic('+' + Math.floor(bsp * BP.RESPEC) + ' {crumb}') : 'Respec ' + bnm + '<small>' + ic('+' + Math.floor(bsp * BP.RESPEC) + ' {crumb} (70%)') + '</small>') + '</button>' +
      '<button class="btn" id="respec" type="button"' + (spent ? '' : ' disabled') + ' aria-label="' + (respecArm === 'all' ? 'Tap again: every row back, ' + Math.floor(spent * BP.RESPEC) + ' crumbs' : 'Respec all, 70% of ' + spent + ' crumbs back') + '">' +
      (respecArm === 'all' ? 'Tap again: ' + ic('+' + Math.floor(spent * BP.RESPEC) + ' {crumb}') : 'Respec all<small>' + ic('+' + Math.floor(spent * BP.RESPEC) + ' {crumb} (70%)') + '</small>')   // v1.135.0 the icon style + '</button></div>';
    drawIcs(mapsEl); drawRange(mapsEl);
    pnText.textContent = UI.save.crumbs + ' crumbs. Each box helps one tower. Swap sides free between runs; a run keeps the tree it began with.';
    mapsEl.querySelectorAll('.ttab').forEach(function (b) { b.onclick = function () { treeBr = b.dataset.br; respecArm = false; treeView(); }; });
    mapsEl.querySelectorAll('.side').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.row, sd = b.dataset.side, box = BP.TREE[treeBr].rows[i]['abc'.indexOf(sd)];
        if (UI.save.tree[BP.treeKey(treeBr, i)]) { BP.pickSide(UI.save, treeBr, i, sd); tell(box.name + ' picked.'); }
        else if (BP.buyRow(UI.save, treeBr, i, sd)) tell(box.name + ' bought. ' + UI.save.crumbs + ' crumbs left.');
        respecArm = false; write(); treeView();
        var f = mapsEl.querySelector('.side[data-row="' + i + '"][data-side="' + sd + '"]'); if (f) f.focus({ preventScroll: true });
      };
    });
    $('respec').onclick = function () {
      if (respecArm !== 'all') { respecArm = 'all'; treeView(); $('respec').focus({ preventScroll: true }); return; }
      var back = BP.respec(UI.save); respecArm = false; write(); tell('Tree cleared: ' + back + ' crumbs back.'); treeView();
    };
    $('respec-br').onclick = function () {
      if (respecArm !== 'br') { respecArm = 'br'; treeView(); $('respec-br').focus({ preventScroll: true }); return; }
      var back = BP.respecBranch(UI.save, treeBr); respecArm = false; write(); tell(bnm + ' cleared: ' + back + ' crumbs back.'); treeView();
      var f = $('respec'); if (f) f.focus({ preventScroll: true });
    };
  }

  // ---- the loadout: with more than 6 towers you take 6 into a stage. The world's required towers
  // (BP.REQUIRED) sit first with a pin and cannot be taken off; you pick the rest.
  UI.kitFor = 0; UI.kitPick = []; UI.mkPick = 0;
  // v1.129.0 Swarm marks (design bug-path-2/swarm): an icon a mark, the world's real numbers, the best-marks badge.
  var MK_SVG = {
    hide: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15c0-5 3.6-9 8-9s8 4 8 9z" fill="#5d8fd6" stroke="#1d3a66" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v9M8 8l1.5 7M16 8l-1.5 7" stroke="#1d3a66" stroke-width="1.6"/><path d="M3 15h18v2H3z" fill="#1d3a66"/></svg>',
    swarm: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><g fill="#3d2a10"><ellipse cx="6" cy="14" rx="3" ry="2.2"/><ellipse cx="12" cy="9" rx="3" ry="2.2"/><ellipse cx="18" cy="14" rx="3" ry="2.2"/></g></svg>',
    call: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#e0a800" stroke-width="2.6"/><path d="M12 6.5l1.7 3.6 3.9.4-2.9 2.6.9 3.9L12 15l-3.5 2 .9-3.9-2.9-2.6 3.9-.4z" fill="#e0a800" stroke="#5a3d00" stroke-width="1"/></svg>',
    feet: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="#c0392b" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    purse: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#f2c230" stroke="#5a3d00" stroke-width="2"/><path d="M5 19L19 5" stroke="#5a3d00" stroke-width="2.6" stroke-linecap="round"/></svg>'
  };
  function markSay(k, wid) {
    var M = BP.markSize(wid), p = function (v) { return UI.num(Math.round(v * 1000) / 10) + '%'; };
    if (k === 'hide') return 'Bugs +' + p(M.hp) + ' health (bosses too)';
    if (k === 'swarm') return '+' + p(M.more) + ' more bugs a wave (not bosses). The extra bugs pay no gold';
    if (k === 'call') return '+' + M.e + ' Elite' + (M.l ? ' and +' + M.l + ' Leader' : '') + ' per 20 bugs from wave 6, at plain gold';
    if (k === 'feet') return 'Bugs walk ' + p(M.sp) + ' faster';
    return p(M.gold) + ' less gold from bugs and waves';
  }
  // the best-marks badge: a diamond with the number; 0 = dashed; 5 = dark red with a gold ring
  function markBadge(n) { return '<span class="mkd' + (n ? '' : ' zero') + (n >= 5 ? ' max' : '') + '" aria-hidden="true">\u25c6' + (n || '') + '</span>'; }
  UI.markBadge = markBadge; UI.markSay = markSay; UI.MK_SVG = MK_SVG;
  // v1.136.0 kit aid (design bug-path-2/kit-aid): a chip a threat this stage has (BP.kitAid), green when a pick answers
  // it. Colour is never alone: a tick, an '!' or a dash, and the words in aria-label. Not a lock: Start still works.
  var KA_IC = { fly: 'wing', shell: 'shell', hide: 'eye', fast: 'snail', heal: 'heart', boss: 'crown', fboss: 'crown', web: 'web', stink: 'stink', click: 'jolt', gnaw: 'gnaw', spray: 'spray' };
  var KA_DIS = { web: 1, stink: 1, click: 1, gnaw: 1, spray: 1 };   // v1.149.0 a trouble-bug chip shows only on a stage that has that bug
  function kaName(w) { return w.indexOf('base:') === 0 ? BP.BASES[w.slice(5)].name + ' base' : BP.TOWERS[w].name; }   // 'Magnifier base': why Hidden is green with no Lamp
  function kitAidRow(kit) {
    var rows = BP.kitAid(UI.save, UI.kitFor, kit, UI.mkPick || 0).filter(function (r) { return !KA_DIS[r.k] || r.n; }), bad = rows.filter(function (r) { return r.st === 'no'; }).map(function (r) { return r.name; }), yet = rows.filter(function (r) { return r.st === 'none'; }).map(function (r) { return r.name; });
    return '<div class="kaid"><p class="kah">This stage <small>' + (bad.length ? bad.join(', ') + ': nothing answers' : yet.length ? 'your picks answer every threat they can' : 'your picks answer every threat') + (yet.length ? ' \u00b7 ' + yet.join(', ') + ': no tower yet' : '') + '</small></p><div class="kar" role="list" aria-label="Threats on this stage">' +
      rows.map(function (r) {
        var say = r.name + ': ' + (r.st === 'off' ? 'none on this stage' : r.n + ' on this stage, ' + (r.st === 'none' ? 'no tower for it yet' : r.who.length ? 'answered by ' + r.who.map(kaName).join(', ') : 'nothing in your picks answers them'));
        return '<span class="ka ' + r.st + '" role="listitem" data-k="' + r.k + '" aria-label="' + esc(say) + '"><i aria-hidden="true">' + (r.st === 'ok' ? '\u2713' : r.st === 'no' ? '!' : r.st === 'none' ? '?' : '\u2013') + '</i>' +
          '<span aria-hidden="true">' + ic('{' + KA_IC[r.k] + '}') + '</span><b aria-hidden="true">' + r.name + '</b>' + (r.n ? '<small aria-hidden="true">' + r.n + '</small>' : '') + (r.st === 'none' ? '<em aria-hidden="true">no tower yet</em>' : '') + '</span>';
      }).join('') + '</div>' + (bad.length && UI.kitFor && fillNow() ? '<button class="btn kafill" id="kafill" type="button">Fill gaps<small>swap in a tower for ' + esc(bad.join(', ')) + '</small></button>' : '') + '</div>';
  }
  // Bug Path review fix 13: Fill gaps (BP.fillGaps) on the loadout's picks
  function fillNow() { var req = BP.required(BP.worldOf(UI.kitFor).id, BP.owned(UI.save)); return BP.fillGaps(UI.save, UI.kitFor, UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }), UI.mkPick || 0); }
  function fillGaps() {
    var f = fillNow(); if (!f) return;
    var req = BP.required(BP.worldOf(UI.kitFor).id, BP.owned(UI.save)), nm = function (ks) { return ks.map(function (k) { return BP.TOWERS[k].name; }).join(', '); };
    UI.kitPick = UI.kitPick.filter(function (k) { return req.indexOf(k) >= 0; }).concat(f.pick);
    var m = (f.dropped.length ? 'Swapped ' + nm(f.dropped) + ' for ' + nm(f.added) : 'Added ' + nm(f.added)) + '.';
    kitView(); toast(m); tell(m + ' ' + ($('kafill') ? 'Some threats still have no answer.' : 'Every threat has an answer.'));
    var b = mapsEl.querySelector('.kitb[data-k="' + f.added[0] + '"]'); if (b) b.focus({ preventScroll: true });
  }
  // v1.143.0 tower bans (design bug-path-2/bans): the reason line ("Pin. Try a Slingshot: it hits flyers") and a lock.
  var BAN_LOCK = '<svg class="bnl" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  function banTry(b) { return b.t ? 'Try ' + BP.TOWERS[b.t].name + (b.why ? ': ' + b.why : '') + '.' : ''; }
  function banSay(b) { return BP.TOWERS[b.k].name + ' is banned on this stage.' + (b.t ? ' ' + banTry(b) : ''); }
  UI.banSay = banSay;
  // v1.176.0 the tag filter (design bug-path-2/tower-filter): a chip a tag (BP.TAGS, tags.js) that a tower to take has;
  // more than one = AND; a count, Clear; small tag icons on each card. Kept for this visit (UI.kitTags), not saved.
  UI.kitTags = [];
  function tagIcs(k) {
    var ts = BP.towerTags(k), on = {};
    BP.TAGS.forEach(function (t) { on[t.id] = t; });
    return ts.length ? '<span class="ktg" aria-hidden="true">' + ts.map(function (id) { return '<i class="' + (UI.kitTags.indexOf(id) >= 0 ? 'on' : '') + '">' + ic('{' + on[id].ic + '}') + '</i>'; }).join('') + '</span>' +
      '<span class="sr-only">, ' + ts.map(function (id) { return on[id].name; }).join(', ') + '</span>' : '';
  }
  function tagCount(n) { return n + (n === 1 ? ' tower' : ' towers'); }
  function tagRow(pool, shown, hid) {
    var ts = BP.TAGS.filter(function (t) { return pool.some(function (k) { return BP.towerTags(k).indexOf(t.id) >= 0; }); });
    if (!ts.length) return '';
    return '<div class="tfl"><p class="kith"><span>Filter</span><small id="tf-n">' + (UI.kitTags.length ? shown.length + ' of ' + pool.length + ' towers' : 'all ' + tagCount(pool.length)) + (hid ? ' \u00b7 ' + hid + ' picked hidden' : '') + '</small></p>' +
      '<div class="tfr" role="group" aria-label="Filter towers by tag. Pick more than one: towers with all of them.">' + ts.map(function (t) {
        var on = UI.kitTags.indexOf(t.id) >= 0;
        return '<button class="btn tfc' + (on ? ' on' : '') + '" type="button" data-tag="' + t.id + '" aria-pressed="' + on + '" title="' + esc(t.say) + '">' + ic('{' + t.ic + '}') + '<b>' + t.name + '</b></button>';
      }).join('') + (UI.kitTags.length ? '<button class="btn tfc tfx" type="button" data-clear="1" aria-label="Clear the filter">\u2715 Clear</button>' : '') + '</div></div>';
  }
  function tagTap(id) {
    var i = UI.kitTags.indexOf(id);
    if (!id) UI.kitTags = []; else if (i >= 0) UI.kitTags.splice(i, 1); else UI.kitTags.push(id);
    kitView();
    var f = mapsEl.querySelector(id ? '.tfc[data-tag="' + id + '"]' : '.tfc'); if (f) f.focus({ preventScroll: true });
    var n = mapsEl.querySelectorAll('#kitg-pick .kitb').length, nm = UI.kitTags.map(function (x) { return BP.TAGS.filter(function (t) { return t.id === x; })[0].name; });
    tell(nm.length ? tagCount(n) + ' with ' + nm.join(' and ') + '.' + (n ? '' : ' Clear a tag to see more.') : 'Filter cleared: all towers shown.');
  }
  function kitView() {
    mapsEl.className = 'maps kit';
    var own = BP.owned(UI.save), bans = BP.bansOf(UI.save, UI.kitFor), bk = bans.map(function (b) { return b.k; });
    var req = BP.required(BP.worldOf(UI.kitFor).id, own), free = BP.KIT - req.length;
    var btn = function (k) {
      var r = req.indexOf(k) >= 0, bn = bk.indexOf(k) >= 0, b = bans[bk.indexOf(k)];
      if (bn) return '<button class="btn kitb ban" type="button" data-k="' + k + '" aria-pressed="false" aria-disabled="true" aria-label="' + esc(BP.TOWERS[k].name + ': banned on this stage.' + (b.t ? ' Try ' + BP.TOWERS[b.t].name + '.' : '')) + '">' +
        towerIc(k) + '<span class="kn">' + BP.TOWERS[k].name + '</span>' + tagIcs(k) + BAN_LOCK + '<span class="bnt" aria-hidden="true">Banned</span></button>';
      return '<button class="btn kitb' + (r ? ' req' : '') + '" type="button" data-k="' + k + '" aria-pressed="' + (r || UI.kitPick.indexOf(k) >= 0) + '"' +
        (r ? ' aria-disabled="true" aria-label="' + BP.TOWERS[k].name + ': must come"' : '') + '>' + towerIc(k) + '<span class="kn">' + BP.TOWERS[k].name + '</span>' + tagIcs(k) + (r ? '<span class="pinr" aria-hidden="true"></span>' : '') + '</button>';
    };
    var banBox = bans.length ? '<div class="bnn" role="note"><p class="bnh">' + BAN_LOCK + 'Banned on this stage <small>' + bans.length + (bans.length === 1 ? ' tower' : ' towers') + '</small></p>' +
      bans.map(function (b) { return '<p class="bnr" data-k="' + b.k + '"><b>' + BP.TOWERS[b.k].name + '.</b>' + (b.t ? ' ' + banTry(b) : '') + '</p>'; }).join('') + '</div>' : '';
    var picked = UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }).length;
    // the tag filter: the towers to take that have every picked tag (a tag no tower here has is dropped)
    var pool = own.filter(function (k) { return req.indexOf(k) < 0; });
    UI.kitTags = UI.kitTags.filter(function (id) { return pool.some(function (k) { return BP.towerTags(k).indexOf(id) >= 0; }); });
    var shown = BP.filterTags(pool, UI.kitTags), hid = UI.kitPick.filter(function (k) { return req.indexOf(k) < 0 && shown.indexOf(k) < 0; }).length;
    // the pick rule (How to play said it until v1.151.0): when the loadout comes, what always comes, that the pick is kept
    var rule = '<p class="kitr">You own ' + own.length + ' towers, so you take ' + BP.KIT + ' into each stage.' + (req.length ? ' ' + BP.worldOf(UI.kitFor).name + '\u2019s own ' + (req.length === 1 ? 'tower' : 'towers') + ' always ' + (req.length === 1 ? 'comes' : 'come') + '.' : '') +
      ' Your pick is kept for the next stage.' + (bans.length ? ' A banned tower sits out; its Try tower takes its slot.' : '') + '</p>';
    mapsEl.innerHTML = (UI.chCard ? UI.chCard(UI.kitFor) : '') + rule + kitAidRow(req.concat(UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }))) + (req.length ? '<p class="kith">Must take <small>this world\u2019s towers</small></p><div class="kitg" role="group" aria-label="Towers that must come">' + req.map(btn).join('') + '</div>' +
      '<p class="kith">Pick ' + free + ' <small>' + picked + ' of ' + free + ' picked</small></p>' : '') +
      tagRow(pool, shown, hid) + banBox + '<div class="kitg" role="group" aria-label="Towers to take" id="kitg-pick">' + shown.map(btn).join('') + '</div>' +
      (shown.length ? '' : '<p class="tf0">No tower has all of these. <button class="btn tfc tfx" type="button" data-clear="1">Clear</button></p>');
    drawIcs(mapsEl); if (UI.chWire) UI.chWire();   // v1.140.0 the Challenge card's button
    if ($('kafill')) $('kafill').onclick = fillGaps;
    mapsEl.querySelectorAll('.tfc').forEach(function (b) { b.onclick = function () { tagTap(b.dataset.tag || ''); }; });
    pnText.textContent = 'Take ' + BP.KIT + ' towers into ' + BP.MAPS[UI.kitFor].name + (req.length ? ', ' + req.length + ' must come: ' + picked + ' of ' + free : ': ' + UI.kitPick.length + ' of ' + BP.KIT) + ' picked.' +
      (bans.length ? ' Banned here: ' + bans.map(function (b) { return BP.TOWERS[b.k].name; }).join(', ') + '.' : '');
    goBtn.disabled = !UI.kitPick.length || UI.kitPick.length > BP.KIT;
    var wid = BP.worldOf(UI.kitFor).id, mo = BP.marksOpen(UI.save, wid);
    goBtn.textContent = 'Start';
    if (mo) {   // v1.129.0 Swarm marks under the towers
      var n = BP.markCount(UI.mkPick), best = (UI.save.mk && UI.save.mk[UI.kitFor]) || 0;
      mapsEl.insertAdjacentHTML('beforeend', '<p class="kith">Swarm marks <small>' + markBadge(best) + ' best here</small></p><div class="mkg" role="group" aria-label="Swarm marks">' +
        BP.MARKS.map(function (x) {
          var on = !!(UI.mkPick & x.bit);
          return '<button class="btn mkb' + (on ? ' on' : '') + '" type="button" data-bit="' + x.bit + '" aria-pressed="' + on + '">' + MK_SVG[x.k] +
            '<span class="mkt"><b>' + x.name + '</b><small>' + markSay(x.k, wid) + '</small></span><span class="mkc">+' + Math.round(BP.MARK_CR * 100) + '%</span><span class="tog" aria-hidden="true"><i></i></span></button>';
        }).join('') + '</div><p class="mksum" role="status">Crumbs this run x' + UI.num(1 + BP.MARK_CR * n) + ' \u00b7 ' + (n ? n + (n === 1 ? ' mark' : ' marks') + '. ' + (n > best ? 'Win to set a new best here (best: ' + best + '): +' + BP.markBest(UI.kitFor, n - best) + ' crumbs, once.' : 'Best here: ' + best + '.') : 'No marks: a plain run.') + '</p>');
      if (n) goBtn.textContent = 'Start \u00b7 ' + n + (n === 1 ? ' mark' : ' marks');
      pnText.textContent += ' ' + (n ? n + (n === 1 ? ' mark' : ' marks') + ' on, Crumbs x' + UI.num(1 + BP.MARK_CR * n) + '.' : 'No marks on.');
      mapsEl.querySelectorAll('.mkb').forEach(function (b) {
        b.onclick = function () {
          UI.mkPick = (UI.mkPick || 0) ^ +b.dataset.bit; kitView();
          var f = mapsEl.querySelector('.mkb[data-bit="' + b.dataset.bit + '"]'); if (f) f.focus({ preventScroll: true });
          var k2 = BP.markCount(UI.mkPick); tell(k2 + (k2 === 1 ? ' mark' : ' marks') + ' on. Crumbs x' + UI.num(1 + BP.MARK_CR * k2) + '.');
        };
      });
    }
    mapsEl.querySelectorAll('.kitb').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k, i = UI.kitPick.indexOf(k);
        if (req.indexOf(k) >= 0) { tell(BP.TOWERS[k].name + ' must come to ' + BP.worldOf(UI.kitFor).name + '.'); return; }
        if (bk.indexOf(k) >= 0) { toast(banSay(bans[bk.indexOf(k)])); return; }   // v1.143.0 a banned tile: the reason
        if (i >= 0) UI.kitPick.splice(i, 1); else if (UI.kitPick.length < BP.KIT) UI.kitPick.push(k);
        kitView();
      };
    });
  }

  // ---- v1.123.0 the win panel (design bug-path-2/stars-air section 1): 3 big stars, the new ones tagged NEW; a box
  // Win + n waves held / +k new stars / Crumbs (total). Motion: the new stars pop in turn and 3 crumbs fly from each
  // to the total, which counts up (critical damping, never past). Reduced motion: the end state at once.
  function winBox(n, cr, st, mb) {
    mb = mb || { n: 0, crumbs: 0 };
    var old = n - st.n, tot = cr + st.crumbs + mb.crumbs;
    mapsEl.className = 'maps winb';
    mapsEl.innerHTML = '<div class="wstars" aria-hidden="true">' + [0, 1, 2].map(function (i) {
      return '<span class="ws' + (i < n ? ' on' : '') + (i >= old && i < n ? ' new' : '') + '" style="--d:' + (i - old) + '">' + (i < n ? STAR : STAR0) + (i >= old && i < n ? '<i class="newt">NEW</i>' : '') + '</span>';
    }).join('') + '</div><div class="crbox" role="group" aria-label="Crumbs">' +
      '<p><span>Win \u00b7 ' + UI.s.waves + ' waves held</span><b>+' + cr + '</b></p>' +
      (st.n ? '<p class="sl"><span>+' + st.n + ' new ' + (st.n === 1 ? 'star' : 'stars') + '</span><b>+' + st.crumbs + '</b></p>' : '') +
      (mb.crumbs ? '<p class="ml"><span>New best: ' + mb.to + (mb.to === 1 ? ' mark' : ' marks') + '</span><b>+' + mb.crumbs + '</b></p>' : '') +   // review fix 6
      '<p class="tot"><span>Crumbs</span><b id="cr-tot">+' + tot + '</b></p></div>';
    mapsEl.dataset.say = n + (n === 1 ? ' star' : ' stars') + (st.n ? ', ' + st.n + ' new' : '') + '. ' + (mb.crumbs ? 'New best: ' + mb.to + (mb.to === 1 ? ' mark' : ' marks') + '. ' : '') + tot + ' crumbs.';
    UI.winFly = 0;
    if (!st.n || reducedMotion()) return;
    var totEl = $('cr-tot'), shown = cr + mb.crumbs, t0 = 0, arrive = [];
    totEl.textContent = '+' + shown;
    mapsEl.querySelectorAll('.ws.new').forEach(function (sEl, j) {
      var at = 700 + 450 * j + 250, per = Math.round(st.crumbs / st.n) + (j === st.n - 1 ? st.crumbs - Math.round(st.crumbs / st.n) * st.n : 0);
      arrive.push([at + 600, per]);
      setTimeout(function () {
        if (!document.contains(sEl)) return;
        var a = sEl.getBoundingClientRect(), b = totEl.getBoundingClientRect();
        for (var k = 0; k < 3; k++) {
          var c = document.createElement('i'); c.className = 'crfly'; c.innerHTML = CRUMB_SVG;
          c.style.left = (a.left + a.width / 2 - 6) + 'px'; c.style.top = (a.top + a.height / 2 - 6) + 'px';
          document.body.appendChild(c); UI.winFly++;
          var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
          var an = c.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 30) + 'px)', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px)' }], { duration: 600, delay: k * 70, easing: 'ease-in', fill: 'both' });
          an.onfinish = function (el) { return function () { el.remove(); }; }(c);
        }
      }, at);
    });
    // the total counts up as each star's crumbs land (critical damping toward the next target, tau 0.16 s)
    var target = cr + mb.crumbs;
    function tick(now) {
      if (!document.contains(totEl)) return;
      if (!t0) t0 = now;
      var t = now - t0;
      while (arrive.length && t >= arrive[0][0]) { target += arrive.shift()[1]; totEl.classList.remove('pulse'); void totEl.offsetWidth; totEl.classList.add('pulse'); }
      shown += (target - shown) * (1 - Math.exp(-(1000 / 60) / 160));
      if (target - shown < 0.5) shown = target;
      totEl.textContent = '+' + Math.min(target, Math.round(shown));
      if (arrive.length || shown < target) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  // Bug Path review fix 4: the loss card, from the run's bite log (BP.lossTip): the bug that bit most, and the towers
  // you own that answer it: "Most bites: Moths, 9 lives. Try Slingshot, Lamp." A tower in this run's kit: build more.
  function names(ks) { var n = ks.map(function (k) { return BP.TOWERS[k].name; }); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' or ' + n[n.length - 1]; }
  function lossSay(L) {
    var bug = plural(BP.BUGS[L.k].name, 2), had = L.had.slice(0, 2), more = L.more.slice(0, 3);
    if (!L.threat) return 'Build more towers by the road early, and upgrade them.';
    var tr = more.length ? 'Try ' + names(more) + (L.base ? ', or a ' + BP.BASES[L.base].name + ' base' : '') + '.' : L.base && !had.length ? 'Try a ' + BP.BASES[L.base].name + ' base.' : '';
    if (had.length) return (more.length ? tr + ' ' : '') + 'Your ' + names(had) + ' ' + (had.length > 1 ? 'answer' : 'answers') + ' ' + L.name.toLowerCase() + ': build more, nearer the store, or upgrade.';
    return tr || 'Nothing you own answers ' + bug + ' yet.';
  }
  UI.lossSay = lossSay;
  function lossBox() {
    var L = BP.lossTip(UI.save, UI.s); if (!L) return;
    var kinds = (L.had.length ? L.more.slice(0, 3).concat(L.had.slice(0, 2)) : L.more.slice(0, 3));
    var tip = lossSay(L), bite = plural(BP.BUGS[L.k].name, 2) + ', ' + L.n + (L.n === 1 ? ' life' : ' lives');
    mapsEl.className = 'maps lossb';
    mapsEl.innerHTML = '<div class="lsb" role="group" aria-label="Why you lost"><canvas class="lsbug" width="80" height="80" data-k="' + L.k + '" aria-hidden="true"></canvas>' +
      '<p class="lsh"><b>Most bites:</b> ' + esc(bite) + '</p><p class="lst">' + esc(tip) + '</p>' +
      (kinds.length ? '<div class="lsk" aria-hidden="true">' + kinds.map(function (k) { return towerIc(k, 26); }).join('') + '</div>' : '') + '</div>';
    drawIcs(mapsEl);
    var bc = mapsEl.querySelector('canvas.lsbug'); if (bc && window.BugPathLib && BugPathLib.icon) BugPathLib.icon(bc, 'bug', L.k);
    mapsEl.dataset.say = 'Most bites: ' + bite + '. ' + tip;
  }
  var CRUMB_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4-2.5 4.5 2L10 9l-5 1.5L1.5 8z" fill="#b8863b" stroke="#3d2a10" stroke-width="1.2" stroke-linejoin="round"/></svg>';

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
    $('restartp').hidden = !paused;   // v1.123.0: Restart stage (ui/main.js asks first)
    $('rewavep').hidden = !((paused || m === 'over') && UI.waveOk && UI.waveOk());   // v1.140.2 Restart wave: in a wave, or the loss panel
    if (!paused) $('restart').hidden = true;
    if (m !== 'play' && UI.placeNewClose) UI.placeNewClose(false);   // v1.148.0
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
    } else if (m === 'over' && UI.s.ch) {   // v1.140.0 a challenge run: a flag, not stars
      pnTitle.textContent = UI.s.won ? 'Challenge held' : 'The bugs got in';
      var chn = BP.MAPS[UI.s.ch].name;
      pnText.textContent = UI.s.won ? chn + ' challenge held with ' + UI.s.lives + ' lives left: ' + (UI.s.lives >= 20 ? 'gold.' : 'silver.') + (opts.ch && opts.ch.crumbs ? ' +' + opts.ch.crumbs + ' crumbs.' : '')
        : 'You held ' + Math.max(0, UI.s.wave - 1) + ' of ' + UI.s.waves + ' waves of the ' + chn + ' challenge.' + (opts.ch && opts.ch.hint ? ' 1 more hint is open.' : '');
      UI.chOver(opts.ch);
      againBtn.textContent = 'Home';
      goBtn.hidden = false;
      goBtn.textContent = UI.s.won && UI.s.lives >= 20 ? 'Play again' : 'Try again';
    } else if (m === 'over') {
      pnTitle.textContent = UI.s.won ? 'Stage held' : 'The bugs got in';
      var nx = UI.nextStage(UI.s.map), n = BP.starsOf({ won: UI.s.won, lives: UI.s.lives }), cr = opts.crumbs ? ' +' + opts.crumbs + ' crumbs.' : '';
      var wm = BP.markCount(UI.s.mk);   // v1.129.0
      pnText.textContent = UI.s.won ? 'All ' + UI.s.waves + ' waves held with ' + UI.s.lives + ' lives left: ' + n + (n === 1 ? ' star.' : ' stars.') + (wm ? ' ' + wm + (wm === 1 ? ' mark' : ' marks') + ' on: Crumbs x' + UI.num(1 + BP.MARK_CR * wm) + '.' : '') + (opts.opened && nx ? ' ' + BP.MAPS[nx].name + ' is open.' : '') + (UI.s.map === BP.worldOf(UI.s.map).stages[4] && wm === 0 ? ' Swarm marks are open in ' + BP.worldOf(UI.s.map).name + ': pick them before a stage.' : '')
        : 'You held ' + Math.max(0, UI.s.wave - 1) + ' of ' + UI.s.waves + ' waves on ' + BP.MAPS[UI.s.map].name + '.' + cr;
      if (UI.s.won) winBox(n, opts.crumbs || 0, opts.star || { n: 0, crumbs: 0 }, opts.mark);
      else lossBox();
      againBtn.textContent = 'Home';
      goBtn.hidden = false;
      goBtn.textContent = UI.s.won ? (nx ? 'Next: ' + BP.MAPS[nx].name : 'Play again') : 'Try again';
    }
    if (m !== 'play') { UI.sel = null; live.textContent = pnTitle.textContent + '. ' + pnText.textContent + (mapsEl.dataset.say ? ' ' + mapsEl.dataset.say : ''); }
    delete mapsEl.dataset.say;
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
    eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#111"/><path d="M4 20L20 4" stroke="#111" stroke-width="2"/>',
    wing: '<path d="M12 12c-3-5-8-6-9-3s4 5 9 3zm0 0c3-5 8-6 9-3s-4 5-9 3z" fill="#fff" stroke="#24548a" stroke-width="2" stroke-linejoin="round"/>',
    crown: '<path d="M3 18h18l-1.5-10-5 4L12 4l-2.5 8-5-4z" fill="#f2c230" stroke="#111" stroke-width="2" stroke-linejoin="round"/>',
    star: '<path d="M12 3l2.6 6 6.4.6-4.9 4.2 1.5 6.3L12 16.8 6.4 20.1l1.5-6.3L3 9.6 9.4 9z" fill="#e0a800" stroke="#5a3d00" stroke-width="1.6" stroke-linejoin="round"/>',
    down: '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    up: '<path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    // combo-balance: a coloured bug's glyph (its colour comes from BP.TINTS) and the Shields theme's shield
    flame: '<path d="M12 3c4 4 6 7 4.5 11.5A5 5 0 0 1 7.3 15C6 12 8.5 10 10 8c.5 2 1.5 3 2.5 3 .5-3-.5-5-.5-8z"/>',
    bolt: '<path d="M14 2L5 14h6l-2 8 9-12h-6z"/>',
    drop: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M5 20L19 5" stroke="#fff" stroke-width="3.2"/><path d="M5 20L19 5" stroke="currentColor" stroke-width="1.6"/>',
    shield: '<path d="M12 3l7 3c0 7-3 12-7 15C8 18 5 13 5 6z" fill="#24548a"/>'
  };
  UI.NW_SVG = NW_SVG;
  // the chip on a coloured row: a white disc, an edge and glyph in the colour (never colour only)
  function tintChip(col) { var T = BP.TINTS[col]; return '<svg class="nw-tint" viewBox="0 0 24 24" aria-hidden="true" style="color:' + T.col + '"><circle cx="12" cy="12" r="11" fill="#fff" stroke="currentColor" stroke-width="2.4"/><g transform="translate(4.8 4.8) scale(0.6)" fill="currentColor" stroke-linecap="round">' + NW_SVG[T.ic] + '</g></svg>'; }
  UI.tintChip = tintChip;
  var TINT_SAY = { r: 'red: fire does a quarter', y: 'yellow: lightning does a quarter', b: 'blue: never Wet' };
  // 'Crane Fly' -> 'Crane Flies', 'Silverfish' stays, 'Roach' -> 'Roaches'.
  function plural(nm, n) { return n === 1 || /s$|fish$/.test(nm) ? nm : /[^aeiou]y$/.test(nm) ? nm.slice(0, -1) + 'ies' : /(ch|sh|x)$/.test(nm) ? nm + 'es' : nm + 's'; }
  UI.plural = plural;
  function rowSay(r) {
    var B = BP.BUGS[r.k], a = (r.pack === 'top' ? 'Together, in one pack: ' : '') + (B.boss ? 'Boss: ' : '') + r.n + ' ' + (r.elder ? 'Elder ' : '') + plural(B.name, r.n);
    if (r.fly) a += ', flying';
    if (r.hid) a += ', hidden';
    if (r.col) a += ', ' + TINT_SAY[r.col];
    if (r.sh) a += ', with a shield';
    if (r.e) a += ', ' + r.e + (r.e === 1 ? ' Elite' : ' Elites');
    if (r.l) a += ', ' + r.l + (r.l === 1 ? ' Leader' : ' Leaders');
    return a;
  }
  function listSay(L) {
    return (L.live ? 'Wave ' + L.w + ', still to come: ' : 'Next wave ' + L.w + ': ') + L.n + ' bugs' +
      (L.gates.length ? ' (' + L.gates.map(function (g) { return g.n + ' at gate ' + g.g; }).join(', ') + ')' : '') + '. ' + L.rows.map(rowSay).join('; ') + '.';
  }
  function nwRow(r) {
    return '<div class="nw-row' + (r.hid ? ' hid' : '') + (r.pack ? ' pk ' + r.pack : '') + '" role="listitem" data-k="' + r.k + '" data-h="' + (r.hid ? 1 : 0) + '" data-c="' + (r.col || '') + (r.sh ? 's' : '') + '" data-n="' + r.n + '" data-e="' + r.e + '" data-l="' + r.l + '" aria-label="' + rowSay(r) + '">' +
      '<span class="n">' + r.n + 'x</span>' + (r.boss ? '<svg class="nw-cr" viewBox="0 0 24 24" aria-hidden="true">' + NW_SVG.crown + '</svg>' : '') +
      '<span class="nw-ic"><canvas data-k="' + r.k + '" width="60" height="60"></canvas>' + (r.fly ? '<svg class="wg" viewBox="0 0 24 24" aria-hidden="true">' + NW_SVG.wing + '</svg>' : '') + (r.hid ? '<svg class="ey" viewBox="0 0 24 24" aria-hidden="true">' + NW_SVG.eye + '</svg>' : '') + (r.col ? tintChip(r.col) : '') + (r.sh ? '<svg class="nw-sh" viewBox="0 0 24 24" aria-hidden="true">' + NW_SVG.shield + '</svg>' : '') + '</span>' +
      (r.e ? '<span class="nw-t e"><i><svg viewBox="0 0 24 24">' + NW_SVG.star + '</svg></i>' + r.e + '</span>' : '') +
      (r.l ? '<span class="nw-t l"><i>L</i>' + r.l + '</span>' : '') + (r.pack === 'top' ? '<span class="nw-pk" aria-hidden="true">TOGETHER</span>' : '') + '</div>';
  }
  // The spot: ui/place.js listSpot (bottom left first, never a box with a gate or a store).
  function spotOf(s, wT, hT) {
    var ends = [];
    s.paths.forEach(function (p) { [0, p.len].forEach(function (d) { var q = BP.posAt(p, d); ends.push([Math.max(0, Math.min(s.cols - 1, Math.floor(q[0]))), Math.max(0, Math.min(s.rows - 1, Math.floor(q[1])))]); }); });
    return window.BugPathPlace.listSpot(s.cols, s.rows, ends, wT, hT);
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
    if (!fresh) nwEl.querySelectorAll('.nw-row').forEach(function (el) { if (nwPrev[el.dataset.k + ':' + el.dataset.h + el.dataset.c] > +el.dataset.n) el.classList.add('drop'); });
    nwPrev = {}; L.rows.forEach(function (r) { nwPrev[r.k + ':' + (r.hid ? 1 : 0) + (r.col || '') + (r.sh ? 's' : '')] = r.n; });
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
