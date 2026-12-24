// Bug Path UI, screens part 5 of 5: setMode and the next-wave list.
(function () {
  'use strict';
  var priv = window.BugPathScreens;   // names shared between the screens parts (CODE-STRUCTURE.md)
  var scr = priv.st;
  var $ = priv.$, BP = priv.BP, PAUSE_ICON = priv.PAUSE_ICON, PLAY_ICON = priv.PLAY_ICON, UI = priv.UI,
      againBtn = priv.againBtn, drawIcs = priv.drawIcs, forkSay = priv.forkSay, goBtn = priv.goBtn, hud = priv.hud,
      kitView = priv.kitView, live = priv.live, lossBox = priv.lossBox, mapsEl = priv.mapsEl, panel = priv.panel,
      pauseBtn = priv.pauseBtn, pnText = priv.pnText, pnTitle = priv.pnTitle, refresh = priv.refresh,
      tell = priv.tell, toast = priv.toast, treeView = priv.treeView, winBox = priv.winBox;
  priv.nextList = nextList; priv.plural = plural;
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
  UI.forkSay = forkSay; UI.drawIcs = drawIcs; UI.hud = hud; UI.refresh = refresh; UI.tell = tell; UI.toast = toast; UI.setMode = setMode;
})();
