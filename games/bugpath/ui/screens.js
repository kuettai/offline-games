// Bug Path UI, part 4 of 5: the screens. The menus on the board (the build ring, the quarter card, a tower's
// popover: upgrade / fork pick / aim / sell), the HUD and toast, world select, the tower tree, the loadout, setMode, and the
// next-wave list on the board.
//
// Screens part 1 of 5 (ui/screens*.js, in load order): bug tips, a fork side in words, the tower menus,
// range and the popover.
(function () {
  'use strict';
  var priv = window.BugPathScreens = {};   // names shared between the screens parts (CODE-STRUCTURE.md)
  var scr = priv.st = {};   // values more than one part reads and some part changes
  function quarterCard() { return priv.quarterCard.apply(this, arguments); }   // in a later part
  function refresh() { return priv.refresh.apply(this, arguments); }   // in a later part
  function ring() { return priv.ring.apply(this, arguments); }   // in a later part
  function tell() { return priv.tell.apply(this, arguments); }   // in a later part
  function tipCard() { return priv.tipCard.apply(this, arguments); }   // in a later part
  function toast() { return priv.toast.apply(this, arguments); }   // in a later part
  priv.NC = NC; priv.avoidBoxes = avoidBoxes; priv.boxOf = boxOf; priv.closeMenu = closeMenu;
  priv.drawRange = drawRange; priv.esc = esc; priv.forkSay = forkSay; priv.ic = ic; priv.iconAll = iconAll;
  priv.menu = menu; priv.placeCard = placeCard; priv.setMenu = setMenu; priv.rangeBox = rangeBox; priv.reducedMotion = reducedMotion;
  priv.spent = spent;
  var UI = window.BugPathUI = window.BugPathUI || {};
  var cv = UI.cv, saveRun = UI.saveRun, startBtn = UI.startBtn, startL = UI.startL, speedBtn = UI.speedBtn, nextEl = UI.nextEl, live = UI.live, toastEl = UI.toastEl, mapsEl = UI.mapsEl, LOCK_ICON = UI.LOCK_ICON, pnText = UI.pnText, write = UI.write, goBtn = UI.goBtn, pauseBtn = UI.pauseBtn, PLAY_ICON = UI.PLAY_ICON, PAUSE_ICON = UI.PAUSE_ICON, panel = UI.panel, againBtn = UI.againBtn, pnTitle = UI.pnTitle, drawTower = UI.drawTower, draw = UI.draw;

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
  // v1.205.3 lost taps (user report: "I have to press many many times for upgrade or build"): mid-wave the gold moves
  // and the menu was rebuilt (innerHTML), so a finger that went down on one button came up on a new one and the
  // click never fired. Now, while the same menu stays open, setMenu keeps its nodes: it copies the new attributes and
  // text onto them; only a part with no button in it (the caption) may be swapped whole. A new menu, or a new set of
  // buttons, is built afresh. Safety net below: a tap whose button was swapped anyway still lands on its twin.
  var menuSame = false;
  function hasBtn(n) { return n.nodeType === 1 && (n.tagName === 'BUTTON' || !!n.querySelector('button')); }
  function syncNode(o, n) {
    if (o.nodeType !== n.nodeType) return false;
    if (o.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return true; }
    if (o.nodeType !== 1) return true;
    if (o.tagName !== n.tagName || o.childNodes.length !== n.childNodes.length || o.id !== n.id || (o.dataset.f || '') !== (n.dataset.f || '')) {
      if (hasBtn(o) || hasBtn(n)) return false;
      o.replaceWith(n.cloneNode(true)); return true;
    }
    var pop = o.classList.contains('pop'), i, a;
    for (i = o.attributes.length - 1; i >= 0; i--) { a = o.attributes[i].name; if (!n.hasAttribute(a)) o.removeAttribute(a); }
    for (i = 0; i < n.attributes.length; i++) { a = n.attributes[i]; if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); }
    if (pop) o.classList.add('pop');   // (the open animation, added after the build)
    if (o.tagName === 'BUTTON') o.disabled = n.hasAttribute('disabled');
    for (i = 0; i < o.childNodes.length; i++) if (!syncNode(o.childNodes[i], n.childNodes[i])) return false;
    return true;
  }
  function setMenu(h) {
    if (menuSame && menuEl.firstElementChild) {
      var tp = document.createElement('template'); tp.innerHTML = h;
      var neu = tp.content.childNodes, ok = neu.length === menuEl.childNodes.length;
      for (var i = 0; ok && i < neu.length; i++) ok = syncNode(menuEl.childNodes[i], neu[i]);
      if (ok) return;
    }
    menuEl.innerHTML = h;
  }
  var downB = null;   // the button a finger went down on: its data-f (or id) and the menu
  menuEl.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('button'); downB = b && menuEl.contains(b) ? { el: b, f: b.dataset.f || b.id, key: menuKey } : null; }, true);
  menuEl.addEventListener('pointerup', function (e) {
    var d = downB; downB = null;
    if (!d || !d.f || d.el.isConnected || d.key !== menuKey) return;   // the same button: the click fires as usual
    var hit = document.elementFromPoint(e.clientX, e.clientY), b = hit && hit.closest && hit.closest('button');
    if (b && menuEl.contains(b) && (b.dataset.f || b.id) === d.f && !b.disabled) b.click();
  }, true);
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
    if (st.onWater) a.push('on water: ' + scr.WATER_SAY[t.k]);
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
    menuSame = !fresh && !menuEl.hidden;
    var z = UI.tile, bw = z * NC(), bh = z * (UI.s ? UI.s.rows : BP.ROWS);
    menuEl.style.width = bw + 'px'; menuEl.style.height = bh + 'px';
    menuEl.hidden = false; menuEl.className = 'tmenu' + (narrow() ? ' sm' : '') + (UI.byKey ? '' : ' pt');   // pt: opened by a tap, no focus ring
    if (sel.tower) popover(sel.tower, bw, bh);
    else if (sel.split) quarterCard(bw, bh);
    else if (sel.tip) tipCard(bw, bh);
    else if (sel.tile || (sel.path && sel.road)) ring(bw, bh);
    else { closeMenu(); return; }
    menuKey = key; menuSame = false;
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
    setMenu(h);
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

  priv.$ = $; priv.BP = BP; priv.NOTE = NOTE; priv.PAUSE_ICON = PAUSE_ICON; priv.PL = PL; priv.PLAY_ICON = PLAY_ICON;
  priv.TIPS = TIPS; priv.UI = UI; priv.W = W; priv.againBtn = againBtn; priv.cv = cv; priv.draw = draw;
  priv.drawTower = drawTower; priv.goBtn = goBtn; priv.live = live; priv.mapsEl = mapsEl; priv.menuEl = menuEl;
  priv.nextEl = nextEl; priv.panel = panel; priv.pauseBtn = pauseBtn; priv.pnText = pnText; priv.pnTitle = pnTitle;
  priv.saveRun = saveRun; priv.speedBtn = speedBtn; priv.startBtn = startBtn; priv.startL = startL;
  priv.toastEl = toastEl; priv.write = write;
})();
