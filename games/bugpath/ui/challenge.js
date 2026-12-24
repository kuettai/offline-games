// Bug Path UI: Challenge mode (v1.140.0, design offline-apps-design/bug-path-2/challenge; v1.157.0 worlds too). The flag on each challenge stage
// button (Home), the Challenge card on the loadout, the intro sheet (#chsheet), the Hint button and its ghost tower on
// the board (#chghost, a layer over the canvas), the HUD flag (#chhud) and the challenge win panel. The rules are in
// challenge.js. Loaded after ui/screens.js and before ui/home.js (Home reads UI.chBadge); UI.begin is read at tap time.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var BP = window.BugPath;
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var FLAG = '<svg class="chf" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2v12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M4.6 2.6h7.6l-2 2.6 2 2.6H4.6z" fill="currentColor"/></svg>';
  var LOCK = '<svg class="chf" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1.5" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  var BULB = '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a4.5 4.5 0 0 0-2.6 8.2V11h5.2V9.7A4.5 4.5 0 0 0 8 1.5z" fill="#f2c94c" stroke="currentColor" stroke-width="1.2"/><path d="M6 12.6h4M6.6 14.4h2.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  var SAY = { gold: 'challenge won with gold', silver: 'challenge won with silver', open: 'challenge open', stars: 'challenge locked: 3 stars first', towers: 'challenge locked: towers needed' };
  UI.CH_FLAG = FLAG;
  function names(ks) { return ks.map(function (k) { return BP.TOWERS[k] ? BP.TOWERS[k].name : BP.BASES[k].name; }); }
  function why(m, st) {
    if (st === 'stars') return 'Get 3 stars here first.';
    if (st === 'towers') {   // v1.157.0 the world that opens the last of them
      var need = BP.chNeed(UI.save, m), wd = Math.max.apply(null, need.map(function (k) { return BP.TOWER_WORLD[k] || (BP.BASES[k] && BP.BASES[k].world) || 1; }));
      return 'Own ' + names(need).join(', ') + ' first (' + BP.WORLDS[wd - 1].name + ').';
    }
    if (st === 'gold') return 'Gold flag. Play it again any time.';
    if (st === 'silver') return 'Silver flag. Win with all 20 lives for gold.';
    return 'Silver: win. Gold: all 20 lives.';
  }
  // ---- Home: a badge in the corner of a Desk stage button, and the words for its aria-label
  UI.chBadge = function (m) {
    var st = BP.chState(UI.save, m); if (!st) return { html: '', say: '' };
    return { html: '<span class="chb ' + st + '" aria-hidden="true">' + (st === 'stars' || st === 'towers' ? LOCK : FLAG) + '</span>', say: ', ' + SAY[st] };
  };
  UI.chLine = function (w) {
    if (!w.stages.some(function (m) { return BP.challengeOf(m); })) return '';
    var n = BP.chCount(UI.save, w.stages);   // v1.157.0 this world's challenges
    return '<p class="chl">' + FLAG + ' Challenges: <b>' + n.gold + ' gold</b> \u00b7 ' + n.silver + ' silver \u00b7 ' + n.open + ' open</p>';
  };
  // ---- the loadout card (over the picks)
  function icons(ks, px) { return ks.map(function (k) { return '<canvas class="tic" width="' + px * 2 + '" height="' + px * 2 + '" style="width:' + px + 'px;height:' + px + 'px" data-tic="' + k + '" aria-hidden="true"></canvas>'; }).join(''); }
  UI.chCard = function (m) {
    var C = BP.challengeOf(m); if (!C) return '';
    var st = BP.chState(UI.save, m), lock = st === 'stars' || st === 'towers', w = why(m, st);
    return '<div class="chc ' + st + '" role="group" aria-label="Challenge: ' + esc(C.name) + '. ' + esc(w) + '">' +
      '<div class="chh">' + FLAG + '<b>Challenge</b><span>' + esc(C.name) + '</span></div>' +
      '<div class="chk">' + icons(C.kit, 26) + '</div>' +
      '<p class="chw">' + (lock ? LOCK + ' ' : '') + esc(w) + '</p>' +
      '<button class="btn chgo" id="chgo" type="button"' + (lock ? ' disabled' : '') + '>' + (st === 'gold' || st === 'silver' ? 'Play again' : 'Play challenge') + '</button></div>';
  };
  UI.chSheet = openSheet;   // combo-balance: the e2e and shots open it directly
  UI.chWire = function () { var b = $('chgo'); if (b) b.onclick = function () { openSheet(UI.kitFor); }; };
  // ---- the intro sheet
  var sheetFor = 0;
  function openSheet(m) {
    var C = BP.challengeOf(m); if (!C || !BP.chOpen(UI.save, m)) return;
    sheetFor = m;
    $('chs-st').textContent = BP.MAPS[m].name + ' challenge';
    $('chs-h').textContent = C.name;
    $('chs-g').innerHTML = C.kit.map(function (k) { return '<div class="cht">' + icons([k], 34) + '<b>' + esc(BP.TOWERS[k].name) + '</b><small>' + esc(C.job[k]) + '</small></div>'; }).join('');
    $('chs-bs').textContent = C.bases.length ? (C.bases.length > 1 ? '+ bases: ' : '+ base: ') + names(C.bases).join(', ') : '';
    $('chs-r').innerHTML = [BP.CH_GOLD + ' gold', '20 lives', (BP.MAPS[m].chWaves || BP.MAPS[m].waves).length + ' waves', 'Max ' + C.cap + ' towers', C.key ? 'Tree: these towers' : 'Tree off'].concat(C.theme && C.theme.length ? [BP.chThemeSay(C)] : []).concat(C.lean ? [BP.chLeanSay(C)] : []).map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var f = BP.chFlag(UI.save, m), h = BP.chHints(UI.save, m);
    $('chs-goal').textContent = 'Win: silver. Win with all 20 lives: gold.';
    $('chs-prize').textContent = f >= 2 ? 'Both flags won.' : f ? 'Gold: +' + BP.CH_CR + ' crumbs, once.' : BP.CH_CR + ' crumbs a flag, once each.';
    $('chs-hints').textContent = h + ' open. 1 more after each loss.';
    tipRow(m);
    if (UI.drawIcs) UI.drawIcs($('chsheet'));
    $('chsheet').hidden = false; $('chs-go').focus({ preventScroll: true });
  }
  // combo-balance (design bug-path-2/combo-balance part 2): the challenge's key tree row, shown after the first loss
  // (or once won). Bought on the other side: 'Use it' switches it for free (as on the tree screen).
  function tipRow(m) {
    var T = BP.chTip(UI.save, m), row = $('chs-tiprow'), use = $('chs-use');
    row.hidden = !T; use.hidden = true; if (!T) return;
    $('chs-tip').textContent = T.text + (T.have ? ' You have it.' : T.bought ? ' Yours is on ' + T.now + '.' : ' Buy it in the tree (' + T.cost + ' crumbs).');
    if (T.bought && !T.have) { use.hidden = false; use.setAttribute('aria-label', 'Use ' + T.name + ' (free)'); use.onclick = function () { BP.pickSide(UI.save, T.br, T.row, T.side); if (UI.write) UI.write(); tipRow(m); }; }
  }
  function closeSheet(back) { $('chsheet').hidden = true; if (back) { var b = $('chgo'); if (b) b.focus({ preventScroll: true }); } }
  UI.chOpenSheet = openSheet; UI.chCloseSheet = closeSheet;
  $('chs-back').addEventListener('click', function () { closeSheet(true); });
  $('chs-go').addEventListener('click', function () { closeSheet(false); UI.beginChallenge(sheetFor); });
  $('chsheet').addEventListener('click', function (e) { if (e.target === $('chsheet')) closeSheet(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('chsheet').hidden) { e.preventDefault(); e.stopPropagation(); closeSheet(true); }
  }, true);
  // ---- hints: UI.chSeen = hints shown in this run; the button shows the next one
  UI.chSeen = 0; UI.chShow = -1;
  function hintBtn() {
    var b = $('hint'), s = UI.s, on = !!(s && s.ch) && (UI.mode === 'play' || UI.mode === 'paused');
    b.hidden = !on; if (!on) return;
    var open = BP.chHints(UI.save, s.ch), left = Math.max(0, open - UI.chSeen);
    b.disabled = UI.mode !== 'play' || !left;
    b.innerHTML = BULB + ' <span>' + (left ? 'Hint \u00b7 ' + left + ' left' : 'No hints') + '</span>';
    b.setAttribute('aria-label', left ? 'Hint, ' + left + ' left' : 'No hints left. Lose a try to open 1 more.');
  }
  function showHint() {
    var s = UI.s; if (!s || !s.ch || UI.mode !== 'play') return;
    if (UI.chSeen >= BP.chHints(UI.save, s.ch)) return;
    UI.chShow = UI.chSeen; UI.chSeen++;
    var h = BP.chHint(s.ch, UI.chShow);
    UI.tell('Hint ' + (UI.chShow + 1) + ' of ' + BP.CHALLENGES[s.ch].plan.length + '. ' + h.text + ' Column ' + (h.c + 1) + ', row ' + (h.r + 1) + '.');
    UI.chRefresh();
  }
  $('hint').addEventListener('click', showHint);
  // The ghost: the hint's tower (faded) on its square, a dashed ring of its range, a sell X or an up arrow, and the
  // caption in the toast's spot. Gone when the step is done on the board, on a tap on the caption, or at a new run.
  function done(s, h) {
    var t = s.towers.filter(function (x) { return x.c === h.c && x.r === h.r && x.q == null; })[0];
    if (h.a === 'b') return !!(t && t.k === h.k);
    if (h.a === 'm') return !!BP.baseAt(s, h.c, h.r);
    if (h.a === 's') return !t;
    return !!(t && t.lvl >= h.up);
  }
  UI.chRefresh = function () {
    hintBtn();
    var g = $('chghost'), s = UI.s, h = s && s.ch && UI.chShow >= 0 ? BP.chHint(s.ch, UI.chShow) : null;
    if (h && done(s, h)) { UI.chShow = -1; h = null; }
    var hud = $('chhud'); hud.hidden = !(s && s.ch && UI.mode !== 'pick' && UI.mode !== 'kit' && UI.mode !== 'tree');
    if (!h || UI.mode !== 'play') { g.hidden = true; g.innerHTML = ''; return; }
    var z = UI.tile, x = 2 + h.c * z, y = 2 + h.r * z, rg = (h.a === 'm' ? 0 : (BP.TOWERS[h.k] ? BP.TOWERS[h.k].range : 0)) * z, n = BP.CHALLENGES[s.ch].plan.length;
    var mark = h.a === 's' ? '<span class="chx" aria-hidden="true">\u00d7</span>' : h.a === 'u' ? '<span class="chup" aria-hidden="true">\u2191' + (h.side ? h.side.toUpperCase() : '') + '</span>' : '';
    g.innerHTML = (rg && rg < 50 * z ? '<div class="chring" style="left:' + (x + z / 2 - rg) + 'px;top:' + (y + z / 2 - rg) + 'px;width:' + 2 * rg + 'px;height:' + 2 * rg + 'px"></div>' : '') +
      '<div class="chsq" style="left:' + x + 'px;top:' + y + 'px;width:' + z + 'px;height:' + z + 'px"><canvas width="' + z * 2 + '" height="' + z * 2 + '"></canvas>' + mark + '</div>' +
      '<button class="chcap" type="button" aria-label="Hint ' + (UI.chShow + 1) + ' of ' + n + ': ' + esc(h.text) + ' Tap to close."><b>Hint ' + (UI.chShow + 1) + ' of ' + n + '</b> ' + esc(h.text) + '</button>';
    var c = g.querySelector('canvas'), cx = c.getContext('2d');
    cx.setTransform(2, 0, 0, 2, 0, 0); cx.globalAlpha = 0.6;
    if (h.a === 'm') UI.drawBase(cx, h.k, z / 2, z / 2, z); else UI.drawTower(cx, h.k, z / 2, z / 2, z * 0.8, h.a === 'u' ? h.up - 1 : 0);
    g.querySelector('.chcap').onclick = function () { UI.chShow = -1; UI.chRefresh(); };
    g.hidden = false;
  };
  UI.chReset = function () { UI.chSeen = 0; UI.chShow = -1; };
  // ---- the win (or loss) panel: one flag, NEW on a new tier, the Crumbs; a loss says if a hint opened
  UI.chOver = function (res) {
    var s = UI.s, mapsEl = UI.mapsEl, f = BP.chFlag(UI.save, s.ch), tier = res ? res.tier : 0;
    mapsEl.className = 'maps winb';
    if (!s.won) {
      mapsEl.innerHTML = '<div class="chover"><span class="chbig none" aria-hidden="true">' + FLAG + '</span>' + (res && res.hint ? '<p class="chnew">+1 hint open</p>' : '') + '</div>';
      return;
    }
    var nw = tier > (res ? res.old : f);
    mapsEl.innerHTML = '<div class="chover"><span class="chbig ' + (tier >= 2 ? 'gold' : 'silver') + (nw ? ' new' : '') + '" aria-hidden="true">' + FLAG + (nw ? '<i class="newt">NEW</i>' : '') + '</span>' +
      '<div class="crbox" role="group" aria-label="Crumbs"><p><span>' + (tier >= 2 ? 'Gold flag' : 'Silver flag') + '</span><b>+' + (res ? res.crumbs : 0) + '</b></p>' +
      (tier < 2 ? '<p class="sl"><span>Gold: win with all 20 lives</span><b>+' + BP.CH_CR + '</b></p>' : '') + '</div></div>';
    mapsEl.dataset.say = (tier >= 2 ? 'Gold flag' : 'Silver flag') + (nw ? ', new' : '') + '. ' + (res ? res.crumbs : 0) + ' crumbs.';
  };
})();
