// Roll Brick UI: canvas drawing (tiles seen from above with a thin front side, the brick as a box),
// swipe / the shared pad / keys, Undo, Reset, pause, 60 levels + Daily (?daily), stars, and the save
// og.rollbrick.v1 (RollBrick.readSave). Reduced motion: the brick jumps to its new place and does not drop.
(function () {
  'use strict';
  var KEY = 'og.rollbrick.v1';
  var R = RollBrick;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), ctx = canvas.getContext('2d'), wrap = $('wrap'), main = $('rb');
  var lvEl = $('lv'), movesEl = $('moves'), parEl = $('par'), pauseBtn = $('pause'), msgEl = $('msg');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnStars = $('pn-stars');
  var goBtn = $('go'), goLabel = $('go-label'), againBtn = $('again'), live = $('live');
  var grid = $('grid'), levelsEl = $('levels'), undoBtn = $('undo'), resetBtn = $('reset');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var WHY = { edge: 'Part of the brick was off the floor.', fragile: 'The cracked tile broke under the standing brick.', bridge: 'The bridge closed under the brick.' };

  if (window.Stats && !Stats.get(R.STATS.id)) Stats.register(R.STATS);
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var sv = R.blankSave(), lv = null, g = null, st = null, hist = [], path = '', falls = 0;
  var mode = 'ready';            // ready | playing | paused | fell | win
  var elapsed = 0, runFrom = 0;  // ms played; runFrom: when the clock last started
  var fell = null, anim = null, colors = {}, L = null, panelAt = 0;

  // ---- clock ----
  function now() { return performance.now(); }
  function clock() { return elapsed + (mode === 'playing' && runFrom ? now() - runFrom : 0); }
  function stopClock() { if (runFrom) { elapsed += now() - runFrom; runFrom = 0; } }

  // ---- saving ----
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    sv = R.readSave(raw);
    var at = 0;
    try { at = +(JSON.parse(raw) || {}).at || 0; } catch (e) { at = 0; }
    sv.at = at >= 1 && at <= R.unlocked(sv) ? at : R.unlocked(sv);
  }
  function save() {
    if (lv && mode !== 'win') sv.cur = { lv: lv.day ? 'daily' : lv.num, day: lv.day, path: path, t: Math.round(clock()), falls: falls };
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, best: sv.best, moves: sv.moves, days: sv.days, cur: sv.cur, at: sv.at, paused: mode === 'paused' })); } catch (e) { /* not saved */ }
  }

  // ---- levels ----
  function today() { return R.dayKey(new Date()); }
  function begin(level) {
    lv = level; g = R.grid(lv); st = R.startState(lv); hist = []; path = ''; falls = 0; elapsed = 0; runFrom = 0; fell = null; anim = null;
    if (!lv.day) sv.at = lv.num;
    layout();
    setMode('ready');
  }
  function playLevel(n) { begin(R.level(n)); }
  function playDaily() {
    var k = today();
    if (lv && lv.day === k && mode !== 'win') { if (mode === 'paused') setMode('playing'); return; }
    if (sv.cur && sv.cur.lv === 'daily' && sv.cur.day === k && restore(sv.cur)) return;
    begin(R.daily(k));
  }
  // Rebuild a game from a saved cur. False when it does not replay cleanly.
  function restore(cur) {
    var level = cur.lv === 'daily' ? R.daily(cur.day) : R.level(cur.lv);
    if (!level) return false;
    var r = R.play(level, cur.path);
    if (r.fell || r.won) return false;
    lv = level; g = R.grid(lv); st = R.startState(lv); hist = []; path = '';
    for (var i = 0; i < cur.path.length; i++) { var m = R.move(g, st, cur.path.charAt(i)); hist.push(st); st = { b: m.b, mask: m.mask }; }
    path = cur.path; falls = cur.falls || 0; elapsed = cur.t || 0; runFrom = 0; fell = null; anim = null;
    layout();
    setMode(path.length ? 'paused' : 'ready');
    return true;
  }
  function name() { return lv.day ? 'Daily' : 'Level ' + lv.num; }
  function starText(n) { var s = ''; for (var i = 1; i <= 3; i++) s += i <= n ? '\u2605' : '<span class="off">\u2605</span>'; return s; }

  // ---- flow ----
  function setMode(m) {
    var was = mode;
    if (was === 'playing' && m !== 'playing') stopClock();
    mode = m;
    if (m === 'playing' && !runFrom) runFrom = now();
    var showPanel = m !== 'playing';
    panel.hidden = !showPanel;
    panel.classList.toggle('see', m === 'fell' || m === 'win' || m === 'ready');
    main.classList.toggle('paused', m === 'paused');
    if (showPanel) panelAt = now();
    pauseBtn.disabled = m !== 'playing' && m !== 'paused';
    pauseBtn.setAttribute('aria-pressed', m === 'paused' ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', m === 'paused' ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = m === 'paused' ? PLAY_ICON : PAUSE_ICON;
    againBtn.hidden = true;
    pnStars.innerHTML = '';
    if (m === 'ready') {
      pnTitle.textContent = name();
      pnText.textContent = (R.newIdea(lv) || 'Stand the brick up on the hole.') + ' Par ' + lv.par + '.';
      goLabel.textContent = 'Start';
    }
    if (m === 'paused') { pnTitle.textContent = 'Paused'; pnText.textContent = name() + '. ' + path.length + ' moves so far. Par ' + lv.par + '.'; goLabel.textContent = 'Resume'; }
    if (m === 'fell') {
      pnTitle.textContent = 'It fell';
      pnText.textContent = WHY[fell.why] || '';
      goLabel.textContent = 'Undo';
      againBtn.textContent = 'Reset'; againBtn.hidden = false;
    }
    if (m === 'playing') msgEl.textContent = msgEl.textContent || 'Swipe on the board or use the pad.';
    else if (m !== 'win') msgEl.textContent = '';
    undoBtn.disabled = !(m === 'playing' || m === 'fell') || (!hist.length && m !== 'fell');
    resetBtn.disabled = m === 'ready' || m === 'paused' || (!path.length && m !== 'fell' && m !== 'win');
    if (showPanel && m !== 'win' && !levelsEl.contains(document.activeElement)) goBtn.focus({ preventScroll: true });
    live.textContent = showPanel && m !== 'win' ? pnTitle.textContent + '. ' + pnText.textContent : '';
    canvas.dataset.mode = m;
    save();
    render();
  }
  function go() {
    if (mode === 'ready' || mode === 'paused') setMode('playing');
    else if (mode === 'fell') undo();
    else if (mode === 'win') {
      if (lv.day || lv.num >= R.COUNT) begin(R.level(Math.min(R.COUNT, R.unlocked(sv))));
      else playLevel(lv.num + 1);
    }
  }
  function pause() { if (mode === 'playing') { finishAnim(); setMode('paused'); } }

  function tipTo(d) {
    if (mode === 'ready') setMode('playing');
    if (mode !== 'playing') return;
    finishAnim();
    var r = R.move(g, st, d);
    var from = st.b;
    if (r.fell) {
      falls++;
      fell = { b: r.b, why: r.why };
      anim = mq.matches ? null : { from: from, to: r.b, t0: now(), dur: 130, drop: 420 };
      if (window.FX) FX.vibrate(20);
      if (anim) { canvas.dataset.mode = 'falling'; mode = 'falling'; loop(); setTimeout(function () { if (mode === 'falling') afterFall(); }, anim.dur + anim.drop); }
      else afterFall();
      return;
    }
    hist.push(st);
    st = { b: r.b, mask: r.mask };
    path += d;
    msgEl.textContent = r.toggled.length ? r.toggled.map(function (gr) { return 'Bridge ' + (gr + 1) + ((r.mask >> gr) & 1 ? ' opened.' : ' closed.'); }).join(' ') : '';
    if (r.toggled.length) live.textContent = msgEl.textContent;
    anim = mq.matches ? null : { from: from, to: r.b, t0: now(), dur: 130, drop: 0 };
    undoBtn.disabled = false; resetBtn.disabled = false;
    canvas.dataset.moves = String(path.length);
    if (r.won) { won(); return; }
    save();
    if (anim) loop(); else render();
  }
  function afterFall() {
    anim = null;
    if (!mq.matches) { wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake'); }
    mode = 'playing';
    setMode('fell');
  }
  function undo() {
    if (mode === 'fell') { fell = null; setMode('playing'); return; }
    if (mode !== 'playing' || !hist.length) return;
    finishAnim();
    st = hist.pop(); path = path.slice(0, -1);
    msgEl.textContent = '';
    canvas.dataset.moves = String(path.length);
    undoBtn.disabled = !hist.length; resetBtn.disabled = !path.length;
    save(); render();
  }
  function reset() {
    if (mode === 'win') { begin(lv); setMode('playing'); return; }
    if (mode !== 'playing' && mode !== 'fell') return;
    finishAnim();
    st = R.startState(lv); hist = []; path = ''; fell = null;
    msgEl.textContent = '';
    canvas.dataset.moves = '0';
    setMode('playing');
  }
  function won() {
    stopClock();
    var n = path.length, s = R.clear(sv, lv, n);
    if (!lv.day) sv.at = Math.min(R.COUNT, lv.num + 1);
    sv.cur = null;
    Stats.record('rollbrick', { result: 'win', score: lv.day ? undefined : lv.num, level: 'all', timeMs: Math.round(elapsed), daily: !!lv.day,
      extra: { moves: n, falls: falls, daily: lv.day ? 1 : 0, stars: s } });
    mode = 'win';
    canvas.dataset.mode = 'win';
    save();
    if (anim) loop(); else render();
    buildGrid();
    setTimeout(function () {
      if (mode !== 'win') return;
      setMode('win');
      if (window.FX) {
        var r = canvas.getBoundingClientRect();
        FX.burst({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 12, 0.8);
        if (s === 3) FX.confetti(50);
        FX.vibrate(30);
      }
      pnTitle.textContent = lv.day ? 'Daily cleared' : 'Level ' + lv.num + ' cleared';
      pnStars.innerHTML = starText(s);
      pnStars.setAttribute('aria-label', s + (s === 1 ? ' star' : ' stars'));
      pnText.textContent = n + ' moves. Par ' + lv.par + '.' + (n <= lv.par ? ' Perfect!' : '');
      var last = !lv.day && lv.num >= R.COUNT;
      goLabel.textContent = lv.day ? 'Level ' + R.unlocked(sv) : last ? 'Level ' + R.COUNT : 'Next level';
      if (last) pnText.textContent += ' All ' + R.COUNT + ' levels cleared!';
      againBtn.textContent = 'Play again'; againBtn.hidden = false;
      resetBtn.disabled = true; undoBtn.disabled = true;
      live.textContent = pnTitle.textContent + '. ' + s + ' stars. ' + pnText.textContent;
      goBtn.focus({ preventScroll: true });
    }, mq.matches ? 150 : 400);
  }

  // ---- drawing ----
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['--fg', '--card', '--card-2', '--line', '--spot', '--ok', '--muted', '--pencil', '--bg'].forEach(function (k) { colors[k] = cs.getPropertyValue(k).trim(); });
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    colors.crack = dark ? '#5c4d36' : '#dcc7a3';
    colors.side = dark ? '#0c0c0c' : '#9d9d96';
    colors.hole = dark ? '#000000' : '#111111';
    colors.edge = dark ? '#000000' : '#111111';
  }
  // Tile size and where row 0 starts, from the level's shape and the room on screen.
  function layout() {
    if (!lv) return;
    var cols = g.w, rows = g.h;
    var w = Math.max(274, wrap.clientWidth - 6);
    var maxH = Math.max(230, Math.min(420, (window.innerHeight || 700) - 360));
    var s = Math.floor(Math.min(48, (w - 16) / cols, (maxH - 16) / (rows + 1.2)));
    var u = s * 0.5, sd = Math.max(3, Math.round(s * 0.14));
    // At least 300 px tall, so the boxes over the board (start, fall, clear) always fit.
    var need = rows * s + 2 * u + sd, h = Math.max(300, Math.ceil(need + 16));
    wrap.style.height = (h + 6) + 'px';
    L = { s: s, u: u, sd: sd, ox: Math.round((w - cols * s) / 2), oy: Math.round((h - need) / 2 + 2 * u), w: w, h: h };
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    render();
  }
  function groupColor(gr) { return gr === 0 ? colors['--spot'] : colors['--ok']; }
  function label(txt, cx, cy, size, color) {
    ctx.fillStyle = color; ctx.font = '700 ' + Math.round(size) + 'px ' + getComputedStyle(document.body).getPropertyValue('--font');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, cy + 0.5);
  }
  function tile(x, y, ch, mask, broken) {
    var s = L.s, px = L.ox + x * s, py = L.oy + y * s, i = 1;
    if (ch === '.') return;
    var gr = ch === 'a' || ch === 'A' || ch === '1' ? 0 : 1;
    if (ch === '1' || ch === '2') {
      if (!(mask & (1 << gr))) {
        ctx.setLineDash([3, 3]); ctx.strokeStyle = groupColor(gr); ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 3, py + 3, s - 6, s - 6); ctx.setLineDash([]);
        label(ch, px + s / 2, py + s / 2, s * 0.36, groupColor(gr));
        return;
      }
    }
    if (broken) {
      ctx.strokeStyle = colors['--line']; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      ctx.strokeRect(px + 2, py + 2, s - 4, s - 4); ctx.setLineDash([]);
      return;
    }
    ctx.fillStyle = colors.side; ctx.fillRect(px + i, py + s - i, s - 2 * i, L.sd);
    ctx.fillStyle = ch === 'F' ? colors.crack : colors['--card-2'];
    ctx.fillRect(px + i, py + i, s - 2 * i, s - 2 * i);
    ctx.strokeStyle = colors['--line']; ctx.lineWidth = 1; ctx.strokeRect(px + i + 0.5, py + i + 0.5, s - 2 * i - 1, s - 2 * i - 1);
    var cx = px + s / 2, cy = py + s / 2;
    if (ch === 'G') {
      ctx.fillStyle = colors.hole; ctx.fillRect(px + s * 0.16, py + s * 0.16, s * 0.68, s * 0.68);
      ctx.strokeStyle = colors['--muted']; ctx.lineWidth = 1; ctx.strokeRect(px + s * 0.16 + 0.5, py + s * 0.16 + 0.5, s * 0.68 - 1, s * 0.68 - 1);
    } else if (ch === 'F') {
      ctx.strokeStyle = colors['--muted']; ctx.lineWidth = 1.2; ctx.beginPath();
      ctx.moveTo(px + s * 0.2, py + s * 0.3); ctx.lineTo(px + s * 0.45, py + s * 0.5); ctx.lineTo(px + s * 0.4, py + s * 0.75);
      ctx.moveTo(px + s * 0.45, py + s * 0.5); ctx.lineTo(px + s * 0.8, py + s * 0.42);
      ctx.stroke();
    } else if (ch === 'a' || ch === 'b') {
      ctx.strokeStyle = groupColor(gr); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.3, 0, Math.PI * 2); ctx.stroke();
      label(ch === 'a' ? '1' : '2', cx, cy, s * 0.34, groupColor(gr));
    } else if (ch === 'A' || ch === 'B') {
      ctx.strokeStyle = groupColor(gr); ctx.lineWidth = 2.6; ctx.beginPath();
      ctx.moveTo(px + s * 0.2, py + s * 0.2); ctx.lineTo(px + s * 0.8, py + s * 0.8);
      ctx.moveTo(px + s * 0.8, py + s * 0.2); ctx.lineTo(px + s * 0.2, py + s * 0.8); ctx.stroke();
      ctx.fillStyle = colors['--card-2']; ctx.beginPath(); ctx.arc(cx, cy, s * 0.17, 0, Math.PI * 2); ctx.fill();
      label(ch === 'A' ? '1' : '2', cx, cy, s * 0.28, groupColor(gr));
    } else if (ch === '1' || ch === '2') {
      ctx.strokeStyle = groupColor(gr); ctx.lineWidth = 1.4; ctx.beginPath();
      for (var k = 1; k < 4; k++) { ctx.moveTo(px + 3, py + s * k / 4); ctx.lineTo(px + s - 3, py + s * k / 4); }
      ctx.stroke();
      ctx.fillStyle = colors['--card-2']; ctx.beginPath(); ctx.arc(cx, cy, s * 0.2, 0, Math.PI * 2); ctx.fill();
      label(ch, cx, cy, s * 0.32, groupColor(gr));
    }
  }
  // The brick's box on screen: its footprint and its height.
  function box(b) {
    var s = L.s;
    return { x: L.ox + b.x * s, y: L.oy + b.y * s, w: s * (b.o === 'H' ? 2 : 1), h: s * (b.o === 'V' ? 2 : 1), z: L.u * (b.o === 'S' ? 2 : 1) };
  }
  // A box: the dark front side, then the light top. A line marks the middle of the 2-long side,
  // so a standing brick shows a tall front and a lying one a long top.
  function brick(bx, alpha, bad) {
    var p = 2;
    ctx.globalAlpha = alpha;
    var x = bx.x + p, y = bx.y + p, w = bx.w - 2 * p, h = bx.h - 2 * p, z = bx.z;
    ctx.fillStyle = colors['--pencil'];
    ctx.fillRect(x, y + h - z, w, z);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(x, y + h - z, w, z);
    ctx.fillStyle = colors['--pencil'];
    ctx.fillRect(x, y - z, w, h);
    ctx.strokeStyle = bad ? colors['--spot'] : colors.edge; ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 0.5, y - z + 0.5, w - 1, h + z - 1);
    ctx.beginPath(); ctx.moveTo(x, y + h - z + 0.5); ctx.lineTo(x + w, y + h - z + 0.5);
    ctx.lineWidth = 1;
    if (z > L.u * 1.5) { ctx.moveTo(x, y + h - z / 2); ctx.lineTo(x + w, y + h - z / 2); }   // standing: middle of the front
    else if (w > L.s * 1.5) { ctx.moveTo(x + w / 2, y - z); ctx.lineTo(x + w / 2, y + h - z); }   // lying across: middle of the top
    else if (h > L.s * 1.5) { ctx.moveTo(x, y - z + h / 2); ctx.lineTo(x + w, y - z + h / 2); }   // lying down the board
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function mix(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t, z: a.z + (b.z - a.z) * t }; }
  function render() {
    if (!lv || !L) return;
    var dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = colors['--card']; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var brokenAt = fell && fell.why === 'fragile' && (mode === 'fell' || (anim && anim.drop)) ? fell.b.y * g.w + fell.b.x : -1;
    var mask = st.mask;
    for (var y = 0; y < g.h; y++) for (var x = 0; x < g.w; x++) tile(x, y, g.c[y * g.w + x], mask, y * g.w + x === brokenAt);
    var t = now(), bx, alpha = 1;
    if (anim) {
      var k = Math.min(1, (t - anim.t0) / anim.dur);
      bx = mix(box(anim.from), box(anim.to), ease(k));
      if (anim.drop) {
        var kd = Math.max(0, Math.min(1, (t - anim.t0 - anim.dur) / anim.drop));
        bx.y += kd * kd * L.s * 2.5; alpha = 1 - kd * 0.9;
      }
    } else if (mode === 'fell' && fell) {
      bx = box(fell.b); alpha = 0.45;
    } else bx = box(st.b);
    brick(bx, alpha, mode === 'fell');
    lvEl.textContent = lv.day ? 'D' : String(lv.num);
    $('daily-tag').hidden = !lv.day;
    movesEl.textContent = String(path.length);
    parEl.textContent = String(lv.par);
    canvas.dataset.moves = String(path.length);
    canvas.dataset.pose = st.b.x + ',' + st.b.y + ',' + st.b.o;
  }
  function finishAnim() { if (anim && !anim.drop) { anim = null; render(); } }
  function loop() {
    requestAnimationFrame(function step() {
      if (!anim) return;
      render();
      if (now() - anim.t0 >= anim.dur + anim.drop) { if (!anim.drop) { anim = null; render(); } return; }
      requestAnimationFrame(step);
    });
  }

  // ---- level grid and daily ----
  function buildGrid() {
    var top = R.unlocked(sv);
    grid.textContent = '';
    for (var n = 1; n <= R.COUNT; n++) {
      var b = document.createElement('button'), s = sv.best[n] || 0;
      b.type = 'button'; b.className = 'lvb' + (s ? ' done' : '') + (lv && !lv.day && lv.num === n ? ' cur' : '');
      b.dataset.n = String(n);
      b.disabled = n > top;
      b.innerHTML = '<span>' + n + '</span><small>' + (s ? starText(s) : '&nbsp;') + '</small>';
      b.setAttribute('aria-label', 'Level ' + n + (n > top ? ', locked' : s ? ', ' + s + (s === 1 ? ' star' : ' stars') : ''));
      grid.appendChild(b);
    }
    var stars = 0;
    for (var kk in sv.best) stars += sv.best[kk];
    $('levels-sum').textContent = R.cleared(sv) + ' of ' + R.COUNT + ', ' + stars + ' \u2605';
    var d = sv.days[today()];
    $('daily-day').textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('daily-done').innerHTML = d ? starText(d) : '';
  }
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.lvb');
    if (!b || b.disabled) return;
    playLevel(+b.dataset.n);
    buildGrid();
    levelsEl.open = false;
    wrap.scrollIntoView({ block: 'nearest' });
    goBtn.focus({ preventScroll: true });
  });

  // ---- input ----
  var swipe = null;
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.preventDefault();
  });
  function endSwipe(e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    tipTo(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
  }
  canvas.addEventListener('pointerup', endSwipe);
  canvas.addEventListener('pointercancel', function () { swipe = null; });
  // The shared on-screen pad (js/pad.js) under the board; holding a zone tips again every 260 ms.
  var PADD = { up: 'U', down: 'D', left: 'L', right: 'R' };
  if (window.Pad) Pad.mount(document.getElementById('pad'), {
    onDir: function (d) { tipTo(PADD[d]); }, repeat: 260, name: 'Tip the brick',
    labels: { up: 'Tip up', down: 'Tip down', left: 'Tip left', right: 'Tip right' }
  });
  var KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R' };
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, a = document.activeElement;
    if (a && a.closest && a.closest('select, input')) return;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      e.preventDefault();
      if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing');
      return;
    }
    if (KEYS[k]) {
      if (a && a.closest && a.closest('.grid') && mode !== 'playing') return;
      e.preventDefault(); tipTo(KEYS[k]); return;
    }
    if (k === 'u' || k === 'U' || k === 'z' || k === 'Z') { e.preventDefault(); undo(); return; }
    if (k === 'r' || k === 'R') { e.preventDefault(); reset(); }
  });
  goBtn.addEventListener('click', function () {
    if ((mode === 'fell' || mode === 'win') && now() - panelAt < 250) return;
    go(); buildGrid();
  });
  againBtn.addEventListener('click', function () { if (mode === 'win' || mode === 'fell') { reset(); buildGrid(); } });
  undoBtn.addEventListener('click', undo);
  resetBtn.addEventListener('click', reset);
  pauseBtn.addEventListener('click', function () { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing'); });
  $('daily').addEventListener('click', function () { playDaily(); buildGrid(); goBtn.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { pause(); save(); } });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  window.addEventListener('themechange', function () { readColors(); render(); });
  window.addEventListener('resize', layout);

  // Read-only view for the browser test.
  R.ui = { get mode() { return mode; }, get st() { return st; }, get lv() { return lv; }, get path() { return path; }, get falls() { return falls; }, get anim() { return anim; } };

  // ---- start ----
  readColors();
  load();
  var wantDaily = /[?&]daily\b/.test(location.search);
  if (wantDaily) playDaily();
  else if (!(sv.cur && restore(sv.cur))) playLevel(sv.at);
  buildGrid();
})();
