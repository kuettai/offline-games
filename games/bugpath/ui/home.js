// Bug Path UI: Home (v1.103.0, design offline-apps-design/bug-path-2/home). Its own page (#home); on Home the
// stage page (header.bar, main.bp: HUD, board, Start, 2x, chips, sheet) is hidden. A Continue card on top when a
// run is saved; then the house (v1.169.0, ui/house.js): a room a world, its stages spots on a path, a kid who walks
// to the spot you tap; a locked tap shakes the room and says what opens it. Motion: the house fades in, stars fill;
// every frame is a pure function of the clock; reduced motion = the end state, still.
// Loaded after ui/screens.js (it reads UI.setMode, UI.openNote) and before ui/main.js (UI.begin is read at tap time).
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var BP = window.BugPath, House = window.BugPathHouse;
  var $ = function (id) { return document.getElementById(id); };
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }
  var STAR = '\u2605', STAR0 = '\u2606';   // Bug Path review fix 14: unlit stars are outlines
  // v1.123.0 a crumb (a small brown nugget) for the star Crumbs hints
  var CRUMB = '<svg class="crm" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4-2.5 4.5 2L10 9l-5 1.5L1.5 8z" fill="#b8863b" stroke="#3d2a10" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  var BACK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  // Worlds still to come: shown locked, 'Coming soon' (no stages yet). Not in BP.WORLDS, so no rule sees them.
  var SOON = [
    { id: 5, name: 'The Garage', about: 'Oil on the floor. Fire hits oiled bugs x2.', tags: ['oil', 'Torch', 'Fan'], stages: [] },
    { id: 6, name: 'The Roof', about: 'Rain makes bugs wet. Sparks hit wet bugs x2.', tags: ['rain', 'crossroads', 'Elites'], stages: [] }
  ];
  function worlds() { return BP.WORLDS.concat(SOON.filter(function (w) { return !BP.WORLDS.some(function (x) { return x.id === w.id; }); })); }
  function short(n) { return n.replace(/^The /, ''); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function stars(m) { return BP.starsOf(UI.save.best[m]); }
  function have(w) { return w.stages.length ? BP.worldStars(UI.save, w) : 0; }
  function isOpen(w) { return w.stages.length > 0 && BP.worldOpen(UI.save, w.id); }
  function prevOf(w) { var all = worlds(); for (var i = 0; i < all.length; i++) if (all[i].id === w.id) return all[i - 1] || null; return null; }
  function lockNote(w) {   // '10 Desk stars to open' and n of 10 (the same words as UI.openNote)
    var p = prevOf(w), n = p ? Math.min(BP.STARS_TO_OPEN, have(p)) : 0;
    return { text: BP.STARS_TO_OPEN + ' ' + (p ? short(p.name) : '') + ' stars to open', n: n };
  }
  // The next stage to play in a world (open, not won), or null.
  function nextOf(w) { for (var i = 0; i < w.stages.length; i++) { var m = w.stages[i]; if (BP.unlocked(UI.save, m) && !(UI.save.best[m] && UI.save.best[m].won)) return m; } return null; }
  // v1.143.0 tower bans: 'Bans: Pin, Ink Pot' (this save's bans, the relax rule on)
  function bansText(m) { return BP.bansOf(UI.save, m).map(function (b) { return BP.TOWERS[b.k].name; }).join(', '); }
  function banLine(m) { var t = bansText(m); return t ? ' <span class="bns">\u00b7 Bans: ' + esc(t) + '</span>' : ''; }
  function nextLine(w) {
    var nx = nextOf(w);
    if (nx) return 'Next: <b>' + (w.stages.indexOf(nx) + 1) + ' ' + esc(BP.MAPS[nx].name) + '</b> \u00b7 ' + esc(BP.MAPS[nx].about) + banLine(nx);
    var low = w.stages.filter(function (m) { return stars(m) < 3; }).map(function (m) { return (w.stages.indexOf(m) + 1) + ' ' + esc(BP.MAPS[m].name); });
    var left = w.stages.length * 3 - have(w);
    return low.length ? 'All ' + w.stages.length + ' won. Replay for stars: <b>' + low.join(', ') + '</b> \u00b7 <span class="crl">+' + BP.worldStarCrLeft(UI.save, w) + ' crumbs</span> for the ' + left + (left === 1 ? ' star' : ' stars') + ' left.' : 'All ' + w.stages.length * 3 + ' stars.';
  }
  function starRow(n) { return '<span class="s stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i' + (i < n ? ' class="on"' : '') + '>' + (i < n ? STAR : STAR0) + '</i>'; }).join('') + '</span>'; }
  function tags(w) { return '<div class="tags">' + w.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>'; }

  // Bug Path review: the world rules How to play no longer lists (v1.151.0 cut them; places, bugs and towers have Library
  // cards): toughness and Crumbs, the grid, split tiles and the short cut, hidden bugs, the dark, oil, routes, rain,
  // Elders, the world's own towers. Numbers come from the engine. A closed box on each open world card.
  function pct(v) { return Math.round(v * 100) + '%'; }
  function rules(w) {
    var D = window.BugPathData || {}, m0 = BP.MAPS[w.stages[0]], C = BP.COMBO || {}, S = BP.STATUS || {}, out = [];
    out.push((m0.cols || BP.COLS) + ' x ' + (m0.rows || BP.ROWS) + ' squares.' + (w.mult > 1 ? ' Bugs are tougher here (about x' + w.mult + ' health).' : ''));
    out.push('Crumbs: 1 a wave held, 10 more for a win' + (w.mult > 1 ? ', all x' + w.mult + ' here' : '') + '. Each new star pays ' + BP.starCr(w.stages[0], 1) + ' more, once. A run keeps the tree it began with.');
    if (w.id === 3) {
      out.push('Split tiles: tap one to see its 4 quarters. A free quarter takes a small tower (' + Object.keys(BP.TOWERS).filter(function (k) { return BP.TOWERS[k].small; }).map(function (k) { return BP.TOWERS[k].name; }).join(', ') + '); big towers need a whole tile. Key Q steps the quarters.');
      out.push('Short cuts run through some quarters: small bugs take them, big bugs keep to the road, and nothing is built on them.');
    }
    if (BP.HIDE_FROM && BP.HIDE_FROM[w.id]) out.push((w.id === 3 ? 'From here on some' : 'Some') + ' bugs come hidden (faded, a dashed edge). A tower aims at one only in a Lamp\u2019s light, on a Magnifier base, or with a pick that sees. Splash, clouds and traps still hit them.');
    if (m0.dark) out.push('Dark: a tower outside a Lamp\u2019s light has ' + pct(BP.DARK_CUT) + ' less range and sees no hidden bugs.');
    if (w.id === 5) {
      out.push('Oil on the road: a ground bug on oil is Oiled ' + S.oil + ' s, and fire hits it x' + C.oilFire + '.');
      out.push('Roads split: two gates can lead to one store, or one road forks to two. Bugs take turns at gates and forks; the next-wave list counts each gate.');
    }
    if (w.id === 6) {
      out.push('Rain: a bug in the rain, or on the road by the gutter, is Wet ' + S.wet + ' s. Sparks and bolts hit Wet bugs x' + C.wetSpark + ', fire x' + C.wetFire + '. Every tower sees a Wet hidden bug, and a Wet boss\u2019s aura ring is x' + C.rainAura + '.');
      out.push('Crossroads: two gates share a middle road, then split to two stores.');
    }
    if (D.ELDER_FROM && w.id >= D.ELDER_FROM) out.push('The Stag Beetle, Moth Mother and Roach King come as Elders (a gold crown, a double ring): stronger auras.');
    else if (D.ELDER_BOSS5 === w.id) out.push('On ' + BP.MAPS[w.stages[4]].name + ' the Stag Beetle, Moth Mother and Roach King come as Elders (a gold crown, a double ring).');
    var req = BP.REQUIRED[w.id] || [];
    if (req.length) out.push('This world\u2019s towers always come: ' + req.map(function (k) { return BP.TOWERS[k].name; }).join(', ') + '.');
    return out;
  }
  UI.worldRules = rules;
  function rulesBox(w) { return '<details class="wrules"><summary>World rules</summary><ul>' + rules(w).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>'; }
  // ---- v1.170.0 (design bug-path-2/world-map) two screens, the PvZ2 way: Worlds (a card a world, in play order, in a
  // sideways carousel) and a world's map (its 5 stages on one road, ui/house.js). Cards are .world, maps are .wmap.
  function cnext(w) {
    var nx = nextOf(w);
    if (nx) return 'Next: <b>' + (w.stages.indexOf(nx) + 1) + ' ' + esc(BP.MAPS[nx].name) + '</b>';
    return have(w) >= w.stages.length * 3 ? 'All ' + w.stages.length * 3 + ' stars' : 'All won \u00b7 replay for stars';
  }
  function card(w, k) {
    var head = '<div class="wtop"><span class="wn">' + w.id + '</span><div class="wt"><b>' + esc(w.name) + '</b><small>' + esc(w.about) + '</small></div>';
    var art = '<span class="wart" data-art="' + w.id + '" aria-hidden="true"></span>';
    if (!isOpen(w)) {
      var L = lockNote(w), soon = !w.stages.length;
      return '<section class="world wc-' + w.id + ' locked' + (soon ? ' soon' : '') + '" data-w="' + w.id + '" style="--i:' + k + '" tabindex="0" role="button" aria-label="World ' + w.id + ', ' + esc(w.name) + ', ' + (soon ? 'coming soon. ' : 'locked. ') + L.text + ', ' + L.n + ' of ' + BP.STARS_TO_OPEN + '.">' +
        art + '<span class="lockb" aria-hidden="true">' + LOCK + '</span>' +
        '<div class="wb">' + head + '</div>' + (soon ? '<p class="soonl">Coming soon</p>' : '') +
        '<div class="lockl wst off"><b>' + L.text + '</b><span class="nn">' + L.n + '/' + BP.STARS_TO_OPEN + '</span><span class="pbar"><i data-to="' + (L.n / BP.STARS_TO_OPEN) + '"></i></span></div>' + tags(w) + '</div></section>';
    }
    var hv = have(w), max = w.stages.length * 3;
    return '<section class="world wc-' + w.id + '" data-w="' + w.id + '" style="--i:' + k + '" tabindex="0" role="button" aria-label="World ' + w.id + ', ' + esc(w.name) + ', ' + hv + ' of ' + max + ' stars. Open its map.">' +
      art + '<div class="wb">' + head +
      '<div class="wst"><span class="sv">' + STAR + '</span> <span class="hv" data-to="' + hv + '">' + hv + '</span>/' + max + '<span class="wbar"><i data-to="' + (hv / max) + '"></i></span></div></div>' +
      '<p class="cnext">' + cnext(w) + '</p></div></section>';
  }
  function nextWorld(w) { var all = worlds(); for (var i = 0; i < all.length; i++) if (all[i].id === w.id) return all[i + 1] || null; return null; }
  function stageBtn(w, m, i) {
    var b = UI.save.best[m], ok = BP.unlocked(UI.save, m), won = !!(b && b.won), n = stars(m), sc = ok && n < 3 ? BP.starCr(m, 3 - n) : 0, nx = nextOf(w), mo = BP.marksOpen(UI.save, w.id), bm = (UI.save.mk && UI.save.mk[m]) || 0;
    var chb = UI.chBadge ? UI.chBadge(m) : { html: '', say: '' };   // v1.140.0 the challenge flag
    return '<button class="btn mapb stg' + (won ? ' won' : '') + (m === nx ? ' next' : '') + (i === 4 ? ' boss' : '') + '" type="button" data-map="' + m + '"' + (ok ? '' : ' disabled') +
      ' aria-label="Stage ' + (i + 1) + ', ' + esc(BP.MAPS[m].name) + (i === 4 ? ', the boss' : '') + (ok ? won ? ', won, ' + n + (n === 1 ? ' star' : ' stars') : ', not won yet' : ', locked') + (sc ? ', ' + sc + ' star crumbs left' : '') + (mo ? ', best ' + bm + (bm === 1 ? ' mark' : ' marks') : '') + (ok ? chb.say : '') + (ok && bansText(m) ? ', bans: ' + esc(bansText(m)) : '') + '">' +
      '<span class="n">' + (ok ? i + 1 : LOCK.replace('<svg', '<svg class="ic"')) + '</span>' + (i === 4 ? '<span class="bt" aria-hidden="true">Boss</span>' : '') + starRow(n) + (sc ? '<span class="scr" aria-hidden="true">' + CRUMB + '+' + sc + '</span>' : '') + (mo && ok ? UI.markBadge(bm) : '') + (ok ? chb.html : '') + '</button>';
  }
  function mapSection(w) {
    var hv = have(w), max = w.stages.length * 3, mo = BP.marksOpen(UI.save, w.id), mks = w.stages.reduce(function (a, m) { return a + ((UI.save.mk && UI.save.mk[m]) || 0); }, 0), nw = nextWorld(w);
    return '<section class="wmap wc-' + w.id + '" data-w="' + w.id + '" hidden aria-label="World ' + w.id + ', ' + esc(w.name) + ', ' + hv + ' of ' + max + ' stars">' +
      '<div class="mhead"><button class="btn wback" type="button" aria-label="All worlds">' + BACK + '<span>Worlds</span></button><h2 class="mt"><span class="wn">' + w.id + '</span> ' + esc(short(w.name)) + '</h2>' +
      '<div class="wst"><span class="sv">' + STAR + '</span> <span class="hv" data-to="' + hv + '">' + hv + '</span>/' + max + (hv < max ? '<span class="wcl">+' + BP.worldStarCrLeft(UI.save, w) + ' crumbs left</span>' : '') + '</div></div>' +
      '<div class="mrow">' + markChip(w, mo, mks) + '</div>' +
      '<div class="scene" data-scene="' + w.id + '"><div class="sart" aria-hidden="true"></div>' + w.stages.map(function (m, i) { return stageBtn(w, m, i); }).join('') + '<div class="walker" aria-hidden="true">' + House.KID + '</div></div>' +
      '<div class="scard" aria-live="polite"></div>' +
      (nw && isOpen(nw) ? '<button class="btn nextw" type="button" data-to="' + nw.id + '">Next world: ' + nw.id + ' ' + esc(nw.name) + ' \u203a</button>' : '') +
      '<div class="wf"><p class="nextl">' + nextLine(w) + '</p>' + (UI.chLine ? UI.chLine(w) : '') + tags(w) + rulesBox(w) + '</div></section>';
  }
  // v1.158.1 (rain-marks) the marks chip says what it counts, and a tap opens the marks sheet (#mksheet): 5 marks x
  // 5 stages = 25 (each stage counts its best). Before stage 5 is won it says how to open them, and opens the sheet too.
  function mkMax(w) { return BP.MARKS.length * w.stages.length; }
  function markChip(w, mo, n) {
    return mo ? '<button class="btn wmk" type="button" data-mkw="' + w.id + '" aria-haspopup="dialog" aria-label="Marks: ' + n + ' of ' + mkMax(w) + '. What are marks?"><span class="wmkp">\u25c6 Marks ' + n + '/' + mkMax(w) + '</span></button>'
      : '<button class="btn wmk off" type="button" data-mkw="' + w.id + '" aria-haspopup="dialog" aria-label="Marks: win stage 5 to open them. What are marks?"><span class="wmkp">Marks: win stage 5</span></button>';
  }
  var mkBack = null;
  function openMarks(wid) {
    var w = worlds().filter(function (x) { return x.id === wid; })[0]; if (!w) return;
    var mo = BP.marksOpen(UI.save, wid), bm = function (m) { return (UI.save.mk && UI.save.mk[m]) || 0; }, n = w.stages.reduce(function (a, m) { return a + bm(m); }, 0);
    var last = w.stages[w.stages.length - 1], one = BP.markBest(w.stages[0], 1), pc = Math.round(BP.MARK_CR * 100);
    $('mks-h').textContent = 'Swarm marks \u00b7 ' + short(w.name);
    $('mks-b').innerHTML = '<p class="mks-n">' + (mo ? '<b>\u25c6 ' + n + '/' + mkMax(w) + '</b> is your best here: ' + BP.MARKS.length + ' marks x ' + w.stages.length + ' stages.' : '<b>Not open yet.</b> Win stage ' + w.stages.length + ', ' + esc(BP.MAPS[last].name) + ', to open them.') + '</p>' +
      '<p>Marks are ' + BP.MARKS.length + ' harder rules. Turn any of them on for one stage:</p><ul class="mks-l">' +
      BP.MARKS.map(function (x) { return '<li>' + (UI.MK_SVG ? UI.MK_SVG[x.k] : '') + '<span><b>' + esc(x.name) + '</b> ' + esc(UI.markSay ? UI.markSay(x.k, wid) : '') + '.</span></li>'; }).join('') + '</ul>' +
      '<p><b>How:</b> tap a stage. On Pick your towers, turn marks on under the towers, then Start.</p>' +
      '<p><b>Pay:</b> Crumbs +' + pc + '% a mark this run. A new best on a stage pays +' + one + ' crumbs a mark, once.</p>' +
      (mo ? '<p class="mks-s">Best a stage: ' + w.stages.map(function (m, i) { return (i + 1) + ': \u25c6' + bm(m); }).join(' \u00b7 ') + '</p>' : '');
    mkBack = document.activeElement; $('mksheet').hidden = false; $('mks-close').focus({ preventScroll: true });
  }
  function closeMarks() { $('mksheet').hidden = true; if (mkBack && document.contains(mkBack)) mkBack.focus({ preventScroll: true }); }
  $('mks-close').onclick = closeMarks;
  $('mksheet').addEventListener('click', function (e) { if (e.target === $('mksheet')) closeMarks(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('mksheet').hidden) { e.preventDefault(); e.stopPropagation(); closeMarks(); } }, true);
  UI.openMarks = openMarks;
  function contCard() {
    if (!UI.hasRun || !UI.hasRun()) return '';
    var s = UI.s, w = BP.worldOf(s.map), i = w.stages.indexOf(s.map);
    return '<section class="cont world-cont" id="cont" aria-label="Saved run"><canvas class="art" data-art="' + w.id + '" aria-hidden="true"></canvas><div class="cb">' +
      '<span class="lbl">Continue your run</span><b>' + esc(short(w.name)) + ' ' + (i + 1) + ' \u00b7 ' + esc(BP.MAPS[s.map].name) + '</b>' +
      '<span class="meta">Wave ' + Math.min(s.waves, s.wave + 1) + ' of ' + s.waves + ' \u00b7 ' + s.lives + ' lives \u00b7 ' + s.gold + ' gold</span>' +
      '<button class="btn primary go" id="cont-go" type="button">' + PLAY + 'Continue</button></div></section>';
  }

  // ---- the Continue card's art strip: one painter a world, painted once (v1.169.0: the world cards are rooms, ui/house.js)
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var PAINT = {
    1: function (g, W, H, r) {   // desk planks, a paper corner, a pencil
      for (var x = 0, i = 0; x < W; x += 46, i++) { g.fillStyle = i % 2 ? '#c39a6d' : '#b88a5c'; g.fillRect(x, 0, 46, H); g.fillStyle = 'rgba(80,50,20,.18)'; g.fillRect(x, 0, 2, H); for (var k = 0; k < 3; k++) g.fillRect(x + 6 + r() * 30, r() * H, 10 + r() * 14, 1); }
      g.save(); g.translate(W - 120, H * 0.2); g.rotate(-0.06); g.fillStyle = '#faf8f2'; g.fillRect(0, 0, 140, H); g.strokeStyle = 'rgba(70,110,170,.25)'; g.lineWidth = 1;
      for (var y = 8; y < H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(140, y); g.stroke(); } g.restore();
      g.save(); g.translate(26, H * 0.62); g.rotate(-0.12); g.fillStyle = '#e3b23c'; g.fillRect(0, -4, 70, 8); g.fillStyle = '#e9cfa3'; g.beginPath(); g.moveTo(70, -4); g.lineTo(84, 0); g.lineTo(70, 4); g.fill();
      g.fillStyle = '#333'; g.beginPath(); g.moveTo(80, -1.2); g.lineTo(84, 0); g.lineTo(80, 1.2); g.fill(); g.fillStyle = '#d9867a'; g.fillRect(-8, -4, 8, 8); g.restore();
    },
    2: function (g, W, H, r) {   // grass, clover, a puddle, flowers
      g.fillStyle = '#7fa85a'; g.fillRect(0, 0, W, H); g.fillStyle = '#6f9a4c';
      for (var i = 0; i < W / 3; i++) g.fillRect(r() * W, r() * H, 1.5, 4 + r() * 4);
      g.fillStyle = '#9cc07a'; for (i = 0; i < 26; i++) { var x = r() * W, y = r() * H; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.arc(x + 3, y, 2.4, 0, 7); g.arc(x + 1.5, y - 2.6, 2.4, 0, 7); g.fill(); }
      g.fillStyle = '#9fc3dc'; g.beginPath(); g.ellipse(W * 0.68, H * 0.55, 38, Math.min(12, H * 0.3), 0, 0, 7); g.fill();
      [[0.2, 0.3, '#f2c94c'], [0.44, 0.7, '#ffffff'], [0.9, 0.35, '#e98fa3']].forEach(function (f) { g.fillStyle = f[2]; for (var k = 0; k < 5; k++) { g.beginPath(); g.arc(W * f[0] + Math.cos(k * 1.26) * 3.5, H * f[1] + Math.sin(k * 1.26) * 3.5, 2.6, 0, 7); g.fill(); } g.fillStyle = '#c07a1a'; g.beginPath(); g.arc(W * f[0], H * f[1], 2, 0, 7); g.fill(); });
    },
    3: function (g, W, H) {      // blue tiles, white grout, one split tile
      g.fillStyle = '#f4f8fb'; g.fillRect(0, 0, W, H); var s = 22;
      for (var y = 1; y < H; y += s) for (var x = 1; x < W; x += s) { g.fillStyle = ((x / s + y / s) | 0) % 2 ? '#a8c4da' : '#b7cfe2'; g.fillRect(x, y, s - 2, s - 2); }
      g.fillStyle = '#f4f8fb'; g.fillRect(1 + s * 5 + 9, 1, 2, H); g.fillRect(1 + s * 5, 1 + 9, s - 2, 2);
    },
    4: function (g, W, H, r) {   // dusky planks, a warm lamp pool
      for (var y = 0, i = 0; y < H; y += 14, i++) { g.fillStyle = i % 2 ? '#7b6790' : '#6e5a80'; g.fillRect(0, y, W, 14); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, W, 1); for (var k = 0; k < 4; k++) g.fillRect(r() * W, y, 1, 14); }
      var gx = W * 0.3, gr = g.createRadialGradient(gx, H * 0.5, 2, gx, H * 0.5, 70); gr.addColorStop(0, 'rgba(255,214,130,.75)'); gr.addColorStop(1, 'rgba(255,214,130,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#f6d27a'; g.beginPath(); g.arc(gx, H * 0.5, 5, 0, 7); g.fill();
    },
    5: function (g, W, H, r) {   // concrete, pegboard, an oil blot
      g.fillStyle = '#a7a69f'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.06)'; for (var i = 0; i < W / 2; i++) g.fillRect(r() * W, r() * H, 2, 2);
      g.fillStyle = '#c9c7bf'; g.fillRect(W * 0.55, 0, W * 0.45, H * 0.55); g.fillStyle = '#5d5a54';
      for (var y = 6; y < H * 0.55; y += 9) for (var x = W * 0.55 + 6; x < W; x += 9) { g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
      g.fillStyle = '#26262a'; g.beginPath(); g.ellipse(W * 0.28, H * 0.6, 30, Math.min(11, H * 0.28), 0.2, 0, 7); g.fill();
    },
    6: function (g, W, H) {      // slate rows, rain
      for (var y = 0, i = 0; y < H; y += 12, i++) for (var x = (i % 2) * -14; x < W; x += 28) { g.fillStyle = (x / 28 + i) % 3 < 1 ? '#5d6b73' : '#56646c'; g.fillRect(x + 1, y + 1, 26, 10); }
      g.strokeStyle = '#8b99a1'; g.lineWidth = 1; for (x = -20; x < W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, H); g.stroke(); }
    }
  };
  var arts = [];   // { cv, base (offscreen), id, open }
  function paintArts() {
    arts = [];
    document.querySelectorAll('#home canvas.art').forEach(function (cv) {
      var W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1), id = +cv.dataset.art;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      PAINT[id](g, W, H, rnd(id * 977));
      var base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; base.getContext('2d').drawImage(cv, 0, 0);
      arts.push({ cv: cv, g: g, base: base, W: W, H: H, dpr: dpr });
    });
  }

  // ---- motion: one loop, the clock decides everything; stops when still
  var raf = 0, t0 = 0, fill = false, FILL_A = 0.55, FILL_B = 1.75, ANT_T = FILL_B + 0.05, frames = 0;   // ANT_T: the loop's end
  function damp(p) { var k = 6; return p >= 1 ? 1 : 1 - (1 + k * p) * Math.exp(-k * p); }   // critical damping: never passes 1
  function frameAt(t) {
    frames++;
    var p = fill ? damp(Math.max(0, (t - FILL_A) / (FILL_B - FILL_A))) : 1;
    document.querySelectorAll('#home .hv').forEach(function (e) { e.textContent = Math.round(+e.dataset.to * p); });
    document.querySelectorAll('#home .wbar i, #home .pbar i').forEach(function (e) { e.style.width = (+e.dataset.to * p * 100) + '%'; });
  }
  function loop(now) {
    if (!t0) t0 = now;
    var t = Math.min((now - t0) / 1000, ANT_T + 0.1);
    frameAt(t);
    raf = t < ANT_T && !$('home').hidden ? requestAnimationFrame(loop) : 0;
  }
  function startMotion(withFill) {
    if (raf) cancelAnimationFrame(raf); raf = 0; t0 = 0; fill = withFill;
    var home = $('home'); home.classList.toggle('enter', !reduced()); home.classList.toggle('fill', withFill && !reduced());
    if (reduced()) { frameAt(ANT_T + 1); return; }
    raf = requestAnimationFrame(loop);
  }

  // ---- render
  var shown = null;   // stars per world at the last render: a gain (a win) fills the stars again
  function total() { return worlds().map(have).join(','); }
  var view = 'map', cw = 0;   // which screen Home shows, and the world whose map it is
  function renderHome(opts) {
    opts = opts || {};
    var body = $('home-body'), all = worlds();
    $('crumbs-n').textContent = UI.save.crumbs;
    body.innerHTML = contCard() +
      '<section class="wpick" id="wpick" hidden aria-labelledby="wpick-h"><h2 id="wpick-h">Worlds</h2>' +
      '<div class="wcar" id="wcar">' + all.map(card).join('') + '</div>' +
      '<div class="wdots" aria-hidden="true">' + all.map(function (w) { return '<i data-w="' + w.id + '"' + (isOpen(w) ? '' : ' class="off"') + '>' + w.id + '</i>'; }).join('') + '</div>' +
      '<p class="foot">Swipe for the next world. Tap one to open its map.</p></section>' +
      '<div class="wmaps" id="wmaps">' + all.filter(isOpen).map(mapSection).join('') + '</div>';
    body.querySelectorAll('.mapb').forEach(function (b) {
      b.onclick = function (e) { tapSpot(+b.dataset.map, e.detail === 0); };
      b.onkeydown = function (e) { stepKey(e, +b.dataset.map); };
    });
    body.querySelectorAll('.wmk[data-mkw]').forEach(function (b) { b.onclick = function () { openMarks(+b.dataset.mkw); }; });
    body.querySelectorAll('.wcar .world').forEach(function (c) {
      var go = function () { if (c.classList.contains('locked')) tapLocked(c); else showWorld(+c.dataset.w, true); };
      c.onclick = go;
      c.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); return; }
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        var to = d > 0 ? c.nextElementSibling : d < 0 ? c.previousElementSibling : null;
        if (e.key === 'Home') to = c.parentNode.firstElementChild; else if (e.key === 'End') to = c.parentNode.lastElementChild;
        if (!d && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault(); if (to) { to.focus({ preventScroll: true }); carTo(to); }
      };
    });
    body.querySelectorAll('.wback').forEach(function (b) { b.onclick = function () { showWorlds(); }; });
    body.querySelectorAll('.nextw').forEach(function (b) { b.onclick = function () { showWorld(+b.dataset.to, true); }; });
    $('wcar').addEventListener('scroll', dotsNow, { passive: true });
    if ($('cont-go')) $('cont-go').onclick = function () { UI.last = 0; UI.setMode('play'); };
    var now = total(), gain = shown === null || now.split(',').some(function (v, i) { return +v > +(shown.split(',')[i] || 0); });
    var first = shown === null;
    shown = now;
    paintArts();
    var spot = startSpot();
    cw = BP.worldOf(spot).id; view = 'map';
    showWorld(cw, false, spot, opts);
    startMotion(gain);
    // a win opened the next stage of this world: the kid walks on to it
    var on = gain && !first && UI.save.best[spot] && UI.save.best[spot].won ? stepFrom(spot, 1) : 0;
    if (on && !(UI.save.best[on] && UI.save.best[on].won)) setTimeout(function () { if (!$('home').hidden && view === 'map' && House.here === spot && !House.walking) House.go(on); }, reduced() ? 0 : 450);
  }
  function worldById(id) { return worlds().filter(function (x) { return x.id === id; })[0]; }
  // the stage the kid stands on in world w: the saved spot when it is in w, else its next stage, else its last open one
  function spotIn(w) {
    var hs = UI.save.hs, op = w.stages.filter(open);
    if (hs && op.indexOf(hs) >= 0) return hs;
    if (UI.hasRun && UI.hasRun() && op.indexOf(UI.s.map) >= 0) return UI.s.map;
    return nextOf(w) || op[op.length - 1] || w.stages[0];
  }
  function wonRun(w) { var n = 0; while (n < w.stages.length && UI.save.best[w.stages[n]] && UI.save.best[w.stages[n]].won) n++; return n; }
  // Show world wid's map: the kid on spot (or spotIn); user = a tap from Worlds / Next world (hs follows it, focus, top)
  function showWorld(wid, user, spot, opts) {
    opts = opts || {};
    var w = worldById(wid), sec = document.querySelector('#home .wmap[data-w="' + wid + '"]'); if (!w || !sec) return;
    view = 'map'; cw = wid;
    $('wpick').hidden = true;
    document.querySelectorAll('#home .wmap').forEach(function (x) { x.hidden = x !== sec; });
    var m = spot || spotIn(w);
    House.mount(sec.querySelector('.scene'), { wid: wid, stages: w.stages, spot: m, done: wonRun(w), onArrive: arrived });
    fillCard(House.here);
    if (user && UI.save.hs !== House.here) { UI.save.hs = House.here; UI.write(); }
    if (!opts.keepScroll) {
      var here = sec.querySelector('.mapb.here');
      window.scrollTo(0, 0);
      if (!$('cont') && here) {   // the kid's stage below the fold: scroll it to the middle of the free strip (under the bar, over the stage card)
        var r = here.getBoundingClientRect(), c = sec.querySelector('.scard').getBoundingClientRect(), top = document.querySelector('#home .htop').getBoundingClientRect().bottom, low = innerHeight - c.height - 8;
        if (r.bottom + 24 > low) window.scrollBy(0, Math.round(r.top + r.height / 2 - (top + low) / 2));
      }
    }
    if (!opts.noFocus) {
      var f = (!user && $('cont-go')) || sec.querySelector('.mapb.here') || sec.querySelector('.mapb:not([disabled])');
      if (f) f.focus({ preventScroll: true });
    }
  }
  function showWorlds() {
    view = 'worlds'; House.unmount();
    document.querySelectorAll('#home .wmap').forEach(function (x) { x.hidden = true; });
    $('wpick').hidden = false;
    paintCards();
    document.querySelectorAll('#home .wcar .world').forEach(function (c) { c.classList.toggle('here', +c.dataset.w === cw); });
    var c = document.querySelector('#home .wcar .world[data-w="' + cw + '"]') || document.querySelector('#home .wcar .world');
    window.scrollTo(0, 0); carTo(c, true); c.focus({ preventScroll: true }); dotsNow();
  }
  UI.homeView = function () { return { view: view, world: cw }; };
  UI.showWorld = function (wid) { showWorld(wid, true); }; UI.showWorlds = showWorlds;
  // the carousel: centre a card (a smooth scroll unless reduced motion or now)
  function carTo(c, now) {
    var car = $('wcar'); if (!c || !car) return;
    var x = c.offsetLeft - (car.clientWidth - c.offsetWidth) / 2;
    if (car.scrollTo) car.scrollTo({ left: Math.max(0, x), behavior: now || reduced() ? 'auto' : 'smooth' }); else car.scrollLeft = x;
  }
  function dotsNow() {
    var car = $('wcar'); if (!car) return;
    var mid = car.scrollLeft + car.clientWidth / 2, best = 0, bd = 1e9;
    car.querySelectorAll('.world').forEach(function (c) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = +c.dataset.w; } });
    document.querySelectorAll('#home .wdots i').forEach(function (i) { i.classList.toggle('on', +i.dataset.w === best); });
  }
  // the world cards' art: each card's room scene (house.js room()), built when Worlds shows, once a size
  function paintCards() {
    if (!window.BugPathBG || !BugPathBG.kit) return;
    document.querySelectorAll('#home .wcar .wart').forEach(function (a) {
      var W = a.clientWidth, Hh = a.clientHeight, key = W + 'x' + Hh; if (!W || !Hh || a.dataset.k === key) return;
      a.dataset.k = key; a.innerHTML = House.room(+a.dataset.art, W, Hh, null, null);
    });
  }
  // the stage card under the map: the kid's stage, its about line, stars, bans, Play
  // combo-balance: a stage theme on its card ('Theme: Flyers, then Shields'); none: ''
  function themeText(m) { var T = (BP.THEMES || {})[m] || []; return T.length ? ' \u00b7 Theme: ' + esc(T.map(function (P) { return BP.THEME_INFO[P.k].name; }).join(', then ')) : ''; }
  UI.themeText = themeText;
  function fillCard(m) {
    var sec = document.querySelector('#home .wmap:not([hidden])'), c = sec && sec.querySelector('.scard'); if (!c || !BP.MAPS[m]) return;
    var w = BP.worldOf(m), i = w.stages.indexOf(m), t = bansText(m), b = UI.save.best[m], won = !!(b && b.won);
    c.dataset.map = m;
    c.innerHTML = '<div class="sct"><b>' + (i === 4 ? 'Boss \u00b7 ' : 'Stage ' + (i + 1) + ' \u00b7 ') + esc(BP.MAPS[m].name) + '</b>' + starRow(stars(m)) +
      '<small>' + esc(BP.MAPS[m].about) + (t ? ' \u00b7 Bans: ' + esc(t) : '') + themeText(m) + '</small></div>' +
      '<button class="btn primary sgo" type="button" aria-label="Play stage ' + (i + 1) + ', ' + esc(BP.MAPS[m].name) + '">' + PLAY + (won ? 'Again' : 'Play') + '</button>';
    c.querySelector('.sgo').onclick = function () { tapStage(m); };
  }
  // ---- which spot the kid stands on, taps, arrows
  function order() { var o = []; BP.WORLDS.forEach(function (w) { o = o.concat(w.stages); }); return o; }
  function open(m) { return BP.unlocked(UI.save, m) && BP.worldOpen(UI.save, BP.worldOf(m).id); }
  // the saved spot; else the run's stage; else the newest open stage not won yet; else the last open one
  function startSpot() {
    var all = order().filter(open), hs = UI.save.hs;
    if (hs && open(hs)) return hs;
    if (UI.hasRun && UI.hasRun() && open(UI.s.map)) return UI.s.map;
    for (var i = all.length - 1; i >= 0; i--) if (!(UI.save.best[all[i]] && UI.save.best[all[i]].won)) return all[i];
    return all[all.length - 1] || 1;
  }
  // the next (d = 1) or last (d = -1) open stage from m in its world; 0 if none
  function stepFrom(m, d) { var all = BP.worldOf(m).stages, i = all.indexOf(m) + d; for (; i >= 0 && i < all.length; i += d) if (open(all[i])) return all[i]; return 0; }
  function arrived(m) { fillCard(m); if (UI.save.hs !== m) { UI.save.hs = m; UI.write(); } }
  // A tap walks the kid to the stage (the stage card shows it); a tap on the kid's own stage opens it. A key opens at once.
  function tapSpot(m, key) {
    if (!open(m)) return;
    if (key) { House.go(m, null, true); tapStage(m); return; }
    if (House.walking) { if (House.target === m) { House.finish(); tapStage(m); } else House.go(m); return; }
    if (House.here === m) { tapStage(m); return; }
    House.go(m);
  }
  // Arrows: the kid walks to the next or last open stage of this world, and focus goes with it. Home / End: the first / last.
  function stepKey(e, m) {
    var k = e.key, to = 0, op = BP.worldOf(m).stages.filter(open);
    if (k === 'ArrowRight' || k === 'ArrowDown') to = stepFrom(m, 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp') to = stepFrom(m, -1);
    else if (k === 'Home') to = op[0];
    else if (k === 'End') to = op[op.length - 1];
    else return;
    e.preventDefault();
    if (!to || to === m) return;
    var b = document.querySelector('#home .mapb[data-map="' + to + '"]'); if (b) b.focus();
    House.go(to);
  }
  // Esc on a world's map: back to Worlds (sheets and asks catch Esc first)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented || $('home').hidden || UI.mode !== 'pick' || view !== 'map') return;
    if (!$('leave').hidden || !$('help').hidden || !$('mksheet').hidden || document.querySelector('.hsheet:not([hidden]), [role="dialog"]:not([hidden])')) return;
    e.preventDefault(); showWorlds();
  });
  // A stage tap: with a run saved, ask first (Q2).
  var leaveTo = 0;
  function tapStage(m) {
    if (UI.hasRun && UI.hasRun()) {
      var s = UI.s, w = BP.worldOf(s.map);
      leaveTo = m;
      $('leave-h').textContent = 'Leave ' + BP.MAPS[s.map].name + '?';
      $('leave-t').textContent = s.wave > 0 ? 'Wave ' + Math.min(s.waves, s.wave + 1) + ' counts as a loss.' : 'It has not started yet: nothing is lost.';
      $('leave').hidden = false; $('leave-keep').focus({ preventScroll: true });
      return w;
    }
    UI.begin(m);
  }
  function closeLeave() { $('leave').hidden = true; leaveTo = 0; }
  $('leave-keep').onclick = function () { var m = leaveTo; closeLeave(); var b = document.querySelector('#home .mapb[data-map="' + m + '"]'); if (b) b.focus({ preventScroll: true }); };
  $('leave-go').onclick = function () { var m = leaveTo; closeLeave(); UI.begin(m); };
  // A locked tap: the card shakes 4 times (6 px, decaying), the lock turns ink, a toast says what opens it.
  var toastT = 0, taps = 0;
  function homeToast(t, ms) { var e = $('home-toast'); e.textContent = t; clearTimeout(toastT); toastT = setTimeout(function () { e.textContent = ''; }, ms || 2400); }
  UI.homeToast = homeToast;
  function lockText(w) {
    if (!w.stages.length) return w.name + ' is coming soon.';
    var p = prevOf(w); if (!p) return '';
    if (!isOpen(p)) return 'Open ' + p.name + ' first.';
    var need = BP.STARS_TO_OPEN - have(p), best = null, room = -1;
    p.stages.forEach(function (m, i) { if (!BP.unlocked(UI.save, m)) return; var r = 3 - stars(m); if (r > room) { room = r; best = (i + 1) + ' ' + BP.MAPS[m].name; } });
    return need + ' more ' + short(p.name) + (need === 1 ? ' star opens ' : ' stars open ') + w.name.replace(/^The /, 'the ') + '.' + (best ? ' Try ' + best + '.' : '');
  }
  function tapLocked(c) {
    taps++;
    var w = worlds().filter(function (x) { return x.id === +c.dataset.w; })[0];
    document.querySelectorAll('#home .world.tapped').forEach(function (x) { if (x !== c) x.classList.remove('tapped'); });
    c.classList.add('tapped');
    homeToast(lockText(w));
    if (!reduced() && c.animate) c.animate([0, -6, 5, -4, 3, -2, 1, 0].map(function (x) { return { transform: 'translateX(' + x + 'px)' }; }), { duration: 420, easing: 'linear' });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('leave').hidden) { e.preventDefault(); e.stopPropagation(); $('leave-keep').click(); }
  }, true);

  // ---- the ? sheet (How to play, keys): on Home and in the pause menu
  var helpBack = null;
  function openHelp() { helpBack = document.activeElement; $('help').hidden = false; $('help-close').focus({ preventScroll: true }); }
  function closeHelp() { $('help').hidden = true; if (helpBack && document.contains(helpBack) && helpBack.offsetParent !== null) helpBack.focus({ preventScroll: true }); }
  $('helpb').onclick = openHelp; $('helpp').onclick = openHelp; $('help-close').onclick = closeHelp;
  // v1.151.0 the icon key (ui/icons.js, the same list as the Library's Icons tab) and the Library button
  if (window.BugPathIcons) $('help-icons').innerHTML = BugPathIcons.keyHTML();
  $('help-lib').onclick = function () { closeHelp(); if (window.BugPathLib) BugPathLib.open({}); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('help').hidden) { e.preventDefault(); e.stopPropagation(); closeHelp(); } }, true);
  $('treeb').onclick = function () { UI.setMode('tree'); };
  $('libb').onclick = function () { if (window.BugPathLib) BugPathLib.open({}); };
  $('home-back').onclick = function () { UI.setMode('pick'); };
  window.addEventListener('resize', function () { if (!$('home').hidden && UI.mode === 'pick') { paintArts(); frameAt(reduced() || !raf ? ANT_T + 1 : 0); if (view === 'map') House.relayout(); else { paintCards(); dotsNow(); } } });

  // Home, the tree and the loadout share the home shell; the tree and the loadout use the board's panel, moved in.
  function showHome(m) {
    var on = m === 'pick' || m === 'tree' || m === 'kit', panel = $('panel'), wrap = $('wrap');
    var was = !$('home').hidden;
    document.body.classList.toggle('on-home', on); $('home').hidden = !on;
    var sub = m === 'tree' || m === 'kit';
    if (m !== 'pick') { clearTimeout(toastT); $('home-toast').textContent = ''; }
    $('home').classList.toggle('sub', sub);
    document.querySelector('#home .hexit').hidden = sub; $('home-back').hidden = !sub; $('hr2').hidden = sub;
    // v1.169.1 the tree and the loadout: Esc and the phone's back go Home too (js/app.js OGBack; #home-back is the button)
    if (window.OGBack) { if (sub) OGBack.set($('home-back').onclick, { header: false }); else if (OGBack.on) OGBack.clear(); }
    $('home-h').textContent = m === 'tree' ? 'Tower tree' : m === 'kit' ? 'Pick your towers' : 'Bug Path';
    if (sub) { if (panel.parentNode !== $('home-body')) { $('home-body').innerHTML = ''; $('home-body').appendChild(panel); } panel.classList.add('page'); window.scrollTo(0, 0); }
    else if (panel.parentNode !== wrap) { wrap.insertBefore(panel, $('toast')); panel.classList.remove('page'); }
    if (!on) { closeLeave(); House.unmount(); if (raf) cancelAnimationFrame(raf); raf = 0; if (was && UI.fit) { window.scrollTo(0, 0); UI.fit(); if (m === 'play') $('board').focus({ preventScroll: true }); } }
  }
  UI.renderHome = renderHome; UI.showHome = showHome;
  UI.homeTest = { get frames() { return frames; }, get animating() { return !!raf; }, get taps() { return taps; }, lockText: lockText, frameAt: frameAt };
})();
