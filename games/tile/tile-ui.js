// Tile Crawler page (v1.18.0): cover, floor, gift, going down, run over. Rules live in tile.js.
// Run codes and the "On this code" table: js/run.js (window.Run).
// Taps: tap a tile to see what the move does (danger, "Charge: kills"), tap it again to do it.
// The hit area of a move is not the drawn hex: a tap goes to the NEAREST tile you can act on,
// up to one hex width from its centre, so at 320 px (hexes ~32 px) each of the 6 steps has a
// wedge about 2 hexes wide to land in, and a wrong first tap only previews.
(function () {
  'use strict';
  var T = window.Tile, Run = window.Run;
  var KEY = 'og.tile.v1', GUIDE_KEY = 'og.tile.guide.v1', REC_KEY = 'og.tile.runs.v1';
  var NS = 'http://www.w3.org/2000/svg', S = 20, SQ = Math.sqrt(3);
  var $ = function (id) { return document.getElementById(id); };

  var st = null;            // the run (or the guide) on screen
  var mode = 'move';        // 'move' | 'leap' | 'throw' | 'bash'
  var sel = null;           // the previewed action
  var busy = false;         // a short pause after a turn that ends the floor
  var guideAfter = null;    // a code to start after the guide, or 'cover'
  var hop = false, fresh = false;
  var lastT = 0;            // when play time last counted (st.elapsed)

  // ---- storage ----
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  function save() { if (st && !st.guide) put(KEY, st); }
  function rec() {
    var r = load(REC_KEY);
    if (!r || typeof r !== 'object') r = {};
    r.runs = r.runs || 0; r.wins = r.wins || 0; r.deepest = r.deepest || 0; r.days = r.days || {};
    return r;
  }
  // Play time: the gap since the last tap, at most 30 s (a phone left on the table does not count).
  function tick() {
    var now = Date.now();
    if (st && !st.guide && lastT) st.elapsed = (st.elapsed || 0) + Math.min(now - lastT, 30000);
    lastT = now;
  }
  function guideDone() { return !!load(GUIDE_KEY); }

  // ---- screens ----
  function show(id) {
    ['cover', 'play', 'gift', 'depth', 'end'].forEach(function (s) { $(s).classList.toggle('on', s === id); });
    $('foot').hidden = id !== 'cover' && id !== 'play';
    window.scrollTo(0, 0);
  }

  function el(n, a, p, txt) {
    var e = document.createElementNS(NS, n);
    for (var k in a) e.setAttribute(k, a[k]);
    if (txt != null) e.textContent = txt;
    (p || svg).appendChild(e);
    return e;
  }
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function px(i) { var c = T.CELLS[i]; return [S * SQ * (c[0] + c[1] / 2), S * 1.5 * c[1]]; }
  function hexPts(cx, cy, s) {
    var pts = [];
    for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i - 30); pts.push((cx + s * Math.cos(a)).toFixed(1) + ',' + (cy + s * Math.sin(a)).toFixed(1)); }
    return pts.join(' ');
  }
  var GLYPH = { foot: 'sword', arch: 'bow', bomb: 'bomb', boss: 'bash' };
  function name(k) { return k === 'bombx' ? 'bomb' : T.KINDS[k].name; }
  function aName(k) { var n = name(k); return (/^[AEIOU]/.test(n) ? 'An ' : 'A ') + n; }

  // ---- what each tap can do ----
  function targets() {
    var out = [];
    if (!st || st.phase !== 'play') return out;
    if (mode === 'move') T.moves(st).forEach(function (a) { out.push({ a: a, at: a.to, tiles: [a.to] }); });
    else if (mode === 'leap') T.leaps(st).forEach(function (a) { out.push({ a: a, at: a.to, tiles: [a.to] }); });
    else if (mode === 'throw') T.throws(st).forEach(function (a) { var p = T.throwPath(st, a.d); out.push({ a: a, at: p.land, tiles: p.path }); });
    else if (mode === 'bash') T.bashes(st).forEach(function (a) { var n = T.NB[st.me][a.d]; out.push({ a: a, at: n, tiles: [n] }); });
    var leg = T.legal(st);
    if (mode === 'move' && leg.length === 1 && leg[0].t === 'wait') out.push({ a: leg[0], at: st.me, tiles: [st.me] });
    return out;
  }
  function same(a, b) { return !!a && !!b && a.t === b.t && a.to === b.to && a.d === b.d; }

  // What an action would do, as a short tag and a sentence.
  function describe(a) {
    var r = T.act(st, a), parts = [], said = [], hits = 0, stab = 0;
    r.ev.forEach(function (e) {
      if (e.e === 'kill' || e.e === 'wound') {
        if (e.k === 'boss' && e.e === 'wound') { parts.push('Keeper \u22121'); said.push('The Keeper takes a blow.'); return; }
        if (e.how === 'stab') { stab++; said.push('Sweep the ' + name(e.k) + '.'); }
        else if (e.how === 'lunge') { parts.push('Charge: kills'); said.push('Charge at the ' + name(e.k) + '.'); }
        else if (e.how === 'spear') { parts.push('Javelin: kills'); said.push('The javelin beats the ' + name(e.k) + '.'); }
        else if (e.how === 'pit') { parts.push('Into the pit'); said.push('The ' + name(e.k) + ' falls into the pit.'); }
        else if (e.how === 'bomb') said.push('A bomb beats the ' + name(e.k) + '.');
      } else if (e.e === 'hit' && !e.spared) { hits += e.n || 1; said.push(e.k === 'bombx' ? 'A bomb hits you here (' + (e.n || 1) + (e.n > 1 ? ' hearts).' : ' heart).') : 'The ' + name(e.k) + ' hits you here.'); }
      else if (e.e === 'hit' && e.spared) { hits++; said.push('You would be hit here (the guide spares you).'); }
      else if (e.e === 'stun' && a.t === 'bash') { parts.push('Pushed'); said.push('It skips its turn.'); }
      else if (e.e === 'stun') said.push('The ' + name(foe(e.id).k) + ' skips a turn.');
      else if (e.e === 'pickup' && !e.homing) { parts.push('Javelin'); said.push('Pick up your javelin.'); }
    });
    if (stab) parts.unshift(stab > 1 ? 'Sweep \u00d7' + stab : 'Sweep: kills');
    if (r.st.won) { parts.push('Wins'); said.push('This beats the Keeper and wins the run.'); }
    else if (r.st.phase === 'gift' || r.st.phase === 'guided') { parts.push('Stairs'); said.push('Go down the stairs.'); }
    if (hits) parts.push('\u2212' + hits + (hits > 1 ? ' hearts' : ' heart'));
    if (r.st.phase === 'over' && !r.st.won) said.push('This ends the run.');
    if (!parts.length) parts.push('Safe');
    if (!said.length) said.push(a.t === 'leap' ? 'Jump here. No hit.' : 'No hit here.');
    return { tag: parts.join(' \u00b7 '), bad: hits > 0, msg: said.join(' ') + ' Tap again to go.', res: r };
  }
  function foe(id) { for (var i = 0; i < st.foes.length; i++) if (st.foes[i].id === id) return st.foes[i]; return { k: 'foot' }; }

  // What happened, in plain words.
  function story(ev, before) {
    var out = [];
    ev.forEach(function (e) {
      var s = null;
      if (e.e === 'kill') s = { stab: 'You sweep the ', lunge: 'You charge at the ', spear: 'Your javelin beats the ', pit: 'Into the pit goes the ', bomb: 'A bomb beats the ' }[e.how] + name(e.k) + '.';
      else if (e.e === 'wound') s = 'The Keeper takes a blow (' + (foe(e.id).hp) + ' left).';
      else if (e.e === 'hit') s = (e.k === 'bombx' ? 'A bomb hits you' + (e.n > 1 ? ' (' + e.n + ' hearts).' : '.') : 'The ' + name(e.k) + ' hits you.') + (e.spared ? ' The guide spares your last heart.' : '');
      else if (e.e === 'throwbomb') s = 'The Sapper throws a bomb next to you.';
      else if (e.e === 'call') s = 'The Keeper calls a Brute.';
      else if (e.e === 'spear' && e.lost) s = 'Your javelin falls into a pit. It is gone for this floor.';
      else if (e.e === 'pickup') s = e.homing ? 'Your javelin comes back.' : 'You pick up your javelin.';
      else if (e.e === 'stun') s = 'The ' + name(foe(e.id).k) + ' skips a turn.';
      if (s && out.indexOf(s) < 0) out.push(s);
    });
    if (st.hp < before.hp && st.hp > 0) out.push(st.hp + (st.hp > 1 ? ' hearts left.' : ' heart left.'));
    return out.join(' ');
  }
  function hint() {
    if (mode === 'leap') return 'Jump: tap a tile 2' + (T.leapRange(st) > 2 ? ' or 3' : '') + ' away. You fly over pits and rocks.';
    if (mode === 'throw') return 'Toss: tap a line. The javelin beats the first foe on it.';
    if (mode === 'bash') return 'Shove: tap a foe or bomb next to you to push it 1 tile.';
    var dz = T.danger(st), red = T.NB[st.me].some(function (n) { return n >= 0 && dz[n]; });
    if (st.turn === 0) return st.floor === T.FLOORS ? 'Floor 8: beat the Keeper to win.' : 'Find the stairs (the thick hex).';
    return red ? 'Red tiles get hit after your step.' : 'Tap a tile to see it.';
  }

  // ---- the board ----
  var svg;
  function drawBoard() {
    svg = $('map');
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var w = S * SQ * 9 + 8, hgt = S * (T.R * 3 + 2) + 8;
    svg.setAttribute('viewBox', (-w / 2) + ' ' + (-hgt / 2) + ' ' + w + ' ' + hgt);
    var defs = el('defs', {});
    var pat = el('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('rect', { width: 6, height: 6, style: 'fill: color-mix(in srgb, var(--spot) 14%, var(--card))' }, pat);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 6, style: 'stroke: var(--spot); stroke-width: 1.6; opacity: .75' }, pat);

    var dz = T.danger(st), tg = targets(), pv = sel ? describe(sel) : null;
    var selT = null;
    tg.forEach(function (t) { if (same(t.a, sel)) selT = t; });
    var has = function (l, i) { return l.indexOf(i) >= 0; };
    var showDz = st.phase === 'play';
    for (var i = 0; i < T.N; i++) {
      var p = px(i), c = 'hx';
      if (has(st.pits, i)) c += ' pit';
      else if (has(st.rocks, i)) c += ' rock';
      else if (i === st.stairs) c += ' stairs';
      if (showDz && dz[i] && !has(st.pits, i)) c += ' danger' + (fresh ? ' fresh' : '');
      if (selT && selT.at === i) c += ' sel';
      el('polygon', { points: hexPts(p[0], p[1], S - 1.2), class: c, 'data-i': i });
      if (has(st.rocks, i)) el('path', { d: 'M' + (p[0] - 8) + ' ' + (p[1] + 5) + 'l5-9 4 4 3-5 4 10z', class: 'rk' });
      if (i === st.stairs) el('path', { d: 'M' + (p[0] - 8) + ' ' + (p[1] + 7) + 'h4v-4h4v-4h4v-4h4', class: 'st' });
    }
    // Archer aims: a dotted red line on a threat that reaches you or a tile next to you.
    st.foes.forEach(function (f) {
      if (f.k !== 'arch' || f.hp <= 0 || f.stun || f.sleep) return;
      for (var d = 0; d < 6; d++) {
        var c = f.at, last = -1, near = false;
        for (var s = 1; s <= 6; s++) {
          c = T.NB[c][d];
          if (c < 0 || has(st.rocks, c)) break;
          if (s >= 2) { last = c; if (T.dist(c, st.me) <= 1) near = true; }
        }
        if (near && last >= 0) { var a0 = px(f.at), a1 = px(last); el('line', { x1: a0[0], y1: a0[1], x2: a1[0], y2: a1[1], class: 'aim' }); }
      }
    });
    if (selT && selT.a.t === 'throw') {
      var s0 = px(st.me), s1 = px(selT.at);
      el('line', { x1: s0[0], y1: s0[1], x2: s1[0], y2: s1[1], class: 'path' });
    }
    // The spear on the ground.
    if (st.spear >= 0) { var sp = px(st.spear); el('path', { d: 'M' + (sp[0] - 9) + ' ' + (sp[1] + 6) + 'L' + (sp[0] + 9) + ' ' + (sp[1] - 6) + 'm-5 -1 5 1 -1 5', class: 'spear-g' }); }
    // Bombs with their fuse.
    st.bombs.forEach(function (b) {
      var bp = px(b.at);
      el('circle', { cx: bp[0] - 1, cy: bp[1] + 2, r: 7.5, class: 'bomb-b' });
      el('path', { d: 'M' + (bp[0] + 4) + ' ' + (bp[1] - 4) + 'l3-3', class: 'bomb-w' });
      el('circle', { cx: bp[0] + 9, cy: bp[1] - 9, r: 7, class: 'fuse' + (b.fuse > 1 ? ' later' : '') });
      el('text', { x: bp[0] + 9, y: bp[1] - 5, class: 'fuse-t' + (b.fuse > 1 ? ' later' : '') }, null, String(b.fuse));
    });
    // Where you can go: pencil dots, a red ring on a red tile.
    tg.forEach(function (t) {
      if (selT && t === selT) return;
      if (t.a.t === 'bash') { var bp2 = px(t.at); el('circle', { cx: bp2[0], cy: bp2[1], r: S * .86, class: 'ring' }); return; }
      var q = px(t.at);
      el('circle', { cx: q[0], cy: q[1], r: 4.5, class: dz[t.at] ? 'dot risk' : 'dot' });
    });
    // Foes.
    var killed = {};
    if (pv) pv.res.ev.forEach(function (e) { if ((e.e === 'kill' || e.e === 'wound') && e.how !== 'bomb') killed[e.id] = 1; });
    st.foes.forEach(function (f) {
      if (f.hp <= 0) return;
      var fp = px(f.at), big = f.k === 'boss';
      var cls = 'tok foe' + (f.sleep ? ' sleep' : '') + (f.stun ? ' stun' : '');
      el('circle', { cx: fp[0], cy: fp[1], r: S * (big ? .78 : .66), class: cls });
      el('use', { href: '#i-' + GLYPH[f.k], x: fp[0] - 8.5, y: fp[1] - 8.5, width: 17, height: 17, class: 'gl ' + (f.sleep ? 'sleep' : 'foe') });
      if (f.sleep) el('text', { x: fp[0] + 12, y: fp[1] - 9, class: 'zz' }, null, 'z');
      if (big) for (var k = 0; k < T.KINDS.boss.hp; k++) el('circle', { cx: fp[0] - 8 + k * 8, cy: fp[1] + 17, r: 3, class: 'pip' + (k < f.hp ? '' : ' off') });
      if (killed[f.id]) el('circle', { cx: fp[0], cy: fp[1], r: S * .9, class: 'ring' });
    });
    // You.
    var mp = px(st.me), g = el('g', { class: 'me-g' + (hop ? ' hop' : '') });
    el('circle', { cx: mp[0], cy: mp[1], r: S * .66, class: 'tok me' }, g);
    if (st.spear === -1) el('use', { href: '#i-spear', x: mp[0] - 8.5, y: mp[1] - 8.5, width: 17, height: 17, class: 'gl me' }, g);
    // The preview tag beside the picked tile.
    if (selT && pv) {
      var tp = px(selT.at);
      el('circle', { cx: tp[0], cy: tp[1], r: 5, class: 'dot' });
      var tw = pv.tag.length * 6.1 + 14, left = tp[0] + 10 + tw > w / 2 - 2;
      var tx = left ? tp[0] - 10 - tw : tp[0] + 10, ty = tp[1] - 27;
      if (ty < -hgt / 2 + 2) ty = tp[1] + 10;
      var tgG = el('g', { class: 'tag-g' });
      el('rect', { x: tx, y: ty, width: tw, height: 17, rx: 2, class: 'tagbox' + (pv.bad ? ' bad' : '') }, tgG);
      el('text', { x: tx + tw / 2, y: ty + 12, class: 'tagt' + (pv.bad ? ' bad' : '') }, tgG, pv.tag);
    }
    svg.setAttribute('aria-label', 'Floor ' + st.floor + '. ' + tg.length + ' tiles you can pick.');
    hop = false; fresh = false;
  }

  // ---- the play screen ----
  function heartsHtml() {
    var box = $('hearts');
    box.innerHTML = '';
    for (var i = 0; i < st.max; i++) {
      var s = document.createElementNS(NS, 'svg');
      if (i >= st.hp) s.setAttribute('class', 'off');
      var u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-heart'); s.appendChild(u);
      box.appendChild(s);
    }
    box.setAttribute('aria-label', st.hp + ' of ' + st.max + ' hearts');
  }
  function skillState() {
    var sk = [
      ['sk-leap', 'leap', st.cd.leap > 0 ? 'in ' + st.cd.leap + (st.cd.leap > 1 ? ' turns' : ' turn') : (T.leaps(st).length ? 'ready' : 'no room'), T.leaps(st).length > 0],
      ['sk-throw', 'throw', st.spear === -1 ? 'in hand' : st.spear === -2 ? 'lost' : 'pick it up', T.throws(st).length > 0],
      ['sk-bash', 'bash', st.cd.bash > 0 ? 'in ' + st.cd.bash + (st.cd.bash > 1 ? ' turns' : ' turn') : (T.bashes(st).length ? 'ready' : 'no foe near'), T.bashes(st).length > 0]
    ];
    sk.forEach(function (s) {
      var b = $(s[0]);
      b.querySelector('small').textContent = s[2];
      b.disabled = !s[3] || st.phase !== 'play' || busy;
      b.setAttribute('aria-pressed', mode === s[1] ? 'true' : 'false');
    });
  }
  function renderPlay(msg, spot) {
    $('p-floor').textContent = st.guide ? 'Guide' : 'Floor ' + st.floor + ' of ' + T.FLOORS;
    // The Daily tag; in the guide, when the run after it is the Daily.
    $('daily-tag').hidden = !(st.guide ? guideAfter && T.isDaily(guideAfter) : st.daily);
    $('p-code').textContent = st.guide ? 'Practice' : st.code;
    heartsHtml();
    var m = $('msg');
    if (msg != null) { m.textContent = msg; m.className = 'msg' + (spot ? ' spot' : ' ink'); }
    $('guidebar').hidden = !st.guide;
    if (st.guide) {
      $('g-step').textContent = 'Step ' + (st.guide.step + 1) + ' of ' + T.GUIDE.length;
      $('g-text').textContent = T.GUIDE[st.guide.step].text;
    }
    skillState();
    drawBoard();
  }
  function setMsg(text, spot) { var m = $('msg'); m.textContent = text; m.className = 'msg' + (spot ? ' spot' : ' ink'); }

  function tap(clientX, clientY) {
    if (!st || st.phase !== 'play' || busy) return;
    var pt = svg.createSVGPoint(); pt.x = clientX; pt.y = clientY;
    var m = svg.getScreenCTM();
    if (!m) return;
    var p = pt.matrixTransform(m.inverse());
    // Nearest target tile within one hex width (the hit area is wider than the hex).
    var best = null, bd = S * SQ;
    targets().forEach(function (t) {
      t.tiles.forEach(function (i) {
        var q = px(i), d = Math.hypot(q[0] - p.x, q[1] - p.y);
        if (d < bd) { bd = d; best = t; }
      });
    });
    if (best) {
      if (same(best.a, sel)) { go(best.a); return; }
      sel = best.a;
      var pv = describe(sel);
      setMsg(pv.msg, pv.bad);
      drawBoard();
      return;
    }
    // Not a target: say what the tile is.
    var near = -1, nd = S;
    for (var i = 0; i < T.N; i++) { var q = px(i), d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < nd) { nd = d; near = i; } }
    sel = null;
    if (near >= 0) setMsg(info(near), false);
    drawBoard();
  }
  function info(i) {
    var f = T.foeAt(st, i), b = T.bombAt(st, i), dz = T.danger(st);
    if (i === st.me) return 'You. ' + st.hp + ' of ' + st.max + ' hearts.';
    if (f) return T.KINDS[f.k].name + ': ' + T.KINDS[f.k].what + '.' + (f.sleep ? ' Asleep for now.' : f.stun ? ' It skips its next turn.' : '') + (f.k === 'boss' ? ' ' + f.hp + ' blows left.' : '');
    if (b) return 'A bomb. Fuse ' + b.fuse + '. It blows up the 7 tiles here.';
    if (st.pits.indexOf(i) >= 0) return 'A pit. Only Jump gets over it. A foe pushed in falls.';
    if (st.rocks.indexOf(i) >= 0) return 'A rock. It stops arrows and javelins.';
    if (i === st.stairs) return 'The stairs. Step on them to go down.';
    if (i === st.spear) return 'Your javelin. Walk over it to pick it up.';
    if (dz[i]) return 'Red: ending your step here gets you hit.';
    return 'Too far. You step 1 tile a turn.';
  }

  function go(a) {
    if (busy) return;
    tick();
    var before = st, r = T.act(st, a);
    st = r.st; sel = null; mode = 'move';
    hop = a.t === 'move' || a.t === 'leap'; fresh = true;
    var text = story(r.ev, before), hurt = st.hp < before.hp || r.ev.some(function (e) { return e.e === 'hit'; });
    effects(r.ev, before);
    save();
    if (st.phase === 'gift') { busy = true; renderPlay(text || 'Down the stairs.', false); setTimeout(function () { busy = false; showGift(); }, 450); return; }
    if (st.phase === 'guided') { busy = true; renderPlay('Guide done. Well played.', false); setTimeout(function () { busy = false; finishGuide(true); }, 900); return; }
    if (st.phase === 'over') { busy = true; renderPlay(text, !st.won); recordEnd(); setTimeout(function () { busy = false; showEnd(); }, st.won ? 600 : 900); return; }
    renderPlay(text || hint(), hurt);
  }
  function tilePoint(i) {
    var m = svg.getScreenCTM(), p = px(i), pt = svg.createSVGPoint();
    if (!m) return null;
    pt.x = p[0]; pt.y = p[1];
    var q = pt.matrixTransform(m);
    return { x: q.x, y: q.y };
  }
  function effects(ev, before) {
    if (!window.FX || !FX.on()) return;
    ev.forEach(function (e) {
      if (e.e === 'kill' || e.e === 'wound') FX.burst(tilePoint(e.at), e.e === 'kill' ? 12 : 6, 0.7);
      if (e.e === 'bomb') FX.burst(tilePoint(e.at), 16, 1);
    });
    if (st.hp < before.hp) { FX.badge($('hearts'), '\u2212' + (before.hp - st.hp), { place: 'over', ms: 900 }); FX.vibrate(20); }
    if (st.won) { FX.confetti(); FX.vibrate(30); }
  }

  // ---- gift ----
  var GIFT_ICON = { heart: 'heart', longleap: 'leap', quickleap: 'leap', shockleap: 'leap', homing: 'spear', farthrow: 'spear', quickbash: 'bash' };
  var picked = null;
  function showGift() {
    picked = null;
    var lf = st.lastFloor || {}, t = $('gift-title');
    t.textContent = 'Floor ' + lf.floor + ' cleared';
    var sm = h('small', null, lf.kills + (lf.kills === 1 ? ' foe' : ' foes') + ' \u00b7 ' + lf.steps + ' steps \u00b7 ' + (lf.hit ? 'hit' : 'no hits taken'));
    t.appendChild(sm);
    var box = $('picks');
    box.innerHTML = '';
    st.offer.forEach(function (g) {
      var G = T.GIFTS[g], b = h('button', 'pick');
      b.type = 'button'; b.setAttribute('data-g', g); b.setAttribute('aria-pressed', 'false');
      b.appendChild(h('span', 'kind', G.kind));
      b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-' + GIFT_ICON[g] + '"/></svg>');
      var d = h('div'); d.appendChild(h('b', null, g === 'heart' ? (['', '', '', '', 'Fifth', 'Sixth'][st.max] || 'Extra') + ' heart' : G.name));
      d.appendChild(h('span', null, g === 'heart' ? 'Max hearts ' + st.max + ' \u2192 ' + (st.max + 1) + '. Heal 1.' : G.text));
      b.appendChild(d);
      b.addEventListener('click', function () {
        picked = g;
        box.querySelectorAll('.pick').forEach(function (p) { var on = p === b; p.classList.toggle('on', on); p.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        $('take').disabled = false;
        $('take').textContent = 'Take ' + d.querySelector('b').textContent;
      });
      box.appendChild(b);
    });
    $('take').disabled = true;
    $('take').textContent = 'Pick a gift';
    $('heal').textContent = st.hp < st.max ? 'Heal 1' : 'Skip (hearts full)';
    show('gift');
  }
  function take(g) {
    st = T.takeGift(st, g);
    save();
    showDepth();
  }

  // ---- going down ----
  function showDepth() {
    var lbl = $('d-lbl'), sc = T.score(st);
    lbl.textContent = 'Run ';
    if (st.daily) lbl.appendChild(h('span', 'tag', 'Daily'));
    $('d-code').textContent = st.code;
    $('d-score').textContent = T.fmt(sc.total);
    var lad = $('ladder');
    lad.innerHTML = '';
    for (var f = 1; f <= T.FLOORS; f++) {
      var li = h('li'), next = f === st.floor + 1;
      if (f <= st.cleared) li.className = 'done';
      else if (next) li.className = 'now';
      if (f === T.FLOORS) li.className += ' boss';
      li.appendChild(h('span', null, 'Floor ' + f + (next ? ' \u00b7 next' : '')));
      li.appendChild(h('span', null, f <= st.cleared ? '+' + st.pts[f - 1] : next ? T.floorFoes(st.code, f).join(', ') : '?'));
      lad.appendChild(li);
    }
    $('d-hearts').textContent = st.hp + ' of ' + st.max + ' hearts';
    var rows = $('carry'), last = (st.taken || [])[(st.taken || []).length - 1];
    rows.innerHTML = '';
    function row(label, text, isNew) {
      var li = h('li'); li.appendChild(h('span', null, label));
      li.appendChild(h('span', isNew ? 'pencil' : 'muted', isNew ? 'new: ' + text : text)); rows.appendChild(li);
    }
    var g = function (x) { return st.gifts.indexOf(x) >= 0; };
    row('Javelin', 'toss ' + T.throwRange(st) + ' tiles' + (g('homing') ? ', comes back' : ', then pick it up'), last === 'homing' || last === 'farthrow');
    row(g('longleap') ? 'Long Jump' : 'Jump', 'jump ' + T.leapRange(st) + ', rests ' + T.leapCd(st) + ' turns' + (g('shockleap') ? ', shocks' : ''), /leap/.test(last || ''));
    row('Shove', 'push a foe 1 tile, rests ' + T.bashCd(st) + ' turns', last === 'quickbash');
    if (last === 'heart') row('Hearts', st.max + ' max', true);
    if (last === 'heal') row('Hearts', 'healed 1', true);
    var dn = $('down');
    dn.innerHTML = '';
    dn.appendChild(document.createTextNode('Go down to floor ' + (st.floor + 1) + ' '));
    dn.appendChild(h('span', 'sub', '\u2192'));
    show('depth');
  }

  // ---- run over ----
  function recordEnd() {
    if (st.recorded || st.guide) return;
    st.recorded = true;
    var sc = T.score(st), r = rec(), floor = T.reached(st);
    r.runs++;
    if (st.won) r.wins++;
    if (floor > r.deepest) r.deepest = floor;
    if (st.daily && !r.days[st.code]) r.days[st.code] = { floor: floor, score: sc.total, won: !!st.won };
    put(REC_KEY, r);
    Run.addResult('tile', st.code, { who: 'You', won: !!st.won, reached: floor, score: sc.total, time: Run.mmss(st.elapsed || 0) });
    save();
    if (window.Stats) {
      try {
        Stats.record('tile', { result: st.won ? 'win' : 'loss', score: sc.total, daily: st.daily, timeMs: st.won ? st.elapsed : 0, level: 'all',
          extra: { floors: st.cleared, kills: st.kills, daily: st.daily ? 1 : 0 } });
      } catch (e) { /* stats are a nicety */ }
    }
  }
  function showEnd() {
    var sc = T.score(st), t = $('e-title');
    t.textContent = st.won ? 'Run won' : 'Run over';
    t.appendChild(h('small', null, st.won ? 'You beat the Keeper' : (st.why === 'bombx' ? 'A bomb' : aName(st.why || 'foot')) + ' on floor ' + st.floor));
    var cr = $('e-code');
    cr.innerHTML = '';
    if (st.daily) { cr.appendChild(h('span', 'tag', 'Daily')); cr.appendChild(h('span', 'code', st.code)); cr.appendChild(h('span', 'muted', T.dayLabel(st.code))); }
    else { cr.appendChild(h('span', 'muted', 'Code')); cr.appendChild(h('span', 'code', st.code)); }
    $('e-score').textContent = T.fmt(sc.total);
    var rows = $('e-rows');
    rows.innerHTML = '';
    function row(a, b, muted) { var li = h('li'); li.appendChild(h('span', null, a)); li.appendChild(h('span', muted ? 'muted' : null, b)); rows.appendChild(li); }
    row('Floors cleared', sc.cleared + ' \u00d7 100 = ' + T.fmt(sc.cleared * 100));
    row('Foes beaten', sc.kills + ' \u00d7 30 = ' + T.fmt(sc.kills * 30));
    row('Floors with no hit', sc.noHit + ' \u00d7 50 = ' + T.fmt(sc.noHit * 50));
    row('Quick floors (under 25 steps)', sc.quick + ' \u00d7 40 = ' + T.fmt(sc.quick * 40));
    if (st.won) row('Keeper beaten', '300');
    row('Steps', String(st.steps), true);
    drawVersus();
    $('sharebox').textContent = T.shareText(st);
    show('end');
  }
  function drawVersus() {
    var body = $('versus'), rows = Run.sortRows(Run.results('tile', st.code));
    body.innerHTML = '';
    rows.forEach(function (x) {
      var tr = h('tr', x.who === 'You' ? 'me' : '');
      [x.who, x.won ? 'won' : String(x.reached), T.fmt(x.score), x.time || ''].forEach(function (v) { tr.appendChild(h('td', null, v)); });
      body.appendChild(tr);
    });
    if (!rows.some(function (x) { return x.who !== 'You'; })) {
      var tr = h('tr', 'none'), td = h('td', null, 'Paste a result to compare.'); td.colSpan = 4; tr.appendChild(td); body.appendChild(tr);
    }
  }
  function toast(t) {
    var e = $('toast'); e.textContent = t;
    clearTimeout(toast._t); toast._t = setTimeout(function () { e.textContent = ''; }, 2600);
  }
  function share() {
    var text = T.shareText(st);
    if (navigator.share) { navigator.share({ text: text }).catch(function () { copy(text); }); return; }
    copy(text);
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Copied. Send it to a friend.'); }, function () { selectShare(); });
    } else selectShare();
  }
  function selectShare() {
    var r = document.createRange(); r.selectNodeContents($('sharebox'));
    var s = getSelection(); s.removeAllRanges(); s.addRange(r);
    toast('Text selected. Copy it to share.');
  }
  function pasteOpen() { $('paste-in').value = ''; $('paste-err').textContent = ''; $('paste-ov').classList.add('show'); $('paste-in').focus(); }
  function pasteAdd() {
    var p = T.parseShare($('paste-in').value), err = $('paste-err');
    if (!p) { err.textContent = 'That is not a Tile Crawler result. It needs the "Code P-..." line and the points.'; return; }
    if (p.code !== st.code) { err.textContent = 'That result is for ' + p.code + '. Play that code, then paste it.'; return; }
    var n = Run.results('tile', st.code).filter(function (x) { return x.who !== 'You'; }).length + 1;
    var row = { who: 'Pasted ' + n, won: p.won, reached: p.floor, score: p.score, time: p.time };
    if (Run.hasResult('tile', st.code, row) || !Run.addResult('tile', st.code, row)) { err.textContent = 'That result is in the table already.'; return; }
    $('paste-ov').classList.remove('show');
    drawVersus();
    toast('Added.');
  }

  // ---- cover ----
  function showCover() {
    var s = load(KEY), c = $('continue');
    if (s && T.restore(s) && ['play', 'gift', 'depth'].indexOf(s.phase) >= 0) {
      c.hidden = false;
      $('continue-sub').textContent = 'Floor ' + s.floor + ' \u00b7 ' + s.code;
    } else c.hidden = true;
    $('new').classList.toggle('primary', c.hidden);
    var dc = T.dailyCode();
    $('daily-day').textContent = T.dayLabel(dc);
    $('daily-code').textContent = dc;
    var r = rec(), rows = $('runs'), today = r.days[dc];
    rows.innerHTML = '';
    var li = h('li'), l = h('span');
    l.appendChild(document.createTextNode('Today ')); l.appendChild(h('span', 'tag', 'Daily'));
    li.appendChild(l);
    li.appendChild(h('span', today ? 'pencil' : 'muted', today ? (today.won ? 'won' : 'floor ' + today.floor) + ' \u00b7 ' + T.fmt(today.score) : 'not played yet'));
    rows.appendChild(li);
    li = h('li'); li.appendChild(h('span', null, 'Deepest')); var b = h('span'); b.appendChild(h('b', null, r.deepest ? 'floor ' + r.deepest : '\u2013')); li.appendChild(b); rows.appendChild(li);
    li = h('li'); li.appendChild(h('span', null, 'Runs to the bottom')); li.appendChild(h('span', null, r.wins + ' of ' + r.runs)); rows.appendChild(li);
    $('code-err').textContent = '';
    st = null;
    show('cover');
  }
  function startRun(code) {
    if (!guideDone()) { startGuide(code); return; }
    st = T.newRun(code);
    mode = 'move'; sel = null; fresh = true;
    save();
    lastT = Date.now();
    show('play');
    renderPlay(hint(), false);
  }
  function resume() {
    var s = T.restore(load(KEY));
    if (!s) { showCover(); return; }
    st = s; mode = 'move'; sel = null;
    if (st.phase === 'gift') showGift();
    else if (st.phase === 'depth') showDepth();
    else if (st.phase === 'over') showEnd();
    else { lastT = Date.now(); show('play'); renderPlay(hint(), false); }
  }
  function startGuide(after) {
    guideAfter = after || 'cover';
    st = T.guideRun();
    mode = 'move'; sel = null; fresh = true;
    $('howto').open = false;
    show('play');
    renderPlay('Practice floor. Nothing here counts.', false);
  }
  function finishGuide() {
    put(GUIDE_KEY, 1);
    var after = guideAfter; guideAfter = null;
    if (after && after !== 'cover') startRun(after); else showCover();
  }

  // ---- pause ----
  function pause() {
    if (!st || st.phase !== 'play' || $('paused').classList.contains('show')) return;
    var rows = $('pz-rows');
    rows.innerHTML = '';
    [['Floor', st.guide ? 'Guide' : st.floor + ' of ' + T.FLOORS], ['Hearts', st.hp + ' of ' + st.max], ['Code', st.guide ? 'Practice' : st.code]].forEach(function (x) {
      var li = h('li'); li.appendChild(h('span', null, x[0])); li.appendChild(h('span', null, x[1])); rows.appendChild(li);
    });
    $('paused').classList.add('show');
    $('pause').setAttribute('aria-pressed', 'true');
    $('resume').focus();
  }
  function unpause() { lastT = Date.now(); $('paused').classList.remove('show'); $('pause').setAttribute('aria-pressed', 'false'); }

  // ---- cover art (Rough.js, a fixed seed) ----
  function coverArt() {
    if (!window.rough) return;
    var cv = $('art-cover'), rc = rough.svg(cv);
    var o = { stroke: 'currentColor', strokeWidth: 1.5, roughness: 1.1, seed: 5 };
    var cells = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [-1, -1], [0, -1], [1, -1], [2, -1]];
    cells.forEach(function (c, i) {
      var x = 150 + 26 * SQ * (c[0] + c[1] / 2), y = 90 + 39 * c[1], pts = [];
      for (var j = 0; j < 6; j++) { var a = Math.PI / 180 * (60 * j - 30); pts.push([x + 25 * Math.cos(a), y + 25 * Math.sin(a)]); }
      var opt = Object.assign({}, o, { seed: 10 + i });
      if (i === 3 || i === 7) Object.assign(opt, { fill: 'currentColor', fillStyle: 'hachure', hachureGap: 5, fillWeight: 0.7, hachureAngle: 45 });
      cv.appendChild(rc.polygon(pts, opt));
    });
    var sx = 150 + 26 * SQ * 1.5, sy = 90 - 39;
    cv.appendChild(rc.linearPath([[sx - 16, sy + 12], [sx - 8, sy + 12], [sx - 8, sy + 4], [sx, sy + 4], [sx, sy - 4], [sx + 8, sy - 4], [sx + 8, sy - 12], [sx + 16, sy - 12]], Object.assign({}, o, { strokeWidth: 2.4, seed: 40 })));
    var hx = 150 + 26 * SQ * -0.5, hy = 90 + 39;
    cv.appendChild(rc.circle(hx, hy, 30, Object.assign({}, o, { fill: 'var(--card)', fillStyle: 'solid', strokeWidth: 2.4, seed: 41 })));
    cv.appendChild(rc.line(hx - 9, hy + 9, hx + 10, hy - 10, Object.assign({}, o, { strokeWidth: 2, seed: 42 })));
    cv.querySelectorAll('[fill^="var("]').forEach(function (e) { e.style.fill = e.getAttribute('fill'); });
  }

  // ---- wiring ----
  function init() {
    coverArt();
    svg = $('map');
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('click', function (e) { tap(e.clientX, e.clientY); });
    // Keys: arrows pick the next / last target, Enter does it, Esc clears.
    svg.addEventListener('keydown', function (e) {
      if (!st || st.phase !== 'play' || busy) return;
      var tg = targets(), k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp') {
        e.preventDefault();
        if (!tg.length) return;
        var i = -1;
        tg.forEach(function (t, j) { if (same(t.a, sel)) i = j; });
        i = (i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : tg.length - 1)) % tg.length;
        sel = tg[i].a;
        var pv = describe(sel); setMsg(pv.msg, pv.bad); drawBoard();
      } else if (k === 'Enter' && sel) { e.preventDefault(); go(sel); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if ($('paste-ov').classList.contains('show')) { $('paste-ov').classList.remove('show'); return; }
        if ($('paused').classList.contains('show')) { unpause(); return; }
        if (st && st.phase === 'play' && (sel || mode !== 'move')) { sel = null; mode = 'move'; renderPlay(hint(), false); }
      }
      if ((e.key === 'p' || e.key === 'P') && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) {
        if ($('paused').classList.contains('show')) unpause(); else pause();
      }
    });
    [['sk-leap', 'leap'], ['sk-throw', 'throw'], ['sk-bash', 'bash']].forEach(function (s) {
      $(s[0]).addEventListener('click', function () {
        if (!st || st.phase !== 'play' || busy) return;
        mode = mode === s[1] ? 'move' : s[1];
        sel = null;
        renderPlay(hint(), false);
      });
    });
    $('continue').addEventListener('click', resume);
    $('new').addEventListener('click', function () { startRun(T.randomCode()); });
    $('daily').addEventListener('click', function () { startRun(T.dailyCode()); });
    function playCode() {
      var c = T.parseCode($('code-in').value);
      if (!c) { $('code-err').textContent = 'A code looks like P-30517 (or the Daily, P-' + T.dailyCode().slice(2) + ').'; return; }
      $('code-in').value = '';
      startRun(c);
    }
    $('play-code').addEventListener('click', playCode);
    $('code-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') playCode(); });
    $('g-skip').addEventListener('click', function () { finishGuide(); });
    $('guide-btn').addEventListener('click', function () { startGuide('cover'); });
    $('heal').addEventListener('click', function () { take(null); });
    $('take').addEventListener('click', function () { if (picked) take(picked); });
    $('down').addEventListener('click', function () {
      st = T.nextFloor(st); save(); mode = 'move'; sel = null; fresh = true; lastT = Date.now();
      show('play'); renderPlay(hint(), false);
    });
    $('share').addEventListener('click', share);
    $('paste').addEventListener('click', pasteOpen);
    $('paste-ok').addEventListener('click', pasteAdd);
    $('paste-x').addEventListener('click', function () { $('paste-ov').classList.remove('show'); });
    $('again').addEventListener('click', function () { startRun(st.code); });
    $('to-cover').addEventListener('click', showCover);
    $('pause').addEventListener('click', function () { if ($('paused').classList.contains('show')) unpause(); else pause(); });
    $('resume').addEventListener('click', unpause);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { tick(); save(); } else lastT = Date.now(); });
    document.addEventListener('og:exit', function () { tick(); save(); });
    showCover();
  }

  // For the browser test only.
  window.TileUI = {
    state: function () { return st; },
    load: function (s) { st = s; mode = 'move'; sel = null; save(); show('play'); renderPlay(hint(), false); },
    targets: function () { return targets().map(function (t) { return { a: t.a, at: t.at }; }); },
    tilePoint: function (i) { return tilePoint(i); },
    mode: function () { return mode; }
  };
  init();
})();
