// Pip Knights24 screens (K6): the fight's layout maths (K24UI.fight5Plan, pure, node-safe) and its drawing
// (K24UI.fight5Art, browser only): kit.js back views for the heroes, Clasp soldiers and beasts for the foes (battle-ui-v2).
// Depth rule (owner): the far row reaches FAR (20%) of its height past the line, the near row NEAR (30%) the other way,
// and a row's name + HP sits on the side nobody covers. Foes: back row far (labels on top), front row near (labels
// below). Heroes seen from behind: front row far (strips above the bodies), back row near (strips below).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var P = K24UI.fight5Plan = K24UI.fight5Plan || {};
  var FAR = P.FAR = 0.2, NEAR = P.NEAR = 0.3;
  P.STRIP = 45;            // hero strip height (px)
  P.RATIO = 144 / 98;      // hero body svg height / width

  // ---------- pure layout ----------
  // x spots (0-1) for n units in a row; back spots sit inside the front ones so heads peek between.
  P.spots = function (row, n) {
    var front = row === 'front';
    if (n <= 1) return [0.5];
    if (n === 2) return front ? [0.3, 0.7] : [0.36, 0.64];
    if (n === 3) return front ? [0.18, 0.5, 0.82] : [0.27, 0.5, 0.73];
    var a = []; for (var i = 0; i < n; i++) a.push((i + 0.5) / n); return a;
  };
  // Foe stage geometry for a stage W px wide. big = a lone boss (one tall figure).
  P.stage = function (W, big) {
    var sc = W / 374, hF = (big ? 150 : 92) * sc, hB = 92 * 0.74 * sc, lab = 27;
    var mid = Math.round(lab + 4 + (1 - FAR) * hB), yb = Math.round(mid + FAR * hB), fTop = mid - NEAR * hF, yf = Math.round(fTop + hF);
    return { W: W, H: Math.round(yf + lab + 3), sc: sc, mid: mid, yb: yb, yf: yf, hF: hF, hB: hB, lab: lab, big: !!big };
  };
  // Where each foe stands: list = [{ uid, row, big }] (live ones only). -> { uid: { x, y, s, row } } (feet at x, y; scale s)
  P.foeHomes = function (G, list) {
    var out = {}, by = { front: [], back: [] };
    list.forEach(function (f) { by[f.row === 'back' ? 'back' : 'front'].push(f); });
    ['front', 'back'].forEach(function (r) {
      var xs = P.spots(r, by[r].length);
      by[r].forEach(function (f, i) {
        out[f.uid] = { x: 9 + (G.W - 18) * xs[i], y: r === 'front' ? G.yf : G.yb, s: G.sc * (r === 'front' ? (f.big ? G.hF / 92 / G.sc : 1) : 0.74), row: r, big: !!f.big };
      });
    });
    return out;
  };
  // Which side of the unit its name + HP goes: the side nobody covers.
  P.labelSide = function (side, row) {
    if (side === 'foe') return row === 'back' ? 'top' : 'bottom';
    return row === 'front' ? 'top' : 'bottom';
  };
  // Tap box for a foe (stage px): back row = label down to the line (the part no one covers); front = head to label.
  P.foeBox = function (G, home, row) {
    var front = row === 'front', w = (front ? (home.big ? 130 : 72) : 62) * G.sc;
    var top = front ? Math.max(0, Math.round(G.mid - NEAR * G.hF - 6)) : 2, bot = front ? G.H - 2 : G.mid;
    return { left: Math.round(home.x - w / 2), top: top, width: Math.round(w), height: Math.round(bot - top), label: P.labelSide('foe', row) };
  };
  // Hero field geometry. rows = { front: [ids], back: [ids] } -> { W, H, sc, line, at: { id: { x, w, fw, fh, top, feet, row, strip } } }
  P.field = function (W, rows) {
    var sc = W / 374, wF = 56 * sc, wB = 66 * sc, hF = wF * P.RATIO, hB = wB * P.RATIO, strip = P.STRIP;
    var fTop = strip + 3, feetF = fTop + hF, line = feetF - FAR * hF, bTop = line - NEAR * hB, feetB = bTop + hB;
    var at = {}, IN = W - 17;
    ['front', 'back'].forEach(function (r) {
      var L = rows[r] || [], xs = P.spots('front', L.length), w = Math.min(IN / Math.max(3, L.length) - 5, 130);
      if (L.length === 2) xs = [1 / 3, 2 / 3];
      L.forEach(function (id, i) {
        var front = r === 'front';
        at[id] = { x: 17 + xs[i] * IN, w: w, fw: front ? wF : wB, fh: front ? hF : hB, top: front ? 2 : bTop, figTop: front ? fTop : bTop,
          feet: front ? feetF : feetB, row: r, strip: P.labelSide('hero', r) };
      });
    });
    return { W: W, H: Math.round(feetB + strip + 4), sc: sc, line: line, at: at };
  };
  // Target legality for an Attack (or a Unite strike): reach rules come from RPG.k24Reach only.
  // foes = [{ uid, row, down }] -> { ok: { uid: true }, why: { back: 'front row first' } } (one reason per blocked row)
  P.targets = function (RPG, reach, fromRow, foes) {
    var live = foes.filter(function (f) { return !f.down; });
    var frontAlive = live.some(function (f) { return f.row === 'front'; });
    var ok = {}, why = {}, lit = { front: false, back: false };
    live.forEach(function (f) {
      var r = RPG.k24Reach(reach, fromRow, f.row, frontAlive);
      if (r.ok) { ok[f.uid] = true; lit[f.row] = true; } else if (!why[f.row]) why[f.row] = r.why || 'out of reach';
    });
    Object.keys(why).forEach(function (r) { if (lit[r]) delete why[r]; });
    return { ok: ok, why: why, any: Object.keys(ok).length > 0 };
  };
  P.isLong = function (reach) { return reach === 'L'; };

  // ---------- drawing (browser only; everything below runs on first use, never at load) ----------
  var A = K24UI.fight5Art = K24UI.fight5Art || {};
  var C = A.C = { paper: '#f3e8cf', sand: '#e8d9b8', line: '#d4c29c', ink: '#3b2617', soft: '#7a6450', pine: '#4b6b8c', pineL: '#7f9bb8',
    pineD: '#33506d', moss: '#5f8a3a', mossL: '#8fb46a', gold: '#d8a43a', fog: '#dfe6da', red: '#b8392c', redL: '#d9705f', redD: '#842519',
    steel: '#9aa3a8', steelL: '#d3d9dc', steelD: '#5f696f', skin: '#f3d2b6', skinS: '#dcae8c', white: '#fffaf0', wood: '#6b4a2e' };
  A.rnd = function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // Hero back views from games/rpg/art/kit.js, themed to walnut ink (DESIGN 11). viewBox -4 -16 98 144.
  var BODY = null, svgCache = {};
  function bodies() {
    var K = root.RPGArt; if (!K) return null;
    K.theme({ ink: '#3b2617', sw: 2.3, ex: 0.55, exInk: '#3b2617', exOp: 0.25, tone: { col: '#3b2617', op: 0.13 } });
    var sh = K.sh, circ = K.circ, tube = K.tube, line = K.line, SK = C.skin, W = C.wood;
    function sword() { return sh('M80 95 L91 46 L95 47 L85 96z', C.steelL, { ex: 1 }) + line('M73 93 L88 99', 3.2, W); }
    function spear() { return tube('M80 126 L84 4', W, 3.6) + sh('M84 -12 l5 15 h-10z', C.steelL, { ex: 1 }); }
    function bow() { return '<path d="M15 52 Q-6 92 15 132" fill="none" stroke="' + K.N + '" stroke-width="5.6" stroke-linecap="round"/><path d="M15 52 Q-6 92 15 132" fill="none" stroke="' + W + '" stroke-width="3" stroke-linecap="round"/>' + line('M15 52 L15 132', 1); }
    BODY = {
      aled: function () {   // ferry boy: brown spikes, steel-blue coat, moss scarf, sword, Heartwood seed on his back
        return K.backBody(C.pine, SK) + K.backHead('#4a2f1c', SK) + line('M34 12 l-4 -7 M45 9 l0 -8 M56 12 l4 -7', 2.6) +
          sh('M31 44 Q45 50 59 44 L60 51 Q45 57 30 51z', C.moss, { ex: 0, w: 1.8 }) +
          circ(45, 82, 5, C.gold, { ex: 0, w: 1.8 }) + line('M45 78 v8 M41 82 h8', 1.2) + sword();
      },
      ewan: function () {   // old guard: grey crop, dark blue coat, moss shoulder cape, long spear
        return spear() + K.backBody(C.pineD, SK) + sh('M20 56 Q45 44 70 56 L66 78 Q45 70 24 78z', C.moss, { ex: 0, w: 1.8 }) +
          K.backHead('#d6cfbf', SK) + line('M36 14 q9 -5 18 0', 1.4);
      },
      hedda: function () {   // smith: brown braid, red coat, war hammer over the shoulder
        return K.backBody(C.red, SK) + K.backHead('#6b4a2e', SK) + tube('M45 44 Q47 58 44 70', '#6b4a2e', 7) + circ(44, 72, 3.5, C.gold, { ex: 0, w: 1.6 }) +
          tube('M79 96 L88 60', W, 4) + sh('M78 46 h20 v14 h-20z', C.steelD, { ex: 1.5 }) + line('M83 46 v14', 1.2);
      },
      wyn: function () {   // archer: dark green bob, red band, moss coat, quiver, long bow
        return K.backBody(C.moss, SK) + sh('M54 52 l12 -18 l6 4 l-12 18z', W, { ex: 0, w: 1.8 }) + line('M64 36 l-2 -7 M68 38 l0 -7', 1.8, C.red) +
          K.backHead('#2f3b2a', SK) + sh('M27 24 Q45 29 63 24 L63 30 Q45 35 27 30z', C.red, { ex: 0, w: 1.8 }) + bow();
      },
      saffi: function () {   // lamp-bearer: long red hair down her back, gold coat, whip
        return K.backBody(C.gold, SK) + sh('M27 30 C22 62 30 76 45 78 C60 76 68 62 63 30z', '#a8452e', { ex: 0, w: 2 }) + K.backHead('#a8452e', SK) +
          line('M45 50 v26', 1.2) + line('M78 98 q14 6 9 17 q-5 10 6 15', 2.6, W) + circ(77, 96, 5, SK, { ex: 0 });
      },
      tansy: function () {   // scout: two straw pigtails, moss-green jerkin, short knife
        return K.backBody('#7a8f3a', SK) + tube('M28 26 Q18 36 20 50', '#d9b45a', 6) + tube('M62 26 Q72 36 70 50', '#d9b45a', 6) +
          K.backHead('#d9b45a', SK) + sh('M80 94 L86 74 L90 75 L84 96z', C.steelL, { ex: 1 }) + line('M76 92 L86 96', 3, W);
      },
      rook: function () {   // thief: black swept hair, charcoal coat, grey hood down, two short blades
        return K.backBody('#4a4440', SK) + sh('M28 44 Q45 56 62 44 L64 52 Q45 64 26 52z', '#6e665e', { ex: 0, w: 1.8 }) + K.backHead('#1f1b18', SK) +
          line('M30 16 l-8 -4 M38 10 l-6 -7', 2.4) + sh('M80 94 L88 76 L92 78 L84 96z', C.steelL, { ex: 1 }) + sh('M10 94 L2 76 L-2 78 L6 96z', C.steelL, { ex: 1 });
      },
      ottilie: function () {   // engineer: dark bob, gold band, brown apron coat, crossbow on her back
        return tube('M18 40 L74 82', W, 4) + line('M14 50 Q22 30 34 26 M60 92 Q80 90 84 74', 1.6) + K.backBody('#8a5a34', SK) +
          K.backHead('#2b1d14', SK) + sh('M27 24 Q45 29 63 24 L63 30 Q45 35 27 30z', C.gold, { ex: 0, w: 1.8 });
      },
      dunstan: function () {   // shield knight: grey stubble crown, rust coat, big round shield on his back, mace
        return K.backBody('#9a4a2a', SK) + circ(45, 84, 24, C.steel, { ex: 1 }) + circ(45, 84, 7, C.gold, { ex: 0, w: 1.6 }) +
          K.backHead('#8f8a80', SK) + tube('M80 98 L86 70', W, 4) + circ(87, 66, 6, C.steelD, { ex: 1 });
      }
    };
    // anyone else: coat by reach, a weapon by reach (sword S, spear M, bow L)
    BODY.generic = function (reach) {
      var coat = reach === 'L' ? C.moss : reach === 'M' ? C.pineD : C.redD;
      return (reach === 'M' ? spear() : '') + K.backBody(coat, SK) + K.backHead('#5a3a24', SK) + (reach === 'L' ? bow() : reach === 'S' ? sword() : '');
    };
    return BODY;
  }
  A.LOOKS = ['aled', 'ewan', 'hedda', 'wyn', 'saffi', 'tansy', 'rook', 'ottilie', 'dunstan'];
  A.heroSvg = function (id, reach) {
    var key = id + '|' + (reach || '');
    if (svgCache[key]) return svgCache[key];
    var B = BODY || bodies(); if (!B) return '';
    var body = B[id] ? B[id]() : B.generic(reach || 'S');
    return (svgCache[key] = root.RPGArt.wrap('-4 -16 98 144', body));
  };

  // ---------- foes: Clasp soldiers (canvas), feet at (0, 0) ----------
  var KIND = { claspfoot: 'shield', claspspear: 'pike', claspbow: 'archer', claspmage: 'hexer', claspgunner: 'archer', claspknight: 'shield',
    reedrat: 'rat', fenEel: 'rat', mudcrab: 'rat', millwolf: 'rat', ironhound: 'rat', fogwisp: 'wisp', gatebat: 'wisp', hivewasp: 'wisp', gallowshade: 'wisp', inkblot: 'wisp' };
  A.kind = function (id, boss) { return boss ? 'boss' : KIND[id] || (/wisp|shade|bat|imp/.test(id) ? 'wisp' : /rat|wolf|hound|crab|beetle|eel/.test(id) ? 'rat' : 'shield'); };
  var LOOK = {
    shield: { hair: '#55616b', eye: C.red, style: 'swept', helm: C.redD },
    pike: { hair: '#2a2420', eye: C.red, style: 'crop', helm: C.red },
    archer: { hair: '#7a3b2a', hairD: '#5a2a1d', eye: C.red, style: 'bob' },
    hexer: { hair: '#7a3b2a', hairD: '#5a2a1d', eye: C.red, style: 'bob' },
    boss: { hair: '#3a3a3a', eye: C.red, style: 'spike', helm: C.red, scar: true }
  };
  function crest(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s / 4, s / 4); g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 1.2;
    g.beginPath(); g.arc(-2, 0, 3, 0.6, 5.7); g.moveTo(5, 0); g.arc(2, 0, 3, 0, 7); g.fill(); g.stroke(); g.restore();
  }
  // a sharp three-quarter face under a helm (battle-ui-v2 style A, trimmed to the foe looks)
  function face(g, x, y, s, o) {
    var ink = C.ink; g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    if (o.style === 'bob') { g.fillStyle = o.hairD || o.hair; g.beginPath(); g.moveTo(-18, -8); g.quadraticCurveTo(-21, 14, -12, 18); g.lineTo(13, 18); g.quadraticCurveTo(21, 12, 18, -8); g.fill(); }
    g.fillStyle = C.skinS; g.fillRect(-5, 12, 10, 10);
    g.fillStyle = C.redD; g.strokeStyle = ink; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-16, 30); g.lineTo(-7, 19); g.lineTo(0, 24); g.lineTo(7, 19); g.lineTo(18, 30); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C.skin; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-14, -8); g.lineTo(-14, 3); g.quadraticCurveTo(-12, 10, -6, 14); g.lineTo(2, 19); g.quadraticCurveTo(9, 13, 13, 6); g.lineTo(14, -8);
    g.quadraticCurveTo(0, -20, -14, -8); g.closePath(); g.fill(); g.stroke();
    eye(g, 0.5, -1, 6.2, o); eye(g, 10.5, -1, 4.6, o);
    g.strokeStyle = ink; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-4.5, -10); g.lineTo(5, -3.6); g.stroke(); g.beginPath(); g.moveTo(8, -3.7); g.lineTo(13.5, -8.8); g.stroke();
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(3.5, 10.5); g.lineTo(8, 10.5); g.stroke();
    if (o.scar) { g.strokeStyle = C.redD; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, -4); g.lineTo(-1, 6); g.stroke(); }
    g.fillStyle = o.hair; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath();
    if (o.style === 'spike') { g.moveTo(-17, 2); g.lineTo(-19, -10); g.lineTo(-24, -14); g.lineTo(-15, -17); g.lineTo(-16, -26); g.lineTo(-6, -20); g.lineTo(-2, -30); g.lineTo(4, -21); g.lineTo(13, -27); g.lineTo(12, -18); g.lineTo(22, -16); g.lineTo(15, -10); g.lineTo(17, -3); g.lineTo(10, -9); g.lineTo(3, -10); g.lineTo(-5, -11); g.closePath(); }
    else if (o.style === 'swept') { g.moveTo(-16, 4); g.lineTo(-18, -12); g.quadraticCurveTo(-10, -26, 6, -24); g.lineTo(24, -20); g.lineTo(14, -16); g.lineTo(20, -11); g.lineTo(10, -11); g.lineTo(4, -6); g.lineTo(2, -12); g.lineTo(-8, -9); g.lineTo(-12, -2); g.closePath(); }
    else if (o.style === 'crop') { g.moveTo(-15, -2); g.lineTo(-16, -13); g.quadraticCurveTo(-4, -24, 14, -15); g.lineTo(15, -7); g.lineTo(9, -11); g.lineTo(4, -8); g.lineTo(0, -12); g.lineTo(-6, -8); g.lineTo(-10, -11); g.closePath(); }
    else { g.moveTo(-17, 6); g.lineTo(-17, -10); g.quadraticCurveTo(-6, -25, 8, -21); g.quadraticCurveTo(17, -16, 17, -6); g.lineTo(16, 4); g.lineTo(13, -6); g.lineTo(9, -2); g.lineTo(7, -10); g.lineTo(2, -4); g.lineTo(-1, -12); g.lineTo(-6, -5); g.lineTo(-10, -12); g.lineTo(-13, -1); g.closePath(); }
    g.fill(); g.stroke();
    if (o.helm) { g.fillStyle = C.steel; g.beginPath(); g.moveTo(-18, -6); g.quadraticCurveTo(-16, -27, 2, -27); g.quadraticCurveTo(17, -26, 18, -9); g.lineTo(-18, -6); g.fill(); g.stroke();
      g.fillStyle = o.helm; g.beginPath(); g.moveTo(-2, -27); g.lineTo(-12, -38); g.lineTo(4, -29); g.fill(); g.stroke(); }
    g.restore();
  }
  function eye(g, cx, cy, w, o) {
    var h = w * 0.55, sq = 0.7;
    g.fillStyle = C.white; g.beginPath(); g.moveTo(cx - w * 0.7, cy + h * 0.1); g.quadraticCurveTo(cx - w * 0.1, cy - h * 1.1 * sq, cx + w * 0.75, cy - h * 0.55 * sq);
    g.quadraticCurveTo(cx + w * 0.3, cy + h * 0.9, cx - w * 0.7, cy + h * 0.1); g.fill();
    g.fillStyle = o.eye; g.beginPath(); g.ellipse(cx + w * 0.08, cy + 0.2, w * 0.3, h * 0.78 * sq, 0, 0, 7); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - w * 0.75, cy + h * 0.05); g.quadraticCurveTo(cx - w * 0.1, cy - h * 1.15 * sq, cx + w * 0.85, cy - h * 0.6 * sq); g.stroke();
  }
  function soldier(g, kind, T) {
    var ink = C.ink;
    g.fillStyle = '#4a3a2c'; g.beginPath(); g.rect(-9, -16, 7, 16); g.rect(2, -16, 7, 16); g.fill(); g.stroke();
    if (kind === 'pike') { g.strokeStyle = C.wood; g.lineWidth = 3.2; g.beginPath(); g.moveTo(18, 2); g.lineTo(18, -92); g.stroke();
      g.fillStyle = C.steelL; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.moveTo(18, -106); g.lineTo(23, -90); g.lineTo(13, -90); g.closePath(); g.fill(); g.stroke(); }
    if (kind === 'hexer') { g.strokeStyle = C.wood; g.lineWidth = 3; g.beginPath(); g.moveTo(-19, 0); g.lineTo(-19, -74); g.stroke();
      var gl = 0.5 + 0.5 * Math.sin((T || 0) * 3); g.fillStyle = C.redL; g.beginPath(); g.arc(-19, -78, 6 + gl, 0, 7); g.fill(); g.lineWidth = 1.6; g.strokeStyle = ink; g.stroke(); }
    g.fillStyle = kind === 'hexer' ? C.redD : '#6e5a48'; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath();
    if (kind === 'hexer') { g.moveTo(-13, -44); g.lineTo(13, -44); g.lineTo(18, -2); g.lineTo(-18, -2); } else { g.moveTo(-14, -44); g.lineTo(14, -44); g.lineTo(15, -14); g.lineTo(-15, -14); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C.red; g.beginPath(); g.moveTo(-7, -43); g.lineTo(7, -43); g.lineTo(7, -12); g.lineTo(0, -6); g.lineTo(-7, -12); g.closePath(); g.fill(); g.stroke();
    crest(g, 0, -28, 4);
    if (kind === 'shield' || kind === 'boss') {
      g.strokeStyle = C.steelD; g.lineWidth = 3; g.beginPath(); g.moveTo(14, -30); g.lineTo(24, -52); g.stroke();
      g.fillStyle = kind === 'boss' ? C.redD : C.steel; g.strokeStyle = ink; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-26, -46); g.lineTo(-6, -46); g.lineTo(-6, -24); g.quadraticCurveTo(-16, -6, -26, -24); g.closePath(); g.fill(); g.stroke();
      crest(g, -16, -34, 4.4);
    } else if (kind === 'archer') {
      g.strokeStyle = C.wood; g.lineWidth = 3; g.beginPath(); g.arc(-12, -36, 22, -1.1, 1.1); g.stroke();
      g.strokeStyle = ink; g.lineWidth = 1; g.beginPath(); g.moveTo(-12 + 22 * Math.cos(-1.1), -36 + 22 * Math.sin(-1.1)); g.lineTo(-12 + 22 * Math.cos(1.1), -36 + 22 * Math.sin(1.1)); g.stroke();
    } else if (kind === 'pike') { g.fillStyle = C.skin; g.beginPath(); g.ellipse(16, -40, 4, 4, 0, 0, 7); g.fill(); g.stroke(); }
    face(g, 0, -62, 0.62, LOOK[kind] || LOOK.shield);
  }
  function rat(g) {   // a fen beast: low, long, ink-outlined (reedrat and kin)
    var ink = C.ink; g.strokeStyle = ink; g.lineWidth = 2;
    g.strokeStyle = '#8a6a50'; g.lineWidth = 3; g.beginPath(); g.moveTo(-22, -10); g.quadraticCurveTo(-40, -12, -38, -28); g.stroke();
    g.strokeStyle = ink; g.lineWidth = 2; g.fillStyle = '#7a5f48';
    g.beginPath(); g.ellipse(0, -18, 24, 15, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(16, -28); g.quadraticCurveTo(34, -26, 36, -16); g.quadraticCurveTo(30, -8, 16, -10); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#c99a86'; g.beginPath(); g.ellipse(14, -32, 6, 7, -0.3, 0, 7); g.fill(); g.stroke();
    g.fillStyle = C.red; g.beginPath(); g.arc(26, -21, 2.4, 0, 7); g.fill();
    g.fillStyle = '#4a3a2c'; [-14, -4, 8, 16].forEach(function (x) { g.fillRect(x - 2, -6, 4, 6); });
    g.fillStyle = C.white; g.beginPath(); g.moveTo(33, -12); g.lineTo(31, -7); g.lineTo(29, -12); g.fill();
  }
  function wisp(g, T) {   // a fog wisp: a pale drifting sheet with two red eyes
    var b = Math.sin((T || 0) * 2.2) * 3, ink = C.ink;
    g.fillStyle = 'rgba(223,230,218,.92)'; g.strokeStyle = ink; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-20, -20 + b); g.quadraticCurveTo(-22, -70 + b, 0, -72 + b); g.quadraticCurveTo(22, -70 + b, 20, -20 + b);
    g.quadraticCurveTo(14, -10 + b, 8, -18 + b); g.quadraticCurveTo(2, -8 + b, -4, -18 + b); g.quadraticCurveTo(-12, -8 + b, -20, -20 + b); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C.red; g.beginPath(); g.ellipse(-6, -50 + b, 3, 4.5, 0, 0, 7); g.ellipse(7, -50 + b, 3, 4.5, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(59,38,23,.12)'; g.beginPath(); g.ellipse(0, 0, 16, 4, 0, 0, 7); g.fill();
  }
  // One foe at (x, y) with scale s. a: { dx, ly, flash, alpha, dim, T }
  A.foe = function (g, kind, x, y, s, a) {
    g.save(); g.translate(x + (a.dx || 0), y + (a.ly || 0)); g.scale(s, s);
    g.globalAlpha = (a.alpha == null ? 1 : a.alpha) * (a.dim || 1);
    if (kind !== 'wisp') { g.fillStyle = 'rgba(59,38,23,.18)'; g.beginPath(); g.ellipse(0, 0, 24, 5, 0, 0, 7); g.fill(); }
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 2;
    if (a.flash > 0) g.rotate(a.flash * 0.14);
    if (kind === 'rat') rat(g); else if (kind === 'wisp') wisp(g, a.T); else soldier(g, kind, a.T);
    g.restore();
  };
  // The foe stage backdrop: fog sky, far verge for the back row, the road from the line down.
  A.backdrop = function (g, G, T) {
    var rnd = A.rnd;
    g.fillStyle = C.paper; g.fillRect(-10, -10, G.W + 20, G.H + 20);
    g.fillStyle = C.fog; g.fillRect(-10, -10, G.W + 20, G.mid + 10);
    g.fillStyle = '#cfd8c6'; g.beginPath(); g.moveTo(-10, G.mid);
    for (var x = -10; x <= G.W + 10; x += 16) g.lineTo(x, G.mid * 0.6 - Math.sin(x * 0.025) * 8 - rnd(x) * 4);
    g.lineTo(G.W + 10, G.mid); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,250,240,.55)';
    for (var i = 0; i < 3; i++) { var fx0 = ((T || 0) * (5 + i * 3) + i * 120) % (G.W + 200) - 100; g.beginPath(); g.ellipse(fx0, G.mid * (0.5 + i * 0.14), 80, 5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#e2d3ad'; g.fillRect(-10, G.mid - 22 * G.sc, G.W + 20, 22 * G.sc);
    g.fillStyle = C.sand; g.fillRect(-10, G.mid, G.W + 20, G.H - G.mid + 10);
    g.strokeStyle = C.ink; g.globalAlpha = 0.35; g.setLineDash([5, 5]); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-10, G.mid); g.lineTo(G.W + 10, G.mid); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.strokeStyle = C.line; g.lineWidth = 1;
    for (var j = 0; j < 12; j++) { var gx = rnd(j * 5) * G.W, gy = G.mid + 10 + rnd(j * 9) * (G.H - G.mid - 16); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + 3, gy - 5); g.moveTo(gx + 4, gy); g.lineTo(gx + 6, gy - 4); g.stroke(); }
  };
  A.fit = function (cv, w, h) {
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    return dpr;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
