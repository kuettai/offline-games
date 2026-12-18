// Fraction Pieces UI: question, Type answer / Steps, cut sizes, the board (bars, pizza,
// dots, balance), the tray, working lines, the answer pad, hints, codes, daily, timer,
// pause, save, stats.
(function () {
  'use strict';
  var X = window.Fractions;
  var KEY = 'og.fracs.v1', SKEY = 'og.fracs.settings';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var levelSel = $('level'), qText = $('q-text'), qChip = $('q-chip'), cutsEl = $('cuts'), artEl = $('art');
  var trayWrap = $('tray-wrap'), trayEl = $('tray'), linesEl = $('lines'), sayEl = $('say'), ansLine = $('ansline');
  var askEl = $('ask'), ansEl = $('ans'), ansT = $('ans-t'), unitEl = $('unit'), padEl = $('pad');
  var statusEl = $('status'), timerEl = $('timer'), overlay = $('overlay'), codeOv = $('code-ov');
  var codeInput = $('code-input'), codeErr = $('code-err'), pauseBtn = $('pause'), pauseOv = $('pause-ov');
  var resumeBtn = $('resume'), liveEl = $('pause-live'), hintBtn = $('hint'), undoBtn = $('undo'), giveBtn = $('giveup');
  var mainEl = document.querySelector('.fracs'), stampEl = $('stamp');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  // S: saved state { code, daily, level, mode, view, acts, buf, tries, hints, elapsed, paused, solved, gaveUp }
  // acts: ['c', size] cut, ['l', n] a working line done, ['p', i] tray piece i placed.
  var S = null, P = null, B = null;
  var msg = '', msgWhy = false, hintShow = null, lastSnap = -1;
  var runningSince = 0, lastSaved = 0, toastTimer = 0;

  function settings() { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } }
  function saveSettings() { try { localStorage.setItem(SKEY, JSON.stringify({ mode: S.mode, view: S.view })); } catch (e) { /* blocked */ } }
  function auto() { return S.level === '4' || S.level === '5'; }   // the user's pick: the game does the lines at P4-P5
  function mode() { return P.stepsOnly ? 'steps' : S.mode; }

  // ---- state from the acts ----
  function derive(acts) {
    var cut = 0, done = 0, placed = [], ok = 0, lines = [];
    for (var i = 0; i < acts.length; i++) {
      var a = acts[i];
      if (!Array.isArray(a)) break;
      if (a[0] === 'c' && !P.tray && P.cuts.indexOf(a[1]) >= 0) { cut = a[1]; done = 0; lines = P.fits(cut) ? P.lines(cut) : []; }
      else if (a[0] === 'l' && !P.tray && cut && P.fits(cut) && !auto() && done < lines.length && lines[done].a === a[1]) done++;
      else if (a[0] === 'p' && P.tray) {
        var st = X.trayState(P, placed);
        if (X.canPlace(P, st, a[1]) !== 'ok') break;
        placed.push(a[1]);
      } else break;
      ok++;
    }
    var fit = !!cut && !P.tray && P.fits(cut);
    if (fit && auto()) done = lines.length;
    return { ok: ok, cut: cut, fit: fit, lines: lines, done: done, needLines: fit && done < lines.length,
      placed: placed, ts: P.tray ? X.trayState(P, placed) : null };
  }
  function refresh() { B = derive(S.acts); }
  // Where the pad types: a working line, the answer, or nothing.
  function target() {
    if (S.solved) return null;
    if (P.stepsOnly) return null;
    if (P.tray) return mode() === 'type' ? 'ans' : null;
    if (mode() === 'steps' && B.needLines) return 'line';
    return 'ans';
  }

  // ---- save ----
  function save() {
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var p = s && X.fromCode(s.code);
      if (!p || !Array.isArray(s.acts)) return null;
      P = p;
      S = s;
      S.level = p.code.charAt(0);
      S.mode = s.mode === 'type' ? 'type' : 'steps';
      S.view = s.view === 'pizza' ? 'pizza' : 'bars';
      var d = derive(s.acts);
      s.acts = s.acts.slice(0, d.ok);
      s.buf = typeof s.buf === 'string' ? s.buf.replace(/[^0-9/]/g, '').slice(0, 7) : '';
      s.elapsed = +s.elapsed || 0; s.tries = +s.tries || 0; s.hints = +s.hints || 0;
      s.solved = !!s.solved; s.gaveUp = !!s.gaveUp;
      s.paused = !s.solved;   // reopening mid-game always starts paused
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.solved && (S.acts.length > 0 || S.elapsed >= 1000 || !!S.buf); }

  function newGame(code, daily) {
    var p = X.fromCode(code);
    if (!p) return;
    stopClock();
    if (started() && window.Stats) Stats.record('fractions', { result: 'loss', level: 'l' + S.level });
    hideOverlay();
    var set = settings();
    P = p;
    S = { code: p.code, daily: daily || null, level: p.code.charAt(0), mode: (S && S.mode) || (set.mode === 'type' ? 'type' : 'steps'),
      view: (S && S.view) || (set.view === 'pizza' ? 'pizza' : 'bars'), acts: [], buf: '', tries: 0, hints: 0,
      elapsed: 0, paused: false, solved: false, gaveUp: false };
    msg = ''; hintShow = null; lastSnap = -1;
    levelSel.value = S.level;
    refresh(); save(); render(); startClock();
  }
  function newRandom(level) { newGame(X.randomCode(level)); }

  // ---- timer (as Target Sums) ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.solved && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() { syncClock(); runningSince = 0; }
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { stopClock(); if (S) save(); }
    else startClock();
  });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { stopClock(); if (S) save(); });

  // ---- text: tokens to HTML ----
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fr(n, d) {
    var lbl = /^\d+$/.test(String(n)) ? ' aria-label="' + n + ' over ' + d + '"' : '';
    return '<span class="fr"' + lbl + '><span>' + n + '</span><span>' + d + '</span></span>';
  }
  function html(t, blankVal, blankOn) {
    if (t == null) return '';
    if (typeof t === 'string') return esc(t);
    if (Array.isArray(t)) return t.map(function (x) { return html(x, blankVal, blankOn); }).join('');
    if (t.f) return fr(t.f[0], t.f[1]);
    if (t.m) return '<span class="mx">' + t.m[0] + fr(t.m[1], t.m[2]) + '</span>';
    if (t.q) return '<span class="qm">?</span>';
    if (t.qf) return fr('<span class="qm">?</span>', t.qf);
    if (t.qm) return '<span class="mx"><span class="qm">?</span>' + fr(t.qm[0], t.qm[1]) + '</span>';
    if (t.strong) return '<strong>' + esc(t.strong) + '</strong>';
    var b = '<span class="blank' + (blankOn ? ' on' : '') + '">' + esc(blankVal == null ? '' : blankVal) + '</span>';
    if (t.bf) return fr(b, t.bf);
    if (t.b) return b;
    return '';
  }
  function plain(f) { return X.fText(f); }

  // ---- drawing ----
  var NS = 'http://www.w3.org/2000/svg';
  function svgFrac(x, y, n, d, size, cls) {
    var s = size || 13, w = Math.max(String(n).length, String(d).length) * s * 0.62 + 4;
    return '<g class="' + (cls || '') + '"><text x="' + x + '" y="' + (y - 3) + '" text-anchor="middle" font-size="' + s + '" font-weight="700">' + n + '</text>' +
      '<path d="M' + (x - w / 2) + ' ' + y + 'h' + w + '" stroke="currentColor" stroke-width="1.4" class="' + (cls === 'pen' ? 'cutl' : 'thin') + '"/>' +
      '<text x="' + x + '" y="' + (y + s) + '" text-anchor="middle" font-size="' + s + '" font-weight="700">' + d + '</text></g>';
  }
  function svgTok(t, x, y, cls) {
    if (typeof t === 'string') return '<text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-size="17" font-weight="700" class="' + (cls || '') + '">' + esc(t) + '</text>';
    if (t.f) return svgFrac(x, y, t.f[0], t.f[1], 13, cls);
    if (t.m) return '<text x="' + (x - 11) + '" y="' + (y + 6) + '" text-anchor="middle" font-size="17" font-weight="700">' + t.m[0] + '</text>' + svgFrac(x + 6, y, t.m[1], t.m[2], 12, cls);
    if (t.qf) return '<g><text x="' + x + '" y="' + (y - 3) + '" text-anchor="middle" font-size="14" font-weight="700" class="red">?</text><path d="M' + (x - 8) + ' ' + y + 'h16" class="thin"/><text x="' + x + '" y="' + (y + 13) + '" text-anchor="middle" font-size="13" font-weight="700">' + t.qf + '</text></g>';
    return '';
  }
  var DEFS = '<defs><pattern id="fr-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="none"/><path d="M0 0v6" stroke="var(--spot)" stroke-width="1.6"/></pattern></defs>';
  function svg(h, body) { return '<svg viewBox="0 0 340 ' + Math.ceil(h) + '" role="img" aria-label="' + esc(boardLabel()) + '">' + DEFS + body + '</svg>'; }
  function boardLabel() {
    if (P.tray) return P.kind === 'fill' || P.kind === 'fill2' ? 'The whole, ' + X.fText(X.F(B.ts.bits, P.L)) + ' filled' : 'A balance';
    return 'Bars' + (B.cut ? ', cut into ' + X.sizeName(B.cut) : '');
  }
  function ringAt(x, y, w, h) { return '<rect class="ring" x="' + (x - 4) + '" y="' + (y - 4) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" rx="4"/>'; }
  function hintRow() { return hintShow && hintShow.row != null ? hintShow.row : -1; }

  function drawRows() {
    var rows = P.rows, x0 = 52, bw = 236, wholes = 1, out = '', y = 8, H = 30;
    rows.forEach(function (r) { wholes = Math.max(wholes, Math.ceil(r.v.n / r.v.d)); });
    var ww = bw / wholes, lineDone = B.fit && B.done >= B.lines.length;
    rows.forEach(function (r, i) {
      if (r.sign) { out += '<text x="26" y="' + (y + 12) + '" text-anchor="middle" font-size="18" font-weight="700">' + r.sign + '</text>'; y += 22; }
      if (r.res) { out += '<path d="M' + x0 + ' ' + (y + 2) + 'h' + bw + '" class="ink" stroke-width="2"/>'; y += 10; }
      var span = Math.max(1, Math.ceil(r.v.n / r.v.d)), show = !r.res || lineDone || S.solved, x = x0;
      if (show) {
        var segs = B.fit || r.res ? r.segs : [{ v: r.v, c: r.segs[0].c }];
        segs.forEach(function (s) {
          var w = s.v.n / s.v.d * ww;
          out += '<rect class="bit-' + s.c + (r.res ? ' rowin' : '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + H + '"/>';
          x += w;
        });
      }
      var cuts = B.cut || (r.den || 0);
      for (var k = 0; k < span; k++) {
        var wx = x0 + k * ww;
        if (cuts && (show || B.cut)) for (var j = 1; j < cuts; j++) out += '<path d="M' + (wx + j * ww / cuts) + ' ' + y + 'v' + H + '" class="' + (B.cut ? 'cutl' : 'thin') + '"/>';
        out += '<rect class="ink" x="' + wx + '" y="' + y + '" width="' + ww + '" height="' + H + '" stroke-width="2"/>';
      }
      out += svgTok(r.label, 26, y + H / 2 - (r.label && (r.label.f || r.label.qf) ? 0 : 0));
      // Right: the bits in the cut size, once the lines are done; ? on the result.
      if (r.res) {
        if (S.solved) out += svgTok(X.tok(P.ans).f ? X.tok(P.ans) : String(X.fText(P.ans)), 314, y + H / 2, 'pen');
        else out += '<text x="314" y="' + (y + H / 2 + 7) + '" text-anchor="middle" font-size="20" font-weight="700" class="red">?</text>';
      } else if (B.fit && lineDone) {
        out += svgFrac(314, y + H / 2, r.v.n * B.cut / r.v.d, B.cut, 12, 'pen');
      }
      if (hintRow() === i) out += ringAt(x0, y, span * ww, H);
      y += H + 14;
    });
    return svg(y, out);
  }
  function drawDots() {
    var N = P.dots, c = B.cut, out = '', y = 6, take = (B.fit && B.done >= B.lines.length) || S.solved ? P.take : 0;
    if (c && N % c === 0) {
      var k = N / c, per = c <= 3 ? c : c <= 6 ? Math.ceil(c / 2) : Math.ceil(c / 3), gw = 324 / per;
      var maxC = Math.max(1, Math.min(k, Math.floor((gw - 8) / 18))), rowsIn = Math.ceil(k / maxC), cols = Math.ceil(k / rowsIn), gh = rowsIn * 18 + 10;
      for (var g = 0; g < c; g++) {
        var gx = 8 + (g % per) * gw, gy = y + Math.floor(g / per) * (gh + 8);
        out += '<rect class="grp" x="' + gx + '" y="' + gy + '" width="' + (gw - 6) + '" height="' + gh + '" rx="6"/>';
        for (var d = 0; d < k; d++) {
          out += '<circle class="dot' + (g < take ? ' on rowin' : '') + '" cx="' + (gx + 12 + (d % cols) * 18) + '" cy="' + (gy + 14 + Math.floor(d / cols) * 18) + '" r="6"/>';
        }
        if (hintRow() === 0 && g === 0) out += ringAt(gx, gy, gw - 6, gh);
      }
      y += Math.ceil(c / per) * (gh + 8);
    } else {
      var per2 = 12, rows = Math.ceil(N / per2);
      for (var i = 0; i < N; i++) out += '<circle class="dot" cx="' + (22 + (i % per2) * 27) + '" cy="' + (y + 14 + Math.floor(i / per2) * 26) + '" r="8"/>';
      if (hintRow() === 0) out += ringAt(10, y + 2, 320, rows * 26);
      y += rows * 26 + 8;
    }
    return svg(y, out);
  }
  function drawRatio() {
    var N = P.bits, c = B.cut, bw = 300, x0 = 20, w = bw / N, y = 10, H = 34, out = '';
    var show = (B.fit && B.done >= B.lines.length) || S.solved, k = N / (P.ratio[0] + P.ratio[1]);
    for (var i = 0; i < N; i++) {
      var cls = show ? (i < P.ratio[0] * k ? 'bit-r' : 'bit-s') : 'bit-n';
      out += '<rect class="' + cls + '" x="' + (x0 + i * w) + '" y="' + y + '" width="' + w + '" height="' + H + '"/>';
      if (i) out += '<path d="M' + (x0 + i * w) + ' ' + y + 'v' + H + '" class="thin"/>';
    }
    if (c && N % c === 0) for (var g = 1; g < c; g++) out += '<path d="M' + (x0 + g * N / c * w) + ' ' + (y - 4) + 'v' + (H + 8) + '" class="cutl" stroke-width="3"/>';
    out += '<rect class="ink" x="' + x0 + '" y="' + y + '" width="' + bw + '" height="' + H + '" stroke-width="2"/>';
    out += '<text x="' + (x0 + bw / 2) + '" y="' + (y + H + 20) + '" text-anchor="middle" font-size="14" class="mut">' + N + ' bits</text>';
    if (hintRow() === 0) out += ringAt(x0, y, bw, H);
    return svg(y + H + 28, out);
  }
  // A wedge of a circle: from a to b (0-1 of a turn, from the top, clockwise).
  function wedge(cx, cy, r, a, b) {
    if (b - a >= 0.9999) return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"';
    var p = function (t) { return [cx + r * Math.sin(t * 2 * Math.PI), cy - r * Math.cos(t * 2 * Math.PI)]; };
    var s = p(a), e = p(b);
    return '<path d="M' + cx + ' ' + cy + 'L' + s[0].toFixed(2) + ' ' + s[1].toFixed(2) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 0.5 ? 1 : 0) + ' 1 ' + e[0].toFixed(2) + ' ' + e[1].toFixed(2) + 'Z"';
  }
  function pizza(cx, cy, r, pieces, cuts, ringIt, cutCls) {
    // pieces: [{ a, b, cls, label, snap }] in turns of this pizza.
    var out = '';
    pieces.forEach(function (q) {
      out += wedge(cx, cy, r, q.a, q.b) + ' class="pc ' + q.cls + (q.snap ? ' snap' : '') + '"/>';
      if (q.label && q.b - q.a >= 1 / 12 - 1e-9) {
        var m = (q.a + q.b) / 2, rr = q.b - q.a >= 0.99 ? 0 : r * 0.62;
        out += svgFrac(cx + rr * Math.sin(m * 2 * Math.PI), cy - rr * Math.cos(m * 2 * Math.PI) - 2, q.label[0], q.label[1], q.b - q.a < 0.1 ? 10 : 12);
      }
    });
    if (cuts) for (var j = 0; j < cuts; j++) {
      var t = j / cuts * 2 * Math.PI;
      out += '<path d="M' + cx + ' ' + cy + 'L' + (cx + r * Math.sin(t)).toFixed(2) + ' ' + (cy - r * Math.cos(t)).toFixed(2) + '" class="' + (cutCls || 'faint') + '"/>';
    }
    out += '<circle class="ink" cx="' + cx + '" cy="' + cy + '" r="' + r + '" stroke-width="2.4"/>';
    if (ringIt) out += '<circle class="ring" cx="' + cx + '" cy="' + cy + '" r="' + (r + 6) + '"/>';
    return out;
  }
  function drawPizzaEqual() {
    var x = P.x, v = x.a / x.b, out = '', r = 66, c = B.cut;
    var shade = [{ a: 0, b: v, cls: 'bit-a' }];
    out += pizza(86, 82, r, shade, x.b, hintRow() === 0);
    out += svgTok({ f: [x.a, x.b] }, 86, 172);
    out += '<text x="170" y="88" text-anchor="middle" font-size="22" font-weight="700">=</text>';
    var right = B.fit ? [{ a: 0, b: v, cls: 'bit-a rowin' }] : [];
    out += pizza(254, 82, r, right, c, false, 'cutl');
    out += svgTok({ qf: x.d }, 254, 172);
    return svg(194, out);
  }
  function placedPieces() {
    var list = B.ts.list, at = 0;
    return list.map(function (d, i) { var a = at; at += 1 / d; return { a: a, b: at, d: d, snap: i === list.length - 1 && lastSnap === list.length }; });
  }
  function drawFill() {
    var W = P.wholes, out = '', pcs = placedPieces();
    if (S.view === 'pizza' && P.pizza) {
      var r = W === 1 ? 82 : 70, cxs = W === 1 ? [170] : [84, 256], h = W === 1 ? 190 : 166;
      cxs.forEach(function (cx, w) {
        var mine = [];
        pcs.forEach(function (q) {
          var a = Math.max(q.a, w), b = Math.min(q.b, w + 1);
          if (b > a + 1e-9) mine.push({ a: a - w, b: b - w, cls: 'pc-' + q.d, label: b - a > 1 / q.d - 1e-9 ? [1, q.d] : null, snap: q.snap });
        });
        out += pizza(cx, 92, r, mine, 0, hintRow() === 0 && w === 0);
      });
      out += '<text x="330" y="16" text-anchor="end" font-size="13" font-weight="700" class="mut">' + (W === 1 ? '1 whole' : '2 wholes') + '</text>';
      return svg(h, out);
    }
    var x0 = 10, bw = 320, ww = bw / W, y = 26, H = 48;
    out += '<text x="330" y="16" text-anchor="end" font-size="13" font-weight="700" class="mut">' + (W === 1 ? '1 whole' : '2 wholes') + '</text>';
    pcs.forEach(function (q) {
      var x = x0 + q.a * ww, w = (q.b - q.a) * ww;
      out += '<rect class="pc pc-' + q.d + (q.snap ? ' snap' : '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + H + '"/>';
      if (w >= 20) out += svgFrac(x + w / 2, y + H / 2 - 2, 1, q.d, w < 30 ? 10 : 12);
    });
    for (var k = 0; k < W; k++) out += '<rect class="ink" x="' + (x0 + k * ww) + '" y="' + y + '" width="' + ww + '" height="' + H + '" stroke-width="2.4"/>';
    if (hintRow() === 0) out += ringAt(x0, y, bw, H);
    return svg(y + H + 8, out);
  }
  function drawBalance() {
    var Lv = P.leftV, Rv = P.rightV, typed = mode() === 'type';
    var placedV = typed ? X.F(0, 1) : X.F(B.ts.bits, P.L), right = X.add(Rv, placedV), diff = X.sub(Lv, right);
    var level = diff.n === 0 || S.solved;
    var max = Math.max(1, Lv.n / Lv.d), x0 = 62, bw = 262, u = bw / max, out = '';
    var tilt = level ? 0 : Math.max(-9, Math.min(9, (diff.n / diff.d) * 10));
    out += '<g class="beam" style="transform: rotate(' + (-tilt).toFixed(1) + 'deg); transform-origin: 170px 22px"><path d="M90 22h160" class="beam"/>' +
      '<path d="M84 34l8-12 8 12z" class="pivot"/><path d="M240 34l8-12 8 12z" class="pivot"/></g><path d="M162 40l8-18 8 18z" class="pivot"/>';
    var y = 52, H = 38;
    var row = function (label, pieces, yy, mineFrom) {
      var s = '<text x="8" y="' + (yy + H / 2 + 5) + '" font-size="15" font-weight="700">' + label + '</text>', x = x0;
      pieces.forEach(function (f, i) {
        var w = f.n / f.d * u, d = f.d === 1 ? 1 : f.d;
        s += '<rect class="pc pc-' + (d > 12 ? 12 : d) + (i >= mineFrom ? ' mine' : '') + (i === pieces.length - 1 && i >= mineFrom && lastSnap === B.ts.list.length ? ' snap' : '') + '" x="' + x + '" y="' + yy + '" width="' + w + '" height="' + H + '" rx="2"/>';
        if (f.n === f.d) s += '<text x="' + (x + w / 2) + '" y="' + (yy + H / 2 + 6) + '" text-anchor="middle" font-size="17" font-weight="700">1</text>';
        else if (w >= 22) s += svgFrac(x + w / 2, yy + H / 2 - 1, f.n, f.d, w < 30 ? 10 : 12, i >= mineFrom ? 'pen' : '');
        x += w;
      });
      return { s: s, x: x };
    };
    var L = row('Left', P.left, y);
    out += L.s;
    var mine = typed ? [] : B.ts.list.map(function (d) { return X.F(1, d); });
    var R = row('Right', P.right.concat(mine), y + H + 12, P.right.length);
    out += R.s;
    if (!level) {
      var gw = diff.n / diff.d * u, gy = y + H + 12;
      out += '<rect class="gap" x="' + R.x + '" y="' + gy + '" width="' + gw + '" height="' + H + '"/>';
      out += '<text x="' + (R.x + gw / 2) + '" y="' + (gy + H / 2 + 7) + '" text-anchor="middle" font-size="19" font-weight="700" class="red">?</text>';
      if (hintRow() === 0) out += ringAt(R.x, gy, gw, H);
    }
    out += '<path d="M' + L.x + ' ' + (y - 6) + 'v' + (2 * H + 24) + '" class="faint"/>';
    var tot = X.tok(Lv), ty = y + 2 * H + 34;
    out += typeof tot === 'string' ? '<text x="' + (x0 + bw / 2) + '" y="' + (ty + 4) + '" text-anchor="middle" font-size="16" font-weight="700">' + tot + '</text>' : svgTok(tot, x0 + bw / 2, ty);
    return svg(ty + 22, out);
  }
  function drawArt() {
    if (P.kind === 'fill' || P.kind === 'fill2') return drawFill();
    if (P.tray) return drawBalance();
    if (P.dots) return drawDots();
    if (P.bits) return drawRatio();
    if (P.kind === 'equal' && S.view === 'pizza') return drawPizzaEqual();
    return drawRows();
  }

  // ---- tray ----
  function renderTray() {
    var show = P.tray && mode() === 'steps';
    trayWrap.hidden = !show;
    if (!show) return;
    var pz = S.view === 'pizza' && P.pizza, h = '';
    P.tray.forEach(function (t, i) {
      var used = !t.inf && B.ts.used[i] >= 1, d = t.d > 12 ? 12 : t.d;
      var shape = pz ? '<svg class="wedge" viewBox="-16 -16 32 20" aria-hidden="true">' + wedge(0, 2, 16, -0.5 / t.d, 0.5 / t.d) + ' class="pc-' + d + '"/></svg>'
        : '<span class="shape pc-' + d + '" style="width:' + Math.max(8, Math.round(96 / t.d)) + 'px"></span>';
      h += '<button class="btn piece' + (used ? ' used' : '') + '" type="button" data-i="' + i + '"' + (used || S.solved ? ' disabled' : '') +
        ' aria-label="' + t.n + '/' + t.d + ' piece' + (used ? ', used' : t.inf ? ', as many as you like' : '') + '">' + fr(t.n, t.d) + shape +
        (t.inf ? '<span class="inf" aria-hidden="true">\u00d7\u221e</span>' : '') + '</button>';
    });
    trayEl.innerHTML = h;
  }

  // ---- render ----
  function render() {
    var m = mode();
    qChip.textContent = X.LEVELS[S.level].name + ' \u00b7 ' + P.name;
    qText.innerHTML = html(P.prompt);
    qText.className = 'q-text' + (P.prompt.every(function (t) { return typeof t !== 'string' || t.trim().length <= 3; }) ? ' sum' : '');
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === X.dateKey());
    // Mode switch: greyed Type answer on Steps-only puzzles.
    $('m-type').setAttribute('aria-pressed', String(m === 'type'));
    $('m-steps').setAttribute('aria-pressed', String(m === 'steps'));
    $('m-type').classList.toggle('off', P.stepsOnly);
    $('m-type').setAttribute('aria-disabled', String(P.stepsOnly));
    $('m-type').title = P.stepsOnly ? 'This puzzle is Steps only' : 'Just type the answer';
    // Bars / Pizza on Fill the whole and Equal fractions only.
    var views = P.pizza && (m === 'steps' || P.kind === 'equal');
    $('views').hidden = !views;
    $('v-bars').setAttribute('aria-pressed', String(S.view !== 'pizza'));
    $('v-pizza').setAttribute('aria-pressed', String(S.view === 'pizza'));
    // Cut sizes (Steps, cut puzzles).
    var showCuts = !P.tray && m === 'steps' && !S.solved;
    cutsEl.hidden = !showCuts;
    if (showCuts) {
      cutsEl.innerHTML = P.cuts.map(function (c) {
        var lbl = P.groups ? c + (P.dots ? ' groups' : ' parts') : X.sizeShort(c);
        return '<button class="btn cut" type="button" data-c="' + c + '" aria-pressed="' + (B.cut === c) + '">' + lbl + '</button>';
      }).join('');
    }
    artEl.innerHTML = drawArt();
    renderTray();
    // Working lines.
    var tgt = target();
    linesEl.textContent = '';
    if (!P.tray && (m === 'steps' || S.solved) && B.fit) {
      B.lines.forEach(function (l, i) {
        if (i > B.done) return;
        var li = document.createElement('li');
        var doneL = i < B.done;
        li.className = (doneL ? 'done' : 'now') + (auto() ? ' rowin' : '');
        li.style.animationDelay = auto() ? (i * 90) + 'ms' : '';
        li.innerHTML = html(l.t, doneL ? l.a : S.buf, !doneL && tgt === 'line');
        linesEl.appendChild(li);
      });
    }
    // Answer line and pad.
    var typedKind = !P.stepsOnly && !(P.tray && m === 'steps');
    ansLine.hidden = !typedKind;
    padEl.hidden = !typedKind || S.solved;
    askEl.innerHTML = html(P.ask || [{ q: 1 }]);
    var shown = S.solved && S.gaveUp ? X.fText(P.ans) : tgt === 'line' ? '' : S.buf;
    if (S.solved && !S.gaveUp && !S.buf) shown = X.fText(P.ans);
    ansT.textContent = shown;
    ansEl.classList.toggle('on', tgt === 'ans');
    ansEl.classList.toggle('right', S.solved && !S.gaveUp);
    ansEl.setAttribute('aria-label', 'Answer: ' + (shown || 'empty'));
    unitEl.textContent = P.unit || '';
    var intOnly = tgt === 'line' || P.ansInt;
    padEl.querySelector('[data-k="/"]').disabled = intOnly || S.solved;
    // Say line.
    sayEl.textContent = msg || sayText();
    sayEl.classList.toggle('why', !!msg && msgWhy);
    var dis = S.solved || S.paused;
    undoBtn.disabled = dis || !S.acts.length;
    giveBtn.disabled = dis;
    hintBtn.disabled = dis;
    stampEl.hidden = !(S.solved && !S.gaveUp);
    applyHint();
    renderTime();
    renderPause();
  }
  function sayText() {
    if (S.solved) return S.gaveUp ? 'Here is the answer. Try a new puzzle.' : 'Solved!';
    var m = mode();
    if (P.kind === 'fill' || P.kind === 'fill2') {
      var ts = B.ts, left = ts.goal - ts.bits, n = P.n - ts.list.length;
      if (!ts.bits) return 'Tap a piece. It snaps into the whole.';
      if (!left) return 'Full, with ' + ts.list.length + ' pieces. Use ' + P.n + '.';
      return X.mText(X.F(ts.bits, P.L)) + ' filled. ' + X.mText(X.F(left, P.L)) + ' to go, in ' + n + (n === 1 ? ' piece.' : ' pieces.');
    }
    if (P.tray) {
      if (m === 'type') return 'Left take away right. Type the ? as a fraction.';
      var g = B.ts.goal - B.ts.bits, k = B.ts.list.length;
      if (!g) return P.kind === 'fewest' && k > P.min ? 'Level, with ' + k + ' pieces. It can be done with fewer.' : 'Level!';
      return 'Right is ' + X.mText(X.F(g, P.L)) + ' short. ' + (k ? k + (k === 1 ? ' piece' : ' pieces') + ' so far.' : 'Tap a piece to add it.');
    }
    if (m === 'type') return P.note || (P.ansInt ? 'Type the answer, then OK.' : 'Type a fraction with /, like 3/4.');
    if (!B.cut) return P.groups ? (P.dots ? 'Pick how many groups to share them into.' : 'Pick how many parts to cut the bar into.') : 'Pick a size to cut the bars into.';
    if (!B.fit) {
      if (P.groups) {
        var N = P.dots || P.bits;
        return N % B.cut ? N + ' does not split into ' + B.cut + ' equal groups.' : B.cut + (P.dots ? ' groups' : ' parts') + ' of ' + (N / B.cut) + '. Not the right number.';
      }
      return 'Not every bar cuts evenly into ' + X.sizeName(B.cut) + '. Try another size.';
    }
    if (B.needLines) return 'Type the missing number in the line, then OK.';
    return (auto() ? P.say(B.cut) + '. ' : '') + (P.note || 'Now type the answer.');
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    $('board').inert = p; padEl.inert = p; cutsEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) { $('pz-code').textContent = S.code; $('pz-time').textContent = fmt(S.elapsed); }
  }

  // ---- play ----
  function act(a) {
    S.acts.push(a);
    hintShow = null;
    refresh();
  }
  function say(text, why) { msg = text || ''; msgWhy = !!why; }
  function tapCut(c) {
    if (!S || S.solved || S.paused || B.cut === c) return;
    startClock();
    say('');
    act(['c', c]);
    save(); render();
    if (FX && B.fit) FX.pop(artEl, 0.04);
  }
  function tapPiece(i) {
    if (!S || S.solved || S.paused || !P.tray || mode() !== 'steps') return;
    startClock();
    var r = X.canPlace(P, B.ts, i);
    var btn = trayEl.querySelector('[data-i="' + i + '"]');
    if (r === 'used') return;
    if (r === 'big') {
      say(X.fText(X.F(1, P.tray[i].d)) + ' is too big. Only ' + X.fText(X.F(B.ts.goal - B.ts.bits, P.L)) + ' to go.');
      shake(btn);
      render();
      return;
    }
    say('');
    act(['p', i]);
    lastSnap = B.ts.list.length;
    if (B.ts.won) { win(''); return; }
    if (B.ts.full && (P.kind === 'fill' || P.kind === 'fill2')) say('That fills it, but with ' + B.ts.list.length + ' pieces. Use ' + P.n + '. Undo and try again.');
    save(); render();
    lastSnap = -1;
  }
  function shake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 400);
  }
  function key(k) {
    if (!S || S.solved || S.paused) return;
    var t = target();
    if (!t) { if (P.stepsOnly) toast('This one is Steps only: tap the pieces.'); return; }
    startClock();
    say('');
    if (k === 'ok') { submit(); return; }
    if (k === 'back') S.buf = S.buf.slice(0, -1);
    else if (k === '/') {
      if (t === 'line' || P.ansInt || !S.buf || S.buf.indexOf('/') >= 0) return;
      S.buf += '/';
    } else if (/^\d$/.test(k)) {
      if (S.buf.replace('/', '').length >= 6) return;
      S.buf += k;
    }
    hintShow = null;
    save(); render();
  }
  function submit() {
    var t = target();
    if (!S.buf) { say(t === 'line' ? 'Type the missing number first.' : 'Type your answer first.'); render(); return; }
    if (t === 'line') {
      var line = B.lines[B.done];
      if (+S.buf === line.a) {
        S.buf = '';
        act(['l', line.a]);
        save(); render();
        var li = linesEl.lastElementChild && linesEl.children[B.done - 1];
        if (FX && li) FX.pop(li, 0.08);
        return;
      }
      return wrong();
    }
    var r = X.check(P, S.buf);
    if (r.bad) { say('Type a number, like 3 or 11/12.'); shake(ansLine); render(); return; }
    if (r.ok) { win(r.note || ''); return; }
    wrong();
  }
  function wrong() {
    var line = target() === 'line';
    S.tries++;
    say('Not yet. Try again.');
    save(); render();
    shake(line ? linesEl.children[B.done] : ansLine);
    if (FX) FX.vibrate(20);
  }
  function undo() {
    if (!S || S.solved || S.paused || !S.acts.length) return;
    S.acts.pop();
    S.buf = '';
    hintShow = null; lastSnap = -1;
    say('');
    refresh(); save(); render();
  }
  function setMode(m) {
    if (!S) return;
    if (m === 'type' && P.stepsOnly) { toast('This one is Steps only: tap the pieces.'); return; }
    if (S.mode === m) return;
    S.mode = m; S.buf = ''; hintShow = null;
    say('');
    saveSettings(); save(); render();
  }
  function setView(v) {
    if (!S || S.view === v) return;
    S.view = v;
    saveSettings(); save(); render();
  }

  // ---- hints: (1) ring the next part, (2) light the tool + one line why, (3) do that step ----
  function goodCut() { return P.cuts.filter(P.fits)[0]; }
  function cutWhy(c) {
    if (P.groups) return P.dots ? 'Share them into ' + c + ' equal groups: the bottom number.' : P.ratio[0] + ' + ' + P.ratio[1] + ' = ' + c + ' parts.';
    if (P.kind === 'equal') return 'The answer is in ' + X.sizeName(c) + ': cut into ' + X.sizeName(c) + '.';
    return 'Every bar cuts evenly into ' + X.sizeName(c) + '.';
  }
  function nextStep() {
    var m = mode();
    if (P.tray && m === 'steps') {
      var k = X.nextPiece(P, B.ts);
      if (k < 0) return { key: 'u' + S.acts.length, ring: '#undo', glow: '#undo', why: 'A piece in there is not part of the answer. Undo it.', fill: undo };
      var t = P.tray[k];
      var why = (P.kind === 'fill' || P.kind === 'fill2') ? X.fText(X.F(1, t.d)) + ' is part of the only answer.' : X.fText(X.F(1, t.d)) + ' fits in the gap' + (P.kind === 'fewest' ? ', and it is the biggest that leads to the fewest pieces.' : '.');
      return { key: 'p' + S.acts.length, row: B.ts.bits ? null : 0, ring: '.piece[data-i="' + k + '"]', glow: '.piece[data-i="' + k + '"]', why: why, fill: function () { tapPiece(k); } };
    }
    if (P.tray) return { key: 'bt', row: 0, ring: '#ans', glow: '.key.ok', why: 'Left take away right: ' + X.mText(P.leftV) + ' \u2212 ' + X.mText(P.rightV) + '.', fill: fillAnswer };
    var c0 = goodCut();
    if (m === 'steps' && !B.fit) return { key: 'c' + S.acts.length, row: 0, ring: null, glow: '.cut[data-c="' + c0 + '"]', why: cutWhy(c0), fill: function () { tapCut(c0); } };
    if (m === 'steps' && B.needLines) {
      var i = B.done, l = B.lines[i];
      return { key: 'l' + i + '.' + S.acts.length, ring: '#lines li:nth-child(' + (i + 1) + ')', glow: '#pad',
        why: P.groups ? 'Share them out equally.' : 'Count the ' + X.sizeName(B.cut) + ' on the bar.',
        fill: function () { S.buf = String(l.a); submit(); } };
    }
    return { key: 'a' + S.acts.length, ring: '#ans', glow: '.key.ok', why: (m === 'type' ? cutWhy(c0) + ' ' : '') + P.say(B.fit ? B.cut : c0) + '.', fill: fillAnswer };
  }
  function fillAnswer() { S.buf = X.fText(P.ans); say('The answer is in the box. Tap OK.', true); save(); render(); }
  function hint() {
    if (!S || S.solved || S.paused) return;
    startClock();
    var st = nextStep();
    S.hintLv = st.key === S.hintKey ? Math.min(3, (S.hintLv || 0) + 1) : 1;
    S.hintKey = st.key;
    S.hints++;
    if (S.hintLv >= 3) {
      say(st.why, true);
      S.hintKey = '';
      hintShow = null;
      st.fill();
      if (!S.solved) { save(); render(); }
      return;
    }
    hintShow = { lv: S.hintLv, ring: st.ring, glow: S.hintLv >= 2 ? st.glow : null, row: st.row };
    say(S.hintLv >= 2 ? st.why : 'Hint ' + S.hintLv + ' of 3: look at the part in the red ring.', S.hintLv >= 2);
    save(); render();
  }
  function applyHint() {
    document.querySelectorAll('.ringed, .glow').forEach(function (e) { e.classList.remove('ringed', 'glow'); });
    if (!hintShow) return;
    if (hintShow.ring) { var r = document.querySelector(hintShow.ring); if (r) r.classList.add('ringed'); }
    if (hintShow.glow) { var g = document.querySelector(hintShow.glow); if (g) g.classList.add('glow'); }
  }

  // ---- win, give up ----
  function stepsUsed() { return mode() === 'steps' && (P.tray ? true : B.fit); }
  function win(note) {
    stopClock();
    S.solved = true;
    hintShow = null;
    var prev = bestTime();
    var steps = stepsUsed();
    if (window.Stats) Stats.record('fractions', { result: 'win', timeMs: S.elapsed, level: 'l' + S.level,
      daily: !!S.daily && S.daily === X.dateKey(), extra: { hints: S.hints, tries: S.tries, nohint: S.hints === 0, steps: steps } });
    say(note);
    save(); render();
    showResult(prev && S.elapsed < prev ? ' (new best!)' : '', note, steps);
    if (FX) { FX.confetti(); FX.vibrate(30); }
  }
  function giveUp() {
    if (!S || S.solved || S.paused) return;
    if (!window.confirm('Show the answer? This puzzle counts as not solved.')) return;
    stopClock();
    if (P.tray && mode() === 'steps') S.acts = X.solutionIdx(P).map(function (i) { return ['p', i]; });
    else if (!P.tray) {
      var c0 = goodCut();
      S.acts = [['c', c0]];
      if (!auto()) P.lines(c0).forEach(function (l) { S.acts.push(['l', l.a]); });
      S.buf = X.fText(P.ans);
    }
    S.solved = true; S.gaveUp = true;
    hintShow = null; say('');
    refresh();
    if (window.Stats) Stats.record('fractions', { result: 'loss', level: 'l' + S.level, extra: { gaveup: 1, hints: S.hints, tries: S.tries } });
    save(); render();
    showResult('', '', false);
  }
  function answerText() {
    if (P.kind === 'fill' || P.kind === 'fill2') return P.solution.map(function (d) { return '1/' + d; }).join(' + ');
    if (P.kind === 'fewest') return P.solution.map(function (d) { return '1/' + d; }).join(' + ') + ' (' + P.min + ' pieces)';
    return X.fText(P.ans) + (P.unit ? ' ' + P.unit : '');
  }
  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('fractions').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function levelName() { return X.LEVELS[S.level].name; }
  function showResult(best, note, steps) {
    var t = $('ov-title');
    t.textContent = S.gaveUp ? 'The answer' : 'Solved';
    t.classList.toggle('solved', !S.gaveUp);
    $('ov-text').textContent = S.gaveUp ? answerText() + '.'
      : 'You solved ' + (S.daily ? "today's " : 'a ') + levelName() + ' puzzle: ' + answerText() + '.' + (note ? ' ' + note : '');
    $('ov-badge').hidden = !steps;
    $('ov-badge').textContent = P.tray ? 'Pieces placed' : 'Steps done';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-hints').textContent = String(S.hints);
    $('ov-tries').textContent = String(S.tries);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' ' + levelName() + (best || '') : '\u2013';
    $('ov-streak').textContent = window.Stats ? String(Stats.summary('fractions').streak) : '\u2013';
    $('ov-share').hidden = S.gaveUp;
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause() {
    if (!S || S.solved || S.paused) return;
    stopClock();
    S.paused = true;
    save(); render();
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    startClock();
    liveEl.textContent = 'Resumed.';
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = X.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { hideOverlay(); if (S.solved) showResult('', '', false); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current puzzle will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(level) {
    if (!started() || window.confirm('Start a new ' + X.LEVELS[level].name + ' puzzle? Your current puzzle will be lost.')) { newRandom(level); return true; }
    return false;
  }
  function toast(text) {
    statusEl.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) { navigator.share({ title: 'Fraction Pieces ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ }); return; }
    var all = text + ' ' + url;
    var shown = function () { toast('Code ' + S.code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }
  function openCodeDialog() {
    codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show'); codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); }


  // ---- events ----
  cutsEl.addEventListener('click', function (e) { var t = e.target.closest('[data-c]'); if (t) tapCut(+t.dataset.c); });
  trayEl.addEventListener('click', function (e) { var t = e.target.closest('[data-i]'); if (t) tapPiece(+t.dataset.i); });
  padEl.addEventListener('click', function (e) { var t = e.target.closest('[data-k]'); if (t && !t.disabled) key(t.dataset.k); });
  $('m-type').addEventListener('click', function () { setMode('type'); });
  $('m-steps').addEventListener('click', function () { setMode('steps'); });
  $('v-bars').addEventListener('click', function () { setView('bars'); });
  $('v-pizza').addEventListener('click', function () { setView('pizza'); });
  hintBtn.addEventListener('click', hint);
  undoBtn.addEventListener('click', undo);
  giveBtn.addEventListener('click', giveUp);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = S.level; });
  $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () { share('I solved Fraction Pieces ' + S.code + ' in ' + fmt(S.elapsed) + '. Can you?'); });
  $('share').addEventListener('click', function () { share('Play Fraction Pieces puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(X.dailyCode(levelSel.value, now), X.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = X.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use 4, 5, 6 or C and a number, like 5-01234.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });
  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (codeOv.classList.contains('show')) { if (e.key === 'Escape') closeCodeDialog(); return; }
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) {
      if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    if (/^\d$/.test(k) || k === '/') key(k);
    else if (k === 'Backspace') key('back');
    else if (k === 'Enter') { if (tag === 'BUTTON') return; key('ok'); }
    else if (k === 'h' || k === 'H') hint();
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'Escape') { hintShow = null; render(); }
    else handled = false;
    if (handled) e.preventDefault();
  });

  // Test hook (e2e): the live puzzle and state.
  window.__fracs = { get: function () { return { S: S, P: P, B: B }; } };

  // ---- start ----
  // ./?p=5-01234 opens that puzzle (works offline: the service worker ignores the query).
  S = load();
  var linked = X.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    refresh();
    levelSel.value = S.level;
    if (S.paused) save();
    render();
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom('4');
  } else if (!S) {
    newRandom('4');
  }
})();
