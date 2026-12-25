// Pip Swap level types on screen (v1.193.0, Worlds 5-7): the art and words for thread paths (ps-thread.js), needles
// (ps-needle.js), indigo cloth and combo orders (ps-indigo.js). ui/*.js (the screens) call window.PSTypesUI at a few points:
// goal icons and words, the board's layers (under the buttons, the needle piece, over the lint), the frame round a
// board with threads (pad), square labels for screen readers, the thread and needle steps, and the world cards.
// Light mode only (Pip Swap is art-led). No images, no fonts.
(function () {
  'use strict';
  var E = window.PipSwap, A = window.PSArt, N = E.N;

  // ---- art ----
  function needle(g, x, y, s) {
    g.save(); g.translate(x, y); g.rotate(-0.7);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(s * 0.03, s * 0.05, s * 0.09, s * 0.42, 0, 0, 7); g.fill();
    var gr = g.createLinearGradient(-s * 0.08, 0, s * 0.08, 0); gr.addColorStop(0, '#8d949b'); gr.addColorStop(0.5, '#eef1f4'); gr.addColorStop(1, '#7a8188');
    g.fillStyle = gr; g.strokeStyle = '#4a5056'; g.lineWidth = Math.max(1, s * 0.03);
    g.beginPath(); g.moveTo(0, s * 0.44); g.lineTo(s * 0.075, -s * 0.28); g.arc(0, -s * 0.3, s * 0.075, 0, Math.PI, true); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f3ecdc'; g.beginPath(); g.ellipse(0, -s * 0.28, s * 0.028, s * 0.075, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#d8433b'; g.lineWidth = Math.max(1, s * 0.04); g.beginPath(); g.moveTo(0, -s * 0.28); g.quadraticCurveTo(s * 0.25, -s * 0.2, s * 0.18, s * 0.05); g.stroke();
    g.restore();
  }
  function cushion(g, x, y, s) {
    g.save(); g.fillStyle = '#e7a49f'; g.fillRect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2);
    g.fillStyle = '#c23a33'; g.strokeStyle = '#7d1f1a'; g.lineWidth = s * 0.04;
    g.beginPath(); g.ellipse(x, y + s * 0.05, s * 0.44, s * 0.36, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = s * 0.03;
    [-0.22, 0, 0.22].forEach(function (d) { g.beginPath(); g.moveTo(x + d * s, y - s * 0.28); g.quadraticCurveTo(x + d * s * 1.6, y + s * 0.05, x + d * s, y + s * 0.4); g.stroke(); });
    g.restore();
  }
  // the cushion's mark over the button on it: a dashed gold ring and a green leaf at the top
  function cushionMark(g, x, y, s) {
    g.save(); g.strokeStyle = '#c23a33'; g.lineWidth = 3; g.setLineDash([5, 3]);
    g.strokeRect(x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4); g.setLineDash([]);
    // a small cushion in the corner, so it shows with a button on it
    var cx = x + s * 0.3, cy = y + s * 0.3, r = s * 0.17;
    g.fillStyle = '#c23a33'; g.strokeStyle = '#7d1f1a'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(cx, cy, r * 1.15, r, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#3f9a4f'; g.beginPath(); g.moveTo(cx, cy - r * 1.3); g.lineTo(cx - r * 0.5, cy - r * 0.7); g.lineTo(cx + r * 0.5, cy - r * 0.7); g.closePath(); g.fill();
    g.restore();
  }
  function indigo(g, x, y, s, dyed) {
    g.save(); g.fillStyle = dyed ? '#2c3f7a' : '#c9d1ea'; g.fillRect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2);
    g.strokeStyle = dyed ? 'rgba(255,255,255,.16)' : 'rgba(44,63,122,.75)'; g.lineWidth = dyed ? 1 : 1.5;
    if (!dyed) { g.setLineDash([3, 3]); g.strokeRect(x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6); g.setLineDash([]); }
    else for (var k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - s / 2 + 1, y - s / 2 + k * s / 4); g.lineTo(x + s / 2 - 1, y - s / 2 + k * s / 4); g.stroke(); }
    g.restore();
  }
  function pin(g, x, y, s) {
    g.save(); g.strokeStyle = '#6b6b66'; g.lineWidth = Math.max(1.2, s * 0.07); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - s * 0.3, y + s * 0.2); g.lineTo(x + s * 0.18, y - s * 0.1); g.stroke();
    g.fillStyle = '#d8433b'; g.beginPath(); g.arc(x - s * 0.3, y + s * 0.2, s * 0.17, 0, 7); g.fill();
    g.strokeStyle = '#c9971f'; g.lineWidth = Math.max(1.2, s * 0.1); g.beginPath(); g.arc(x - s * 0.05, y + s * 0.05, s * 0.18, 0, 7); g.stroke(); g.restore();
  }
  function form(g, x, y, s, full) {
    g.save(); g.fillStyle = '#e9dcbc'; g.strokeStyle = '#8a6206'; g.lineWidth = Math.max(1.2, s * 0.08);
    g.beginPath(); g.arc(x, y, s * 0.36, 0, 7); g.fill(); g.stroke();
    g.setLineDash([Math.max(1, s * 0.08), Math.max(1, s * 0.07)]); g.lineWidth = Math.max(1, s * 0.04); g.beginPath(); g.arc(x, y, s * 0.24, 0, 7); g.stroke(); g.setLineDash([]);
    if (full) {
      g.fillStyle = '#e8b830'; g.beginPath(); g.arc(x, y, s * 0.27, 0, 7); g.fill(); g.fillStyle = '#8a6206';
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { g.beginPath(); g.arc(x + d[0] * s * 0.07, y + d[1] * s * 0.07, s * 0.035, 0, 7); g.fill(); });
    }
    g.restore();
  }
  function comboIcon(g, x, y, s) { A.button(g, 3, x - s * 0.22, y, s * 0.6, { sp: 'zh' }); A.button(g, 0, x + s * 0.22, y, s * 0.6, { sp: 'snap' }); }
  // One path: a gold tint on the squares the thread has run, dashed stitches through the rest, the gold thread on top.
  function path(g, cells, front, ox, oy, s) {
    var ctr = function (i) { return [ox + (i % N) * s + s / 2, oy + Math.floor(i / N) * s + s / 2]; };
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    cells.forEach(function (i, j) { g.fillStyle = j <= front ? 'rgba(232,184,48,.42)' : 'rgba(240,220,156,.62)'; g.fillRect(ox + (i % N) * s + 1, oy + Math.floor(i / N) * s + 1, s - 2, s - 2); });
    g.beginPath(); cells.forEach(function (i, j) { var p = ctr(i); if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.setLineDash([s * 0.14, s * 0.12]); g.lineWidth = Math.max(1.5, s * 0.07); g.strokeStyle = '#a0743c'; g.stroke();
    g.restore();
  }
  function threadLine(g, cells, front, ox, oy, s) {
    if (front < 0) return;
    var ctr = function (i) { return [ox + (i % N) * s + s / 2, oy + Math.floor(i / N) * s + s / 2]; }, e = edge(cells[0], ox, oy, s);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(e[0], e[1]);
    for (var j = 0; j <= front; j++) { var p = ctr(cells[j]); g.lineTo(p[0], p[1]); }
    g.lineWidth = Math.max(2.5, s * 0.13); g.strokeStyle = '#c9971f'; g.stroke(); g.lineWidth = Math.max(1, s * 0.045); g.strokeStyle = '#f5d77a'; g.stroke();
    g.restore();
  }
  // where a path end meets the frame: the middle of the square's outer side
  function edge(i, ox, oy, s) {
    var r = Math.floor(i / N), c = i % N, x = ox + c * s + s / 2, y = oy + r * s + s / 2;
    if (c === 0) return [x - s * 0.5 - s * 0.22, y]; if (c === N - 1) return [x + s * 0.5 + s * 0.22, y];
    if (r === 0) return [x, y - s * 0.5 - s * 0.22]; return [x, y + s * 0.5 + s * 0.22];
  }

  // ---- words ----
  function words(q) {
    if (q.t === 'thread') return q.n === 1 ? 'run the thread to the form' : 'run ' + q.n + ' threads to their forms';
    if (q.t === 'needle') return q.n === 1 ? 'walk the needle to the pincushion' : 'walk ' + q.n + ' needles to the pincushion';
    if (q.t === 'dye') return 'dye ' + q.n + ' indigo';
    if (q.t === 'combo') return q.c && q.c !== 'any' ? q.n + ' ' + q.c.replace('+', ' + ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }) + ' combo' + (q.n === 1 ? '' : 's') : q.n + (q.n === 1 ? ' combo' : ' combos');
    return null;
  }
  function left(q, l) {
    var w = { thread: l === 1 ? 'thread' : 'threads', needle: l === 1 ? 'needle' : 'needles', dye: 'indigo', combo: l === 1 ? 'combo' : 'combos' }[q.t];
    return w ? l + ' ' + w : null;
  }
  var STEP_TAG = { thread: 'Thread!', needle: 'Needle home!' };

  window.PSTypesUI = {
    art: { needle: needle, cushion: cushion, indigo: indigo, pin: pin, form: form, comboIcon: comboIcon },
    icon: function (x, t, s) {
      if (t === 'thread') form(x, s / 2, s / 2, s, true);
      else if (t === 'needle') needle(x, s / 2, s / 2, s);
      else if (t === 'dye') indigo(x, s / 2, s / 2, s * 0.86, true);
      else if (t === 'combo') comboIcon(x, s / 2, s / 2, s);
      else return false;
      return true;
    },
    words: words, left: left,
    // how many a step moves a new goal on (the goal chips count up as the steps play)
    count: function (S, ev, q) {
      if (q.t === 'dye' && ev.type === 'clear' && ev.dye) return ev.dye.length;
      if (q.t === 'combo' && ev.type === 'clear' && ev.combo && (q.c === 'any' || q.c === ev.combo)) return 1;
      if (q.t === 'thread' && ev.type === 'thread') return ev.done.length;
      if (q.t === 'needle' && ev.type === 'needle') return 1;
      return 0;
    },
    view: function (o, from) { if (from.lid) o.lid = from.lid.slice(); if (from.dye) o.dye = from.dye.slice(); if (from.thr) o.thr = from.thr.slice ? from.thr.slice() : from.thr; return o; },
    // the thread fronts of a game (the view has them as numbers, a game as objects)
    fronts: function (S) { return S.thr ? S.thr.map(function (P) { return P.done ? P.cells.length : P.front; }) : null; },
    pad: function (S) { return S.thr && S.thr.length ? 0.5 : 0; },
    under: function (g, S, b, ox, oy, s) {
      var i, dye = b.dye || S.dye;
      if (dye) for (i = 0; i < N * N; i++) if (S.mask[i] && dye[i]) indigo(g, ox + (i % N) * s + s / 2, oy + Math.floor(i / N) * s + s / 2, s, dye[i] === 2);
      if (S.cushion >= 0) cushion(g, ox + (S.cushion % N) * s + s / 2, oy + Math.floor(S.cushion / N) * s + s / 2, s);
      if (S.thr) S.thr.forEach(function (P, k) { var f = b.thr ? b.thr[k] : P.front; if (f < P.cells.length) path(g, P.cells, f, ox, oy, s); });
    },
    needle: function (g, v, s) { if (!E.isNeedle(v)) return false; needle(g, 0, 0, s); return true; },
    over: function (g, S, b, ox, oy, s) {
      if (S.cushion >= 0) cushionMark(g, ox + (S.cushion % N) * s + s / 2, oy + Math.floor(S.cushion / N) * s + s / 2, s);
      if (!S.thr) return;
      S.thr.forEach(function (P, k) {
        var f = b.thr ? b.thr[k] : P.done ? P.cells.length : P.front, done = f >= P.cells.length;
        threadLine(g, P.cells, done ? P.cells.length - 1 : f, ox, oy, s);
        var a = edge(P.cells[0], ox, oy, s), z = edge(P.cells[P.cells.length - 1], ox, oy, s);
        pin(g, a[0], a[1], s * 0.8); form(g, z[0], z[1], s * 0.72, done);
      });
    },
    cell: function (S, i, bits) {
      if (S.dye && S.dye[i]) bits.push(S.dye[i] === 2 ? 'dyed indigo' : 'indigo cloth, not dyed');
      if (S.cushion === i) bits.push('the pincushion');
      if (S.cushion >= 0 && E.isNeedle(S.p[i]) && E.needleDist) { var d = E.needleDist(S)[i]; bits.push(d < 1e9 ? d + (d === 1 ? ' step' : ' steps') + ' from the pincushion' : 'no way to the pincushion yet'); }
      if (S.thr) S.thr.forEach(function (P, k) {
        var j = P.cells.indexOf(i); if (j < 0) return;
        bits.push((S.thr.length > 1 ? 'thread ' + (k + 1) + ' path' : 'thread path') + (P.done || j <= P.front ? ', thread here' : ''));
      });
    },
    // why a needle swap was refused
    why: function (S, a, b) {
      if (!E.isNeedle(S.p[a]) && !E.isNeedle(S.p[b])) return '';
      return 'The needle steps only onto a plain button next to it.';
    },
    tag: function (s) { return s.type === 'thread' && !s.done.length ? (s.back.length ? 'Pushed back' : '') : STEP_TAG[s.type] || ''; },
    // a step's look: gold sparks where the thread ran, a ring on the cushion. Returns its length (s).
    build: function (s, fx) {
      if (s.type === 'thread') { s.reached.forEach(function (i, j) { fx('gleam', 0.03 * j, i, { life: 0.35 }); }); s.back.forEach(function (i) { fx('fluff', 0, i, { life: 0.4 }); }); return Math.min(0.5, 0.15 + 0.03 * s.reached.length); }
      if (s.type === 'needle') { fx('ring', 0, s.i, { life: 0.5, n: 1.5 }); fx('gleam', 0.05, s.i, { life: 0.5 }); return 0.5; }
      return -1;
    },
    summary: function (steps) {
      var w = [];
      steps.forEach(function (s) {
        if (s.type === 'thread' && s.done.length) w.push(s.done.length > 1 ? 'Two threads reached their forms!' : 'The thread reached its form!');
        else if (s.type === 'thread' && s.back.length) w.push('The thread was pushed back.');
        if (s.type === 'needle') w.push('The needle is home!');
      });
      return w;
    },
    BG: ['#c7d6b8', '#e7c3bd', '#bcc6e3'],
    worldArt: function (x, wi, W, H) {
      if (wi === 4) { pin(x, 14, H * 0.24, 26); form(x, W - 16, H * 0.24, 24, true); x.save(); x.strokeStyle = '#c9971f'; x.lineWidth = 4; x.beginPath(); x.moveTo(20, H * 0.24); x.lineTo(W - 30, H * 0.24); x.stroke(); x.restore(); }
      if (wi === 5) { needle(x, W * 0.12, H * 0.3, 34); cushion(x, W * 0.88, H * 0.26, 30); }
      if (wi === 6) { indigo(x, W * 0.1, H * 0.2, 22, true); indigo(x, W * 0.1 + 22, H * 0.2, 22, false); comboIcon(x, W * 0.88, H * 0.22, 30); }
    }
  };
})();
