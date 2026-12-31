// Pip Burrow screen: home, the walk (view + map + pad), the cards (fight, stall, Pile Up, map scrap, waking up),
// the big map, How to play, the end card. Rules live in burrow.js; drawing in art.js.
// One requestAnimationFrame loop, time based. Reduced motion or Effects off: every step, turn and roll lands at once.
(function () {
  'use strict';
  var B = window.Burrow, A = window.BurrowArt, C = A.C;
  var KEY = 'og.pipburrow.v1', BEST = 'og.pipburrow.best.v1';
  var $ = function (id) { return document.getElementById(id); };
  var S = null, screen = 'home', backTo = 'home';
  var L = { vw: 0, vh: 0, ms: 0, land: false, small: false };
  var cur = null;            // the current view image { cv, key }
  var va = null;             // view motion { type, from, to, t0, dur, k }
  var stamps = [], puffs = [], coins = [], tumble = null, ring = null;
  var comp = { a: 0, target: 0, t0: 0, from: 0 };
  var busy = 0, raf = 0;
  var mapTool = 'travel', mapFloor = 0, cursor = -1;

  function motion() { return !!(window.FX ? FX.on() && !FX.reduced() : true); }
  function now() { return performance.now(); }
  function ease(t) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3); }

  // ---------- save ----------
  function save() { if (!S) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
  function loadSave() { try { return B.load(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function bests() { try { var b = JSON.parse(localStorage.getItem(BEST)); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; } }
  function setBest(code, sc) { var b = bests(); if (!(b[code] >= sc)) { b[code] = sc; try { localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) { /* ignore */ } return true; } return false; }

  // ---------- screens ----------
  function show(name) {
    screen = name;
    ['home', 'play', 'map', 'how'].forEach(function (n) { $('v-' + n).hidden = n !== name; });
    if (name === 'map' || name === 'how') { if (window.OGBack) OGBack.set(function () { show(backTo); }); }
    else if (name === 'play') { if (window.OGBack) OGBack.set(leavePlay); }   // the maze: saved, to the home (Continue)
    else if (window.OGBack) OGBack.clear();
    if (name === 'home') home();
    if (name === 'play') { layout(); paint(); }
    if (name === 'map') bigMap();
    window.scrollTo(0, 0);
    doodles();
  }
  function leavePlay() { $('end').classList.remove('show'); save(); show('home'); }   // a maze won or lost: its end panel closes too
  function home() {
    var s = loadSave();
    $('b-cont').hidden = !(s && s.phase !== 'won');
    if (s) $('cont-sub').textContent = s.code + ' · Floor ' + (s.fl + 1);
    var b = bests(), keys = Object.keys(b).sort(function (x, y) { return b[y] - b[x]; }).slice(0, 5);
    $('bests').innerHTML = keys.length ? keys.map(function (k) { return '<li><span class="code">' + k + '</span><span>' + b[k] + '</span></li>'; }).join('') : '<li class="none">No maze finished yet.</li>';
    coverArt();
  }
  function coverArt() {
    var cv = $('cover-art'), w = Math.min(300, $('v-home').clientWidth || 300), h = Math.round(w * 0.55);
    var g = A.size(cv, w, h), demo = B.newRun('B1007'), f = B.fl(demo);
    var best = 0, bd = 2;
    for (var d = 0; d < 4; d++) { var n = A.cellsAhead(demo, f.start, d).length; if (n > best) { best = n; bd = d; } }
    A.view(cv, demo, f.start, bd, w, h, {});
    A.die(g, w * 0.08, h * 0.66, 30, 5, { rot: -0.25 }); A.die(g, w * 0.08 + 32, h * 0.7, 24, 2, { rot: 0.35 });
    g.strokeStyle = C.INK; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  }

  // ---------- starting ----------
  function start(code) {
    var old = loadSave();
    if (old && old.phase !== 'won' && old.steps > 0 && window.Stats) Stats.record('pipburrow', { result: 'loss', level: 'all', extra: { deaths: old.deaths } });
    S = B.newRun(code);
    cur = null; va = null; stamps = []; cursor = -1;
    save(); show('play');
    say('Pip climbs into the burrow. ' + B.describe(S));
  }
  function askNew(code) {
    var old = loadSave();
    if (old && old.phase !== 'won' && old.steps > 0) {
      $('ask').classList.add('show'); $('ask-yes').focus();
      $('ask-yes').onclick = function () { $('ask').classList.remove('show'); start(code); };
      $('ask-no').onclick = function () { $('ask').classList.remove('show'); $('b-new').focus(); };
      return;
    }
    start(code);
  }

  // ---------- layout ----------
  function layout() {
    if (screen !== 'play') return;
    var iw = window.innerWidth, ih = window.innerHeight;
    L.land = iw > ih && ih < 520; L.small = !L.land && ih < 640;
    var root = document.documentElement.style, head = document.querySelector('.bar').getBoundingClientRect().height;
    var W = $('v-play').clientWidth;
    if (L.land) {
      L.vh = Math.max(160, Math.floor(ih - head - 24));
      L.vw = Math.max(200, Math.min(Math.round(L.vh * 1.3), W - 340));
      L.ms = Math.max(110, Math.min(150, ih - head - 150));
      root.setProperty('--k', '44px');
    } else {
      L.vw = W;
      L.ms = Math.min(L.small ? 136 : 184, W - 156);
      root.setProperty('--k', L.small ? '46px' : '56px');
      var status = 46, msgH = L.small ? 40 : 50, lower = Math.max(L.ms, (L.small ? 46 : 56) * 2 + 6 + (L.small ? 0 : 36));
      L.vh = Math.round(Math.max(140, Math.min(W * 0.9, ih - head - status - msgH - lower - 26)));
    }
    root.setProperty('--ms', L.ms + 'px');
    A.size($('view'), L.vw, L.vh);
    A.size($('map'), L.ms, L.ms);
    cur = null;
  }
  // ---------- drawing ----------
  function viewKey() { return [S.fl, S.at, S.face, S.F[S.fl].rot, S.F[S.fl].key ? 1 : 0, S.F[S.fl].hp.join(''), S.F[S.fl].done.join(''), L.vw, L.vh].join('|'); }
  function render() {
    var o = A.off(L.vw, L.vh), foe = S.phase === 'fight' ? B.fl(S).rooms[S.fight.c].foe : '';
    A.view(o.cv, S, S.at, S.face, L.vw, L.vh, { foe: foe });
    o.key = viewKey(); return o;
  }
  function paint() {
    if (!S || screen !== 'play') return;
    status();
    if (!cur || cur.key !== viewKey()) cur = render();
    A.map($('map'), S, S.fl, L.ms, { here: true });
    actButton();
    card();
    kick();
  }
  function status() {
    var f = B.fl(S), k = B.counts(S), hp = '';
    for (var i = 0; i < B.MAX_HP; i++) hp += i < S.hp ? '\u2665' : '<span class="gone">\u2665</span>';
    $('s-code').textContent = S.code;
    $('s-floor').textContent = 'Floor ' + (S.fl + 1) + ' \u00b7 ' + S.F[S.fl].seen.reduce(function (a, b) { return a + b; }, 0) + ' rooms';
    $('s-hp').innerHTML = hp; $('s-hp').setAttribute('aria-label', S.hp + ' of ' + B.MAX_HP + ' hearts');
    $('s-coins').textContent = '\u25cf ' + S.coins; $('s-coins').setAttribute('aria-label', S.coins + ' coins');
    $('s-key').hidden = !S.F[S.fl].key;
    $('s-wpn').textContent = B.weapon(S);
    void f; void k;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    if (!S || screen !== 'play') return;
    var t = now(), cv = $('view'), g = cv.getContext('2d'), W = L.vw, H = L.vh, live = false;
    g.clearRect(0, 0, W, H);
    if (va && t - va.t0 < va.dur) {
      live = true;
      var p = ease((t - va.t0) / va.dur);
      if (va.type === 'step') {
        var sc = 1 + 0.6 * p, cy = H * 0.47;
        g.save(); g.globalAlpha = 1 - p; g.translate(W / 2, cy); g.scale(sc, sc); g.translate(-W / 2, -cy); g.drawImage(va.from.cv, 0, 0, W, H); g.restore();
        g.save(); g.globalAlpha = p; var s2 = 0.86 + 0.14 * p; g.translate(W / 2, cy); g.scale(s2, s2); g.translate(-W / 2, -cy); g.drawImage(cur.cv, 0, 0, W, H); g.restore();
      } else if (va.type === 'turn') {
        var x = va.k * p * W;
        g.drawImage(va.from.cv, -x, 0, W, H); g.drawImage(cur.cv, va.k * W - x, 0, W, H);
      } else { g.globalAlpha = 1 - p; g.drawImage(va.from.cv, 0, 0, W, H); g.globalAlpha = p; g.drawImage(cur.cv, 0, 0, W, H); g.globalAlpha = 1; }
    } else { va = null; g.drawImage(cur.cv, 0, 0, W, H); }
    // puffs where a foe stood
    puffs = puffs.filter(function (q) { return t - q.t0 < q.dur; });
    puffs.forEach(function (q) {
      live = true; var p2 = (t - q.t0) / q.dur;
      g.strokeStyle = C.INK; g.lineWidth = 1.4; g.globalAlpha = 1 - p2;
      for (var i = 0; i < 9; i++) { var a = i * 0.7, r = 14 + p2 * W * 0.22; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, H * 0.62 + Math.sin(a) * r * 0.6, 4 + p2 * 6, 0, 7); g.stroke(); }
      g.globalAlpha = 1;
    });
    // stamps: Hit! Ouch! Beaten!
    stamps = stamps.filter(function (q) { return t - q.t0 < q.dur; });
    stamps.forEach(function (q) {
      live = true; var p3 = (t - q.t0) / q.dur, sc2 = q.still ? 1 : 0.7 + 0.3 * ease(p3 * 3);
      g.save(); g.globalAlpha = p3 > 0.7 ? (1 - p3) / 0.3 : 1; g.translate(W / 2, H * 0.24); g.scale(sc2, sc2); g.rotate(-0.08);
      g.font = '800 ' + Math.round(Math.min(44, W * 0.11)) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = C.PAPER; g.strokeText(q.text, 0, 0); g.fillStyle = q.col; g.fillText(q.text, 0, 0); g.restore();
    });
    // compass, top right
    var r = Math.max(14, Math.min(22, W * 0.055)), broken = B.fl(S).rooms[S.at].kind === 'spin', darkRoom = B.fl(S).rooms[S.at].kind === 'dark';
    if (!darkRoom) {
      var ta = S.face * Math.PI / 2, dA = ((ta - comp.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(dA) > 0.001) { if (motion()) { comp.a += dA * 0.22; live = true; } else comp.a = ta; } else comp.a = ta;
      var spinT = broken ? (motion() ? t / 90 : 2.4) : 0;
      if (broken && motion()) live = true;
      A.compass(g, W - r - 8, r + 8, r, comp.a, broken, spinT);
    }
    coinsFly(t) && (live = true);
    if (tumble || ring) live = drawStrip() || live;
    if (live) kick();
  }
  function coinsFly(t) {
    var cv = $('fxc');
    if (!coins.length) { if (cv._on) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv._on = 0; } return false; }
    if (!cv._on || cv._w !== innerWidth || cv._h !== innerHeight) { A.size(cv, innerWidth, innerHeight); cv._w = innerWidth; cv._h = innerHeight; }
    cv._on = 1;
    var g = cv.getContext('2d'); g.clearRect(0, 0, innerWidth, innerHeight);
    coins = coins.filter(function (q) { return t - q.t0 < q.dur + q.delay; });
    coins.forEach(function (q) {
      var p = ease((t - q.t0 - q.delay) / q.dur); if (p <= 0) return;
      var x = q.x0 + (q.x1 - q.x0) * p, y = q.y0 + (q.y1 - q.y0) * p - Math.sin(p * Math.PI) * 60;
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#e2b74a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.INK; g.stroke();
    });
    return true;
  }
  function flyCoins(n) {
    if (!motion() || !n) return;
    var v = $('vb').getBoundingClientRect(), c = $('s-coins').getBoundingClientRect();
    for (var i = 0; i < Math.min(n, 6); i++) coins.push({ x0: v.left + v.width / 2 + (i - 2) * 8, y0: v.top + v.height * 0.6, x1: c.left + c.width / 2, y1: c.top + c.height / 2, t0: now(), delay: i * 70, dur: 520 });
    kick();
  }
  function stamp(text, col) { stamps = [{ text: text, col: col, t0: now(), dur: motion() ? 750 : 1100, still: !motion() }]; kick(); }
  function shake() { if (!motion()) return; var v = $('vb'); v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake'); }

  // A new state was reached: move the view there.
  function moveView(type, k) {
    var from = cur;
    cur = render();
    if (from && motion() && type) va = { type: type, from: from, t0: now(), dur: type === 'step' ? 380 : type === 'turn' ? 300 : 260, k: k || 1 };
    else va = null;
  }

  // ---------- the button on the view ----------
  function actNow() {
    if (!S || S.phase !== 'walk') return null;
    if (B.canExit(S)) return { id: 'out', label: 'Step out into the daylight' };
    if (B.canClimb(S)) return { id: 'climb', label: 'Climb down the ladder' };
    if (B.atStall(S)) return { id: 'stall', label: 'The Mole\u2019s stall' };
    if (B.canPile(S)) return { id: 'pile', label: 'Play Pile Up' };
    return null;
  }
  var stallOpen = false;
  function actButton() {
    var a = actNow(), b = $('b-act');
    if (stallOpen && a && a.id === 'stall') a = null;
    b.hidden = !a; if (a) { b.textContent = a.label; b.dataset.act = a.id; }
  }
  function doAct() {
    var a = actNow(); if (!a) return;
    if (a.id === 'out') { var e = B.stepOut(S); save(); win(e); return; }
    if (a.id === 'climb') { var c = B.climb(S); moveView('fade'); save(); paint(); say('Down the ladder to floor 2. ' + evWords(c.ev) + B.describe(S)); return; }
    if (a.id === 'stall') { stallOpen = true; paint(); focusCard(); return; }
    if (a.id === 'pile') { B.pileStart(S); save(); paint(); say('Pile Up: roll to reach ' + B.PILE_GOAL + '. A 1 drops your pile to 0 and costs a coin (not your first roll).'); focusCard(); }
  }

  // ---------- the card over the map and pad ----------
  function heartsOf(n, max) { var s = ''; for (var i = 0; i < max; i++) s += i < n ? '\u2665' : '<span class="gone">\u2665</span>'; return s; }
  function card() {
    var el = $('card'), f = B.fl(S), h = '';
    if (S.phase === 'fight') {
      var Fo = B.foeOf(S), R = f.rooms[S.fight.c], hp = S.F[S.fl].hp[S.fight.c], dm = B.dmg(S), pend = S.fight.pend;
      h = '<div class="row"><h3 id="card-h">' + Fo.name + (R.must ? '<span class="tag">MUST</span>' : '') + ' <span class="hearts" role="img" aria-label="' + hp + ' of ' + Fo.hp + ' hearts">' + heartsOf(hp, Fo.hp) + '</span></h3><div class="bts">' +
        (pend ? '<button class="btn" id="c-take" type="button">Take it</button><button class="btn go" id="c-reroll" type="button">Re-roll (Clover)</button>'
          : (B.canBackOff(S) ? '<button class="btn" id="c-back" type="button">Back off</button>' : '') + '<button class="btn go" id="c-roll" type="button">Roll</button>') +
        '</div></div><canvas id="strip" aria-hidden="true"></canvas>' +
        '<p class="sr-only" id="strip-sr">' + Fo.name + ' strip: ' + B.stripSay(R.foe, dm) + '</p>' +
        '<p class="cap">' + (pend ? 'An ouch! Your Clover can roll it again, once this fight.' : 'Each roll lights one face of the strip. Beat its hearts.' + (R.must ? ' It blocks the door: no way back.' : ' Back off: it keeps the hearts it lost.')) + '</p>';
    } else if (S.phase === 'pile') {
      h = '<div class="row"><h3 id="card-h">Pile Up</h3><span class="pile" aria-label="Your pile: ' + S.pile.n + '">' + S.pile.n + ' <small>/ ' + B.PILE_GOAL + '</small></span></div>' +
        '<canvas id="strip" aria-hidden="true"></canvas>' +
        '<div class="bts"><button class="btn" id="c-stop" type="button">Walk away</button><button class="btn go" id="c-proll" type="button">Roll</button></div>' +
        '<p class="cap">2-6 add. A 1 drops the pile to 0 and costs a coin' + (S.pile.rolls ? '' : ' (not this first roll)') + '. Reach ' + B.PILE_GOAL + ' for ' + B.PILE_PAY + ' coins.</p>';
    } else if (S.phase === 'scrap') {
      var sp = f.scraps;
      h = '<h3 id="card-h">Two map scraps</h3><p class="cap" style="display:block">Pick one. It inks in a strip of this floor: walls only.</p><div class="bts">' +
        '<button class="btn go" id="c-s0" type="button">Row ' + (sp[0].row + 1) + '</button><button class="btn go" id="c-s1" type="button">Column ' + (sp[1].col + 1) + '</button></div>';
    } else if (S.phase === 'dead') {
      h = '<h3 id="card-h">Pip falls over!</h3><p class="cap" style="display:block">Full hearts again. The foe keeps the hearts it lost.</p><div class="bts">' +
        '<button class="btn go" id="c-wake" type="button">Wake in the room you came from</button><button class="btn" id="c-pick" type="button">Pick a room on the map</button></div>';
    } else if (stallOpen && B.atStall(S)) {
      var nx = B.nextBuy(S);
      h = '<div class="row"><h3 id="card-h">The Mole\u2019s stall</h3><button class="btn" id="c-close" type="button">Close</button></div><ul>' +
        B.SHOP.map(function (it, i) { return '<li class="' + (i < S.shop ? 'got' : '') + '"><span><b>' + it.name + '</b>: ' + it.what + '</span><span>' + (i < S.shop ? 'yours' : it.cost + ' \u25cf') + '</span></li>'; }).join('') + '</ul>' +
        (nx ? '<div class="bts"><button class="btn go" id="c-buy" type="button"' + (S.coins < nx.cost ? ' disabled' : '') + '>Buy the ' + nx.name + ' (' + nx.cost + ')</button></div>' : '<p class="cap" style="display:block">You have it all.</p>');
    } else { stallOpen = false; }
    el.hidden = !h;
    if (el._h !== h) { el.innerHTML = h; el._h = h; wireCard(); }
    if (h && (S.phase === 'fight' || S.phase === 'pile')) drawStrip();
    ['b-go', 'b-left', 'b-right', 'b-round', 'b-trav', 'b-mark'].forEach(function (id) { $(id).disabled = !!h; });
  }
  function focusCard() { var b = $('card').querySelector('.go:not([disabled])') || $('card').querySelector('button'); if (b) b.focus(); }
  function wireCard() {
    var on = function (id, fn) { var b = $(id); if (b) b.onclick = fn; };
    on('c-roll', doRoll); on('c-back', doBack); on('c-take', function () { doKeep(false); }); on('c-reroll', function () { doKeep(true); });
    on('c-proll', doPile); on('c-stop', function () { var e = B.pileStop(S); save(); paint(); say('You walk away from the pile of ' + e.n + '. ' + B.describe(S)); $('b-go').focus(); });
    on('c-s0', function () { doScrap(0); }); on('c-s1', function () { doScrap(1); });
    on('c-wake', function () { doWake(); }); on('c-pick', function () { openMap('wake'); });
    on('c-close', function () { stallOpen = false; paint(); say(B.describe(S)); $('b-go').focus(); });
    on('c-buy', function () { var e = B.buy(S); if (!e) return; save(); paint(); say('You buy the ' + e.name + '. ' + (B.nextBuy(S) ? '' : 'The Mole has nothing left.')); if (window.FX) FX.pop($('s-wpn')); focusCard(); });
  }
  // The strip: your die, then the foe's 6 faces with what each does; the rolled face ringed.
  function drawStrip() {
    var cv = $('strip'); if (!cv) { tumble = null; ring = null; return false; }
    var t = now(), live = false, w = $('card').clientWidth - 20, big = L.small || L.land ? 40 : 48, gap = L.small ? 3 : 5;
    var dd = Math.min(38, Math.floor((w - big - 10 - 5 * gap) / 6)), h = Math.max(dd + 26, big + 6);
    var pile = S.phase === 'pile', g = A.size(cv, w, pile ? big + 6 : h), lit = 0;
    var v = pile ? (cv._v || 0) : (S.fight ? (S.fight.pend || S.fight.last) : 0);
    if (tumble && t - tumble.t0 >= tumble.dur) { tumble = null; if (ring) ring.t0 = t; }
    var rot = 0;
    if (tumble) { live = true; v = 1 + ((t / 70 | 0) % 6); rot = (t - tumble.t0) / 60; }
    if (v) A.die(g, 2, 3, big, v, { rot: rot }); else { A.rr(g, 2, 3, big, big, big * 0.17); g.setLineDash([4, 3]); g.strokeStyle = C.LINE; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); }
    if (pile) return live;
    if (!tumble) lit = v;
    var Fo = B.foeOf(S); if (!Fo) return live;
    var rp = ring && !tumble ? Math.min(1, (t - ring.t0) / 260) : 1; if (ring && rp < 1) live = true; else if (!tumble) ring = null;
    for (var i = 0; i < 6; i++) {
      var x = big + 10 + i * (dd + gap), o = Fo.strip[i], on = lit === i + 1;
      A.die(g, x, 3, dd, i + 1, { fill: on ? '#dfe7f1' : null });
      g.font = '700 ' + (L.small ? 10 : 11) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillStyle = o[0] === 'O' ? C.SPOT : o === 'M' ? C.MUTED : C.INK; g.fillText(B.outWord(o, B.dmg(S)), x + dd / 2, dd + 8);
      if (on) { var e = 1 - rp; g.strokeStyle = C.PENCIL; g.lineWidth = 3; g.globalAlpha = Math.min(1, rp * 1.5 + 0.2); A.rr(g, x - 3 - e * 3, 0 - e * 3, dd + 6 + e * 6, dd + 23 + e * 6, 8); g.stroke(); g.globalAlpha = 1; }
    }
    return live;
  }
  function startTumble() { if (motion()) { tumble = { t0: now(), dur: 420 }; ring = { t0: now() + 420 }; busy = now() + 430; } else { tumble = null; ring = null; } kick(); }

  // ---------- words ----------
  function say(t) { var m = $('msg'); m.textContent = ''; m.textContent = t; }
  function evWords(ev) {
    var f = B.fl(S), out = '';
    (ev || []).forEach(function (e) {
      if (e.t === 'turnroom') out += 'The floor turns under you! ';
      if (e.t === 'chest') out += 'A chest: +' + e.coins + (e.coins === 1 ? ' coin. ' : ' coins. ');
      if (e.t === 'key') out += 'You found the key! The gold door will open now. ';
      if (e.t === 'scrap') out += 'A chest with two map scraps. ';
      if (e.t === 'foe') { var F = B.FOES[e.foe]; out += e.foe === 'gloom' ? 'The Gloom! It stands in the exit. ' : e.must ? 'A ' + F.name + ' blocks the door. No way back. ' : 'A ' + F.name + '! Roll, or back off. '; }
    });
    var k = f.rooms[S.at].kind;
    if (S.phase === 'walk') {
      if (k === 'stall') out += 'The Mole\u2019s stall. ';
      if (k === 'ladder') out += 'The ladder down. ';
      if (k === 'exit') out += S.gloom ? 'Daylight: the exit. ' : '';
      if (k === 'dice' && !S.F[S.fl].done[S.at]) out += 'A Pile Up nook. ';
    }
    return out;
  }
  function afterMove(r) {
    var w = evWords(r.ev) + (r.unlock ? 'The key turns in the gold door. ' : '');
    if (S.phase === 'fight') { var Fo = B.foeOf(S); say(w + 'Its strip: ' + B.stripSay(fl().rooms[S.fight.c].foe, B.dmg(S))); }
    else if (S.phase === 'scrap') say(w + 'Pick one.');
    else say(w + B.describe(S));
    (r.ev || []).forEach(function (e) { if (e.t === 'chest') flyCoins(e.coins); if (e.t === 'key' && window.FX) FX.pop($('s-key')); });
    if (S.phase !== 'walk') setTimeout(focusCard, 0);
  }
  function fl() { return B.fl(S); }

  // ---------- actions ----------
  function blocked() { return !S || screen !== 'play' || busy > now(); }
  function doGo() {
    if (blocked() || S.phase !== 'walk') return;
    stallOpen = false;
    var r = B.go(S); if (!r) return;
    if (r.t !== 'move') {
      say(r.t === 'bump' ? 'Bump! A wall. The map draws it.' : r.t === 'locked' ? 'A gold door, locked. Find this floor\u2019s key.' : r.t === 'flap' ? 'A flap with no handle. It does not open from this side.' : 'A wall.');
      shake(); save(); paint(); return;
    }
    moveView('step'); save(); paint(); afterMove(r);
  }
  function doTurn(k) {
    if (blocked() || S.phase !== 'walk') return;
    stallOpen = false;
    B.turn(S, k); moveView(k === 2 ? 'fade' : 'turn', k === -1 ? -1 : 1); save(); paint(); say(B.describe(S));
  }
  function doRoll() {
    if (blocked() || S.phase !== 'fight') return;
    var Fo = B.foeOf(S), e = B.roll(S); if (!e) return;
    startTumble(); save();
    var fin = function () { rollWords(e, Fo); };
    if (busy > now()) { paint(); setTimeout(fin, 430); } else fin();
  }
  function doKeep(re) {
    if (blocked() || S.phase !== 'fight' || !S.fight.pend) return;
    var Fo = B.foeOf(S), e = B.keep(S, re); if (!e) return;
    if (re) startTumble();
    save();
    var fin = function () { rollWords(e, Fo); };
    if (busy > now()) { paint(); setTimeout(fin, 430); } else fin();
  }
  function rollWords(e, Fo) {
    if (!S) return;
    var t = 'You rolled a ' + e.v + (e.reroll ? ' (Clover)' : '') + ': ';
    if (e.t === 'pend') { t += 'an ouch, lose ' + e.o.slice(1) + '. Take it, or re-roll with your Clover?'; stamp('Ouch?', C.SPOT); }
    else if (e.hit) { t += 'hit for ' + e.hit + '. '; stamp(e.beaten ? 'Beaten!' : 'Hit!', C.INK); }
    else if (e.blocked) { t += 'the Pot Lid stops the ouch. '; stamp('Clang!', C.PENCIL); }
    else if (e.ouch) { t += 'ouch, you lose ' + e.ouch + (e.ouch === 1 ? ' heart. ' : ' hearts. ') + S.hp + ' left. '; stamp('Ouch!', C.SPOT); shake(); }
    else { t += 'miss. '; stamp('Miss', C.MUTED); }
    if (e.beaten) {
      t += (Fo.boss ? 'The Gloom is beaten! The exit is open. ' : 'The ' + Fo.name + ' is beaten! +' + e.coins + ' coins. ') + evWords(e.ev);
      if (motion()) puffs.push({ t0: now(), dur: 520 });
      flyCoins(e.coins);
      moveView('');
      t += B.describe(S);
      setTimeout(function () { $('b-go').focus(); }, 0);
      if (window.FX && Fo.boss) FX.confetti && FX.confetti();
    } else if (e.dead) {
      t += 'Pip falls over! You lose ' + e.lost + ' coins.';
      moveView('');
      setTimeout(focusCard, 0);
    } else if (S.phase === 'fight' && e.t !== 'pend') {
      t += 'The ' + Fo.name.replace(/^The /, '') + ' has ' + S.F[S.fl].hp[S.fight.c] + ' ' + (S.F[S.fl].hp[S.fight.c] === 1 ? 'heart' : 'hearts') + ' left.';
    }
    paint(); say(t);
    if (S.phase === 'fight') setTimeout(focusCard, 0);
  }
  function doBack() {
    if (blocked() || !B.canBackOff(S)) return;
    var Fo = B.foeOf(S); B.backOff(S); moveView('fade'); save(); paint();
    say('You back off. The ' + Fo.name + ' stays, with the hearts it has. ' + B.describe(S)); $('b-go').focus();
  }
  function doWake(c) {
    var e = B.wake(S, c); if (!e) return false;
    moveView('fade'); save(); show('play'); say('Pip wakes up. ' + B.describe(S)); $('b-go').focus();
    return true;
  }
  function doScrap(k) {
    var e = B.pickScrap(S, k); if (!e) return;
    save(); paint(); var sp = fl().scraps[k];
    say('The map scrap inks in ' + (sp.row != null ? 'row ' + (sp.row + 1) : 'column ' + (sp.col + 1)) + '. ' + B.describe(S)); $('b-go').focus();
  }
  function doPile() {
    if (blocked() || S.phase !== 'pile') return;
    var e = B.pileRoll(S); if (!e) return;
    var cv = $('strip'); if (cv) cv._v = e.v;
    startTumble(); save();
    var fin = function () {
      var t = 'You rolled a ' + e.v + '. ';
      if (e.bust) { t += 'A 1! The pile drops to 0' + (e.lost ? ' and costs a coin.' : '.') + ' This nook is done. '; stamp('Bust!', C.SPOT); }
      else if (e.win) { t += 'The pile reaches ' + e.n + '! +' + e.coins + ' coins. '; stamp('21!', C.INK); flyCoins(e.coins); }
      else t += e.v === 1 ? 'A 1 on the first roll: nothing lost. Pile: ' + e.n + '.' : 'Pile: ' + e.n + '.';
      paint(); var c2 = $('strip'); if (c2) { c2._v = e.v; drawStrip(); }
      if (S.phase === 'walk') { t += B.describe(S); $('b-go').focus(); } else focusCard();
      say(t);
    };
    if (busy > now()) { paint(); var c3 = $('strip'); if (c3) c3._v = e.v; setTimeout(fin, 430); } else fin();
  }
  function win(e) {
    var sc = e.score, best = setBest(S.code, sc.total);
    if (window.Stats) Stats.record('pipburrow', { result: 'win', level: 'all', score: sc.total, timeMs: (S.end || Date.now()) - S.start, extra: { deaths: S.deaths, foes: sc.rows[1].n, rooms: sc.rows[0].n } });
    $('end-sub').textContent = 'Maze ' + S.code + '. ' + (S.deaths ? 'Pip fell ' + S.deaths + (S.deaths === 1 ? ' time.' : ' times.') : 'Pip never fell!') + (best ? ' A new best for this maze!' : '');
    $('end-rows').innerHTML = sc.rows.map(function (r) { return '<tr><td>' + r.label + (r.id === 'allrooms' || r.id === 'allfoes' || r.id === 'gloom' ? '' : ' (' + r.n + ')') + '</td><td>' + r.pts + '</td></tr>'; }).join('') +
      '<tr class="tot"><td>Score</td><td>' + sc.total + '</td></tr>';
    paint(); say('Pip steps out into the daylight. Score ' + sc.total + '.');
    $('end').classList.add('show'); $('end-again').focus();
    if (window.FX && FX.confetti) FX.confetti();
  }

  // ---------- the big map ----------
  function openMap(tool) {
    if (!S) return;
    backTo = 'play'; mapFloor = S.fl; mapTool = tool || 'travel'; cursor = S.at;
    show('map'); $('bigmap').focus();
  }
  function bigMapSize() { return Math.max(200, Math.min($('v-map').clientWidth, 420, window.innerHeight - 250)); }
  function bigMap() {
    if (!S) return;
    var tabs = '<button class="btn" type="button" data-floor="0" aria-pressed="' + (mapFloor === 0) + '">Floor 1</button>' + (S.fl === 1 ? '<button class="btn" type="button" data-floor="1" aria-pressed="' + (mapFloor === 1) + '">Floor 2</button>' : '');
    $('map-tabs').innerHTML = tabs;
    Array.prototype.forEach.call($('map-tabs').querySelectorAll('button'), function (b) { b.onclick = function () { mapFloor = +b.dataset.floor; bigMap(); }; });
    var wakeMode = S.phase === 'dead';
    Array.prototype.forEach.call(document.querySelectorAll('[data-tool]'), function (b) { b.setAttribute('aria-pressed', String(!wakeMode && b.dataset.tool === mapTool)); b.disabled = wakeMode; });
    var z = bigMapSize(), cv = $('bigmap');
    A.size(cv, z, z);
    A.map(cv, S, mapFloor, z, { here: mapFloor === S.fl, cursor: cursor });
    tip(wakeMode ? 'Tap a room you have seen to wake there.' : mapTool === 'travel' ? (mapFloor === S.fl ? 'Tap a room you have seen to walk there.' : 'You are on floor 2. Floor 1 is behind you.') :
      mapTool === 'wall' ? 'Tap near the side of a room to draw or rub out a wall.' : 'Tap a room to mark it ' + (mapTool === 'X' ? '\u2715 (dead end)' : '? (not sure)') + '. Tap again to clear.');
    mapText();
  }
  function tip(t) { $('map-tip').textContent = t; }
  function mapText() {
    var F = S.F[mapFloor], f = B.make(S.code).floors[mapFloor], rows = [], names = { stall: 'stall', ladder: 'ladder', exit: 'exit', key: 'key chest', chest: 'chest', scrap: 'scrap chest', spin: 'spin room', dark: 'dark room', turn: 'turning room', dice: 'Pile Up' };
    for (var y = 0; y < B.H; y++) {
      var items = [];
      for (var x = 0; x < B.W; x++) {
        var c = y * B.W + x; if (!F.seen[c]) continue;
        var R = f.rooms[c], doors = [];
        for (var d = 0; d < 4; d++) { var v = B.sideShown(S, mapFloor, c, d); if (v === 1 || v === 3) doors.push(B.DIRN[d]); if (v === 2) doors.push(B.DIRN[d] + ' (gold door)'); }
        var what = R.foe ? (F.hp[c] > 0 ? B.FOES[R.foe].name : B.FOES[R.foe].name + ' beaten') : names[R.kind] || '';
        items.push('column ' + (x + 1) + (what ? ', ' + what : '') + (c === S.at && mapFloor === S.fl ? ', you are here' : '') + (F.notes[c] ? ', your mark ' + (F.notes[c] === 'X' ? 'dead end' : 'not sure') : '') + (doors.length ? ', doors ' + doors.join(' ') : ''));
      }
      if (items.length) rows.push('<p>Row ' + (y + 1) + ': ' + items.join('; ') + '.</p>');
    }
    $('map-text').innerHTML = '<p>Floor ' + (mapFloor + 1) + '. Rooms seen: ' + F.seen.reduce(function (a, b) { return a + b; }, 0) + '.</p>' + rows.join('');
  }
  function mapUse(c, side) {
    if (!S || c < 0) return;
    cursor = c;
    if (S.phase === 'dead') {
      if (mapFloor !== S.fl || !doWake(c)) { tip(S.F[S.fl].seen[c] ? 'A foe is in that room. Pick another.' : 'You have not seen that room.'); bigMap(); }
      return;
    }
    if (mapTool === 'travel') {
      if (mapFloor !== S.fl) return;
      if (c === S.at) { show('play'); return; }
      if (B.living(S, c)) { tip('A foe stands there. Walk in yourself.'); return; }
      if (!S.F[S.fl].seen[c]) { tip('You have not seen that room yet.'); return; }
      var r = B.travel(S, c);
      if (!r) { tip('No way there through rooms you have seen and cleared.'); return; }
      moveView('fade'); save(); show('play'); afterMove(r); $('b-go').focus();
      return;
    }
    if (mapTool === 'wall') {
      if (side == null) { tip('Shift and an arrow key marks a wall on that side.'); return; }
      var on = B.markWall(S, mapFloor, c, side); if (on == null) { tip('That side is the edge of the floor.'); return; }
      save(); bigMap(); tip((on ? 'Wall drawn ' : 'Wall rubbed out ') + B.DIRN[side] + ' of the room.');
      return;
    }
    var v = S.F[mapFloor].notes[c] === mapTool ? '' : mapTool;
    B.mark(S, mapFloor, c, v); save(); bigMap(); tip(v ? 'Marked ' + (v === 'X' ? 'dead end' : 'not sure') + '.' : 'Mark cleared.');
  }
  function mapTap(ev) {
    var cv = $('bigmap'), r = cv.getBoundingClientRect(), z = r.width, cs = z / B.W;
    var x = ev.clientX - r.left, y = ev.clientY - r.top; if (x < 0 || y < 0 || x >= z || y >= z) return;
    var cx = Math.floor(x / cs), cy = Math.floor(y / cs), c = cy * B.W + cx, side = null;
    if (mapTool === 'wall' && S.phase !== 'dead') {
      var fx = x / cs - cx, fy = y / cs - cy, ds = [fy, 1 - fx, 1 - fy, fx], m = Math.min.apply(null, ds);
      side = ds.indexOf(m);
    }
    mapUse(c, side);
  }

  // ---------- background doodles (faint, only in free space) ----------
  function doodles() {
    var cv = $('doodles'), W = innerWidth, H = innerHeight, g = A.size(cv, W, H);
    g.clearRect(0, 0, W, H);
    var main = $('v-' + screen); if (!main || screen === 'map' || screen === 'how') return;
    var y0 = main.getBoundingClientRect().bottom + 8;
    if (H - y0 < 70) return;
    var rc = A.R(cv), y = y0 + (H - y0) / 2;
    g.globalAlpha = 0.26;
    A.die(g, W * 0.12, y - 14, 26, 5, { rot: -0.3 }); A.die(g, W * 0.12 + 30, y - 8, 22, 2, { rot: 0.4 });
    rc.line(W * 0.45, y - 22, W * 0.45, y + 22, { seed: 3, stroke: C.INK }); rc.line(W * 0.45 + 16, y - 22, W * 0.45 + 16, y + 22, { seed: 4, stroke: C.INK });
    for (var i = -1; i <= 1; i++) rc.line(W * 0.45, y + i * 12, W * 0.45 + 16, y + i * 12, { seed: 5 + i, stroke: C.INK });
    rc.circle(W * 0.72, y, 18, { seed: 9, stroke: C.GOLD }); rc.line(W * 0.72 + 8, y + 4, W * 0.72 + 24, y + 4, { seed: 10, stroke: C.GOLD, strokeWidth: 2 });
    A.pip(g, W * 0.88, y + 6, 0, 14);
    g.globalAlpha = 1;
  }

  // ---------- input ----------
  $('b-go').onclick = doGo;
  $('b-left').onclick = function () { doTurn(-1); };
  $('b-right').onclick = function () { doTurn(1); };
  $('b-round').onclick = function () { doTurn(2); };
  $('b-trav').onclick = function () { openMap('travel'); };
  $('b-mark').onclick = function () { openMap('X'); };
  $('map').onclick = function () { openMap('travel'); };
  $('map').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openMap('travel'); } };
  $('b-act').onclick = doAct;
  $('b-new').onclick = function () { askNew(''); };
  $('b-cont').onclick = function () { S = loadSave(); if (!S) { home(); return; } cur = null; show('play'); say('Back in maze ' + S.code + '. ' + (S.phase === 'fight' ? 'A ' + B.foeOf(S).name.replace(/^The /, '') + ' faces you.' : B.describe(S))); };
  $('b-code').onclick = function () {
    var c = B.cleanCode($('code-in').value);
    if (!c) { $('code-err').textContent = 'A code is 2 to 10 letters or numbers, like B1007.'; return; }
    $('code-err').textContent = ''; askNew(c);
  };
  $('code-in').onkeydown = function (e) { if (e.key === 'Enter') $('b-code').click(); };
  $('b-how').onclick = function () { backTo = screen === 'map' ? 'play' : screen === 'how' ? backTo : screen; show('how'); $('how-h').focus && $('how-h').setAttribute('tabindex', '-1'); $('how-h').focus(); };
  $('how-back').onclick = function () { show(backTo); };
  $('map-back').onclick = function () { show(S && S.phase === 'dead' ? 'play' : 'play'); };
  $('end-again').onclick = function () { $('end').classList.remove('show'); var c = S.code; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } start(c); };
  $('end-new').onclick = function () { $('end').classList.remove('show'); try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } start(''); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-tool]'), function (b) { b.onclick = function () { mapTool = b.dataset.tool; bigMap(); }; });
  $('bigmap').addEventListener('click', mapTap);
  $('bigmap').addEventListener('keydown', function (e) {
    var dk = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
    if (cursor < 0) cursor = S.at;
    if (dk != null) {
      e.preventDefault();
      if (e.shiftKey) { mapTool = 'wall'; mapUse(cursor, dk); return; }
      var n = B.nb(cursor, dk); if (n >= 0) cursor = n; bigMap(); return;
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mapUse(cursor, null); }
    if (e.key === 'x' || e.key === 'X') { mapTool = 'X'; mapUse(cursor, null); }
    if (e.key === '?') { mapTool = '?'; mapUse(cursor, null); }
  });
  // The shared on-screen pad (js/pad.js): the same 4 directions the arrow keys send (up go, left / right turn, down turn round).
  if (window.Pad) Pad.mount($('gpad'), {
    onDir: function (d) { if (d === 'up') doGo(); else doTurn(d === 'left' ? -1 : d === 'right' ? 1 : 2); },
    name: 'Move', labels: { up: 'Go forward', left: 'Turn left', right: 'Turn right', down: 'Turn round' },
    texts: { up: 'Go', left: 'Left', right: 'Right', down: 'Round' }
  });
  // swipe on the view
  var sw = null;
  $('vb').addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; sw = { x: e.clientX, y: e.clientY }; });
  $('vb').addEventListener('pointerup', function (e) {
    if (!sw) return; var dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
    if (Math.abs(dy) > Math.abs(dx)) { if (dy < 0) doGo(); else doTurn(2); } else doTurn(dx < 0 ? -1 : 1);
  });
  $('vb').addEventListener('pointercancel', function () { sw = null; });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('.overlay.show')) return;
    var tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (screen === 'map') { if ((e.key === 'm' || e.key === 'M') && S.phase !== 'dead') { e.preventDefault(); show('play'); } return; }
    if (screen !== 'play' || !S) return;
    var onBtn = tag === 'BUTTON' && (e.key === 'Enter' || e.key === ' ');
    var k = e.key, low = k.length === 1 ? k.toLowerCase() : k;
    if (k === 'ArrowUp' || low === 'w') { e.preventDefault(); doGo(); }
    else if (k === 'ArrowLeft' || low === 'a') { e.preventDefault(); doTurn(-1); }
    else if (k === 'ArrowRight' || low === 'd') { e.preventDefault(); doTurn(1); }
    else if (k === 'ArrowDown' || low === 's') { e.preventDefault(); doTurn(2); }
    else if (low === 'm') { e.preventDefault(); openMap(S.phase === 'dead' ? 'wake' : 'travel'); }
    else if (low === 'b') { e.preventDefault(); doBack(); }
    else if (low === 'r' && S.phase === 'fight' && S.fight.pend) { e.preventDefault(); doKeep(true); }
    else if (onBtn) return;
    else if (k === ' ') { e.preventDefault(); if (S.phase === 'fight') { if (S.fight.pend) doKeep(false); else doRoll(); } else if (S.phase === 'pile') doPile(); }
    else if (k === 'Enter') { e.preventDefault(); if (S.phase === 'walk') doAct(); else if (S.phase === 'dead') doWake(); else if (S.phase === 'fight' && S.fight.pend) doKeep(false); }
  });
  var rz = 0;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (screen === 'play') { layout(); paint(); } if (screen === 'map') bigMap(); if (screen === 'home') coverArt(); doodles(); }, 80); });
  document.addEventListener('og:exit', save);
  window.addEventListener('pagehide', save);

  // tests read the run through this (not used by the game)
  window.PB = { get s() { return S; }, get va() { return va; }, B: B, motion: motion, repaint: function () { cur = null; save(); paint(); say(B.describe(S)); } };
  show('home');
})();
