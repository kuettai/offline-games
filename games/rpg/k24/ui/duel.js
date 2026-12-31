// Pip Knights24 screens (K6): the duel (K24UI.screens.duel { duel, back, bluffs, picks }). OWNER: K6-C roam.
// Port of rpg3-knights/battles/duel.html (owner passed, 15.15): Cut / Guard / Lunge, fixed tells, Grit pips both sides,
// Focus, Read and Heartwood Flash, the Duel Book, no dice. Rules are K1's (engine/duel.js): k24DuelStart, k24DuelTell,
// k24DuelRound, k24DuelRead / Flash / CanRead / CanFlash, k24DuelSave, k24DuelRetry. Bluffs (15.4) come from the
// settings switch (K24UI.set().bluffs), or bluffs=1|0 in the address for shots. picks=cut,guard plays exchanges at once.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var NAME = { cut: 'Cut', guard: 'Guard', lunge: 'Lunge' }, BEATS = { cut: 'lunge', guard: 'cut', lunge: 'guard' };

  // shortcut: stand-in duel data for ids K3 has not written yet (story/chN.js ships du_brask only tonight), from
  // DESIGN 6.3 and duel.html (Rook, ch2; his ch5 rematch bluffs with a wink). Served through a shadow D; drop when K3 fills them.
  var STAND = {
    du_rook: { foe: 'rook', grit: 5, tells: { lunge: 'Too slow, ferry boy.', cut: 'Watch my hands.', guard: 'Come on, then.' },
      script: ['lunge', 'cut', { say: 'guard', tic: true }, 'guard', { say: 'lunge', tic: true }, 'cut'], bluff: { from: 1, tic: 'wink' },
      rounds: 0, win: 'grit', hint: 'Rook always says "Come on, then." before he guards.', bluffHint: 'When Rook winks, his line lies: he plays the move it beats.' }
  };
  var DK = K24UI.duelKit = { STAND: STAND, NAME: NAME };
  var LOSES = { lunge: 'cut', cut: 'guard', guard: 'lunge' };   // LOSES[x] = the move that beats x
  // shortcut: K3 writes bluffs as bluff.at (exchange numbers, script = the true moves) but K1 reads { say, tic } script
  // steps, so with real data no tic would ever show. Until K1/K3 agree, a shadow copy turns each listed exchange into
  // { say: the line that lies, tic: true }; the true move stays the same. Drop once the engine reads bluff.at.
  DK.ticScript = function (Q) {
    var at = Q && Q.bluff && Q.bluff.at;
    if (!at || !at.length || (Q.script || []).some(function (x) { return x && x.tic; })) return null;
    return Q.script.map(function (m, i) { return at.indexOf(i + 1) >= 0 && typeof m === 'string' ? { say: LOSES[m], tic: true } : m; });
  };
  DK.dFor = function (D, id, bluffs) {
    var T = null;   // KI: the engine reads K3's bluff.at itself now (engine/duel.js step), so no shadow script
    if (T) { var SD = Object.create(D); SD.duels = Object.assign({}, D.duels); SD.duels[id] = Object.assign({}, D.duels[id], { script: T }); return { D: SD, stand: false, tics: true }; }
    if (D.duels[id] || !STAND[id]) return { D: D, stand: false };
    var PD = Object.create(D); PD.duels = Object.assign({}, D.duels); PD.duels[id] = STAND[id];
    return { D: PD, stand: true };
  };
  DK.foeId = function (D, id) { var Q = D.duels[id] || {}; return Q.who || Q.foe || Q.people || String(id).replace(/^du_/, '').replace(/\d+$/, ''); };
  // shortcut: a preview resolver ONLY for a stub k24DuelRound (a clash with no events). It reads the duel's script
  // and the triangle so a stub preview still plays to an end card; real engine results (ev filled) switch it off.
  DK.stub = function (r) { return !r || !r.ev || !r.ev.length; };
  DK.previewRound = function (D, s, move) {
    var Q = D.duels[s.id] || {}, P = Q.script && Q.script.length ? Q.script : ['guard'], p = P[(s.ex - 1) % P.length];
    var foe = typeof p === 'string' ? p : (p.say || p.pose), win = move === foe ? 'clash' : BEATS[move] === foe ? 'me' : 'foe', dmg = win === 'me' ? (move === 'lunge' ? 2 : 1) : win === 'foe' ? (foe === 'lunge' ? 2 : 1) : 0;
    if (win === 'me') s.grit.foe = Math.max(0, s.grit.foe - dmg); if (win === 'foe') s.grit.me = Math.max(0, s.grit.me - dmg);
    if (win !== 'foe') s.focus = Math.min(3, (s.focus || 0) + 1);
    s.ex = (s.ex || 1) + 1; s.round = (s.round || 0) + 1;
    if (s.grit.foe <= 0) s.over = 'win'; else if (s.grit.me <= 0) s.over = 'lose';
    var ev = [{ t: 'clash', mine: move, foe: foe, win: win, dmg: dmg }]; if (s.over) ev.push({ t: 'over', over: s.over, hint: '' });
    return { foeMove: foe, win: win, dmg: dmg, ev: ev, preview: true };
  };
  // The hint line under the tell (pure; T = k24DuelTell result).
  DK.hint = function (T, s) {
    if (T.read) return { tag: 'Read', text: 'Next move: ' + NAME[T.read] + '.' };
    if (T.tic && s.book && s.book.tic) return { tag: 'Book', text: 'Tic (' + (T.ticName || 'tic') + '): the line lies. The real move is the one it beats.' };
    if (T.tic) return { tag: 'Tic', text: (T.ticName || 'a tic') + '. Is that line true?' };
    if (T.known) return { tag: 'Book', text: 'This line meant ' + NAME[T.known] + '.' };
    return { tag: '', text: 'New line. Learn what it means.' };
  };
  DK.bookCount = function (s) { return Object.keys(s.book || {}).filter(function (k) { return k !== 'tic'; }).length; };

  // ---------------- the screen (browser only) ----------------
  var V = null;
  function $(sel) { return V.host.querySelector(sel); }
  function token(id, tic) {
    var f = K24UI.face && K24UI.face(id, 56, { tic: tic });
    if (typeof f === 'string' && f) return K24UI.h('span', { class: 'k24d-face', 'aria-hidden': 'true', html: f });
    if (f && f.nodeType) return f;
    var n = K24UI.who(id) || id, hue = { aled: '#3f6b45', brask: '#8e2a20', rook: '#5a4a3a' }[id] || '#4b6b8c';
    return K24UI.h('span', { class: 'k24d-tok' + (tic ? ' tic' : ''), 'aria-hidden': 'true', style: '--tok:' + hue, text: n.replace(/^(Sgt\.|Captain|Warden|Marshal|Sir|The)\s+/, '').charAt(0) });
  }
  function pips(el, n, max, who) {
    while (el.children.length !== max) { if (el.children.length < max) el.appendChild(root.document.createElement('u')); else el.removeChild(el.lastChild); }
    for (var i = 0; i < max; i++) el.children[i].classList.toggle('off', i >= n);
    el.setAttribute('aria-label', who + ' Grit ' + n + ' of ' + max);
    var num = el.parentNode && el.parentNode.querySelector('.k24d-gn'); if (num) num.textContent = 'Grit ' + n + ' / ' + max;   // KI fix round 1
  }
  function hud() {
    var s = V.s, T = RPG.k24DuelTell(V.D, s), hn = DK.hint(T, s);
    V.tell = T;
    pips($('.k24d-grit.me'), V.anim ? V.anim.before.me : s.grit.me, s.max.me, 'Aled');
    pips($('.k24d-grit.foe'), V.anim ? V.anim.before.foe : s.grit.foe, s.max.foe, V.foeName);
    var fp = $('.k24d-focus').children; for (var i = 0; i < fp.length; i++) fp[i].className = i < s.focus ? 'on' : '';
    $('.k24d-focus').setAttribute('aria-label', 'Focus ' + s.focus + ' of 3');
    $('.k24d-ex').textContent = 'Exchange ' + s.ex;
    $('.k24d-book').textContent = 'Book ' + DK.bookCount(s) + (s.book && s.book.tic ? ' + tic' : '');
    var say = $('.k24d-say'); say.classList.toggle('tic', !!T.tic);
    var tk = say.querySelector('.k24d-tok, .k24d-face'); tk.parentNode.replaceChild(token(V.foe, T.tic), tk);
    $('.k24d-line').textContent = s.over ? '...' : T.line ? '\u201c' + T.line + '\u201d' : T.pose ? '(' + T.pose + ')' : '\u2026';
    var hl = $('.k24d-hint'); hl.textContent = ''; if (!s.over) { if (hn.tag) hl.appendChild(K24UI.h('span', { class: 'k24d-mk' + (hn.tag === 'Tic' ? ' wk' : hn.tag === 'Read' ? ' rd' : ''), text: hn.tag })); hl.appendChild(root.document.createTextNode(hn.text)); }
    var busy = !!V.anim || !!s.over;
    V.host.querySelectorAll('.k24d-mv').forEach(function (b) { b.disabled = busy; });
    $('.k24d-read').disabled = busy || !(RPG.k24DuelCanRead && RPG.k24DuelCanRead(s));
    $('.k24d-flash').disabled = busy || !(RPG.k24DuelCanFlash && RPG.k24DuelCanFlash(s));
    $('.k24d-flash').classList.toggle('on', !!s.flash);
    $('.k24d-flashon').hidden = !s.flash;
  }
  function choose(m, instant) {
    var s = V.s; if (V.anim || s.over) return;
    var before = { me: s.grit.me, foe: s.grit.foe }, D = V.D, r = RPG.k24DuelRound(D, s, m);
    if (DK.stub(r)) r = DK.previewRound(D, s, m);
    var c = r.ev.filter(function (e) { return e.t === 'clash'; })[0] || { mine: m, foe: r.foeMove, win: r.win, dmg: r.dmg };
    var tl = r.ev.filter(function (e) { return e.t === 'tell'; })[0] || {}, ov = r.ev.filter(function (e) { return e.t === 'over'; })[0];
    var ev = { mine: m, foe: c.foe, win: c.win, dmg: c.dmg, flash: r.ev.some(function (e) { return e.t === 'flash'; }), line: tl.line || V.tell.line || V.tell.pose || '', tic: !!tl.tic, learned: !!tl.learned, hint: ov && ov.hint };
    if (RPG.k24DuelSave) RPG.k24DuelSave(K24UI.st, s);   // the Duel Book: K1 writes each line's true move into st.duelBook[id]
    else { var bk = (K24UI.st.duelBook = K24UI.st.duelBook || {}); (bk[s.id] = bk[s.id] || {})[ev.line] = m; }
    K24UI.save();
    V.anim = { ev: ev, t: 0, before: before, hitDone: false };
    var pk = $('.k24d-mv[data-m="' + m + '"]'); if (pk) pk.classList.add('pick');
    $('.k24d-banner').hidden = true; $('.k24d-skip').hidden = !!(instant || K24UI.calm());
    hud();
    if (instant || K24UI.calm()) { V.anim.t = K24UI.duelArt.DUR; finish(); } else kick();
  }
  function finish() {
    var a = V.anim, ev = a.ev; V.anim = null; $('.k24d-skip').hidden = true;
    var b = $('.k24d-banner'); b.hidden = false;
    b.className = 'k24d-banner ' + (ev.win === 'me' ? (ev.flash ? 'gold' : 'win') : ev.win === 'foe' ? 'lose' : 'clash');
    b.textContent = ev.win === 'me' ? (ev.flash ? 'Heartwood Flash!' : 'You read the tell!') : ev.win === 'foe' ? 'Your move was read' : 'Clash! +1 Focus';
    var msg = (ev.line ? '\u201c' + ev.line + '\u201d' + (ev.tic ? ' + a tic' : '') + ' meant ' + NAME[ev.foe] + '. ' : V.foeName + ' played ' + NAME[ev.foe] + '. ') +
      (ev.win === 'me' ? NAME[ev.mine] + ' beats ' + NAME[ev.foe] + ': ' + V.foeName + ' -' + ev.dmg + ' Grit.' : ev.win === 'foe' ? NAME[ev.foe] + ' beats ' + NAME[ev.mine] + ': you -' + ev.dmg + ' Grit.' : 'Same move: no hits, +1 Focus.') +
      (ev.learned ? ' Written in the Duel Book.' : '');
    $('.k24d-log').textContent = msg;
    V.host.querySelectorAll('.k24d-mv.pick').forEach(function (x) { x.classList.remove('pick'); });
    hud();
    if (V.s.over) endCard(ev.hint);
    kick();
  }
  function endCard(hint) {
    var s = V.s, h = K24UI.h, win = s.over === 'win', end = $('.k24d-end');
    end.textContent = ''; end.hidden = false;
    end.appendChild(h('h2', { text: win ? V.foeName + ' yields' : 'Aled yields' }));
    if (hint && typeof hint === 'object') hint = (hint.who ? K24UI.who(hint.who) + ': ' : '') + (hint.text || '');
    end.appendChild(h('p', { text: win ? 'You read every tell you needed. The Duel Book keeps them.' : hint ? hint : 'No game over: try again at full Grit. Your Duel Book keeps what you learned.' }));
    var row = h('div', { class: 'k24d-endrow' });
    if (win) row.appendChild(K24UI.btn('Continue', function () { leave('win'); }, 'k24-go'));
    else {
      row.appendChild(K24UI.btn('Try again (full Grit)', function () {
        V.s = RPG.k24DuelRetry ? RPG.k24DuelRetry(V.D, K24UI.st, s) : RPG.k24DuelStart(V.D, K24UI.st, s.id, { bluffs: V.bluffs });
        K24UI.save(); end.hidden = true; $('.k24d-banner').hidden = true; $('.k24d-log').textContent = ''; hud(); kick();
      }, 'k24-go'));
      row.appendChild(K24UI.btn('Back', function () { leave('lose'); }, 'k24-ghost'));
    }
    end.appendChild(row);
    var f = end.querySelector('button'); if (f) f.focus();
  }
  function leave(result) {
    var b = V.back || { screen: 'board', args: {} };
    if (typeof b === 'string') b = { screen: b, args: {} };
    K24UI.go(b.screen, Object.assign({}, b.args, { result: result, duel: V.s.id }));
  }
  function skip() { if (!V.anim) return; if (!V.anim.hitDone) V.fx.push.apply(V.fx, K24UI.duelArt.clashFx(V.anim.ev, V.W, V.H, V.H - 30)); V.fx.length = 0; V.anim.t = K24UI.duelArt.DUR; finish(); }

  // canvas: one frame loop, runs while something moves (anim, fx, the first idle seconds), then sleeps.
  function size() { var w = V.stage.clientWidth || 340; V.W = w; V.H = Math.round(Math.max(170, Math.min(220, w * 0.55))); var dpr = Math.min(2, root.devicePixelRatio || 1); V.dpr = dpr; V.cv.width = Math.round(w * dpr); V.cv.height = Math.round(V.H * dpr); V.cv.style.height = V.H + 'px'; }
  function draw(T) {
    var A = K24UI.duelArt, g = V.g, W = V.W, H = V.H, ground = H - 30, calm = K24UI.calm();
    g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    A.backdrop(g, W, H, ground);
    var gap = W * 0.44, hx = W * 0.5 - gap / 2, rx = W * 0.5 + gap / 2, sc = Math.min(1.05, W / 340);
    var hp = { dx: 0, pose: { arm: -0.9 } }, rp = { dx: 0, pose: { arm: -0.9 } };
    if (V.anim) { hp = A.poseAt(0, V.anim.ev, V.anim.t); rp = A.poseAt(1, V.anim.ev, V.anim.t); }
    if (V.s.over && !V.anim) { (V.s.over === 'win' ? rp : hp).pose.hurt = 0.5; }
    A.fighter(g, hx + hp.dx * gap * 0.5, ground, 1, A.LOOK.hero, hp.pose, T, calm, sc);
    var fl = Object.assign({}, A.LOOK.foe, { tic: !V.anim && !V.s.over && V.tell && V.tell.tic, knives: V.foe === 'rook' });
    A.fighter(g, rx - rp.dx * gap * 0.5, ground, -1, fl, rp.pose, T, calm, sc);
    A.drawFx(g, V.fx);
  }
  function kick() { if (!V || V.raf) return; V.last = 0; V.idle = 0; V.raf = root.requestAnimationFrame(frame); }
  function frame(now) {
    if (!V) return;
    var dt = V.last ? Math.min(0.05, (now - V.last) / 1000) : 0; V.last = now; V.T += dt; V.idle += dt;
    var A = K24UI.duelArt, moving = false;
    if (V.anim) {
      V.anim.t += dt;
      if (!V.anim.hitDone && V.anim.t >= A.HIT) { V.anim.hitDone = true; if (!K24UI.calm()) V.fx.push.apply(V.fx, A.clashFx(V.anim.ev, V.W, V.H, V.H - 30)); V.anim.before = { me: V.s.grit.me, foe: V.s.grit.foe }; hud(); }
      if (V.anim.t >= A.DUR) finish(); else moving = true;
    }
    moving = A.ageFx(V.fx, dt) || moving;
    draw(V.T);
    if (moving || (!K24UI.calm() && V.idle < 6)) V.raf = root.requestAnimationFrame(frame); else V.raf = 0;
  }

  var ICON = { cut: '<path d="M4 20 20 4" stroke="#3b2617" stroke-width="4" stroke-linecap="round"/><path d="M4 20 20 4" stroke="#dfe5ea" stroke-width="1.8" stroke-linecap="round"/><path d="M3 15 9 21" stroke="#3b2617" stroke-width="2.4"/>',
    guard: '<path d="M5 4H19V12Q19 19 12 22Q5 19 5 12Z" fill="#3f6b45" stroke="#3b2617" stroke-width="2"/><circle cx="12" cy="11" r="3" fill="#d8a43a" stroke="#3b2617" stroke-width="1.4"/>',
    lunge: '<path d="M2 12H18" stroke="#3b2617" stroke-width="4" stroke-linecap="round"/><path d="M2 12H18" stroke="#dfe5ea" stroke-width="1.8"/><path d="M17 7 23 12 17 17Z" fill="#b8392c" stroke="#3b2617" stroke-width="1.6"/>' };
  K24UI.screens.duel = {
    open: function (host, args) {
      var bluffs = args.bluffs != null && args.bluffs !== '' ? args.bluffs === '1' || args.bluffs === true : !!K24UI.set().bluffs;
      var h = K24UI.h, id = args.duel || 'du_brask', got = DK.dFor(K24UI.D(), id, bluffs), D = got.D, st = K24UI.st;
      V = { host: host, D: D, id: id, stand: got.stand, back: args.back, bluffs: bluffs, fx: [], T: 0, raf: 0, anim: null };
      V.s = RPG.k24DuelStart(D, st, id, { bluffs: bluffs });
      V.foe = DK.foeId(D, id); V.foeName = K24UI.who(V.foe);
      host.classList.add('k24d');
      K24UI.top(host, 'Duel: ' + V.foeName, function () { leave('left'); }, h('span', { class: 'k24d-book', 'aria-label': 'Lines in your Duel Book' }));
      host.appendChild(h('div', { class: 'k24d-sub' }, [h('span', { class: 'k24d-ex' }), h('span', { text: ' · Bluffs ' + (bluffs ? 'on' : 'off') }), got.stand ? h('span', { class: 'k24b-chip pv', text: 'Stand-in duel' }) : null]));
      host.appendChild(h('section', { class: 'k24-card k24d-hud' }, [
        h('div', { class: 'k24d-side' }, [token('aled'), h('div', { class: 'k24d-who' }, [h('b', { text: 'Aled' }), h('div', { class: 'k24d-grit me' }), h('div', { class: 'k24d-sm k24d-gn', 'aria-hidden': 'true' }),
          h('div', { class: 'k24d-sm' }, ['Focus ', h('span', { class: 'k24d-focus' }, [h('u'), h('u'), h('u')]), h('span', { class: 'k24d-flashon', text: ' Flash ready', hidden: true })])])]),
        h('div', { class: 'k24d-vs', text: 'VS' }),
        h('div', { class: 'k24d-side foe' }, [h('div', { class: 'k24d-who' }, [h('b', { text: V.foeName }), h('div', { class: 'k24d-grit foe' }), h('div', { class: 'k24d-sm k24d-gn', 'aria-hidden': 'true' })]), token(V.foe)])]));
      V.stage = h('div', { class: 'k24d-stage', on: { click: skip } }, [h('canvas', { 'aria-hidden': 'true' }), h('div', { class: 'k24d-skip', text: 'Tap to skip', hidden: true }), h('div', { class: 'k24d-banner', hidden: true })]);
      host.appendChild(V.stage);
      host.appendChild(h('div', { class: 'k24-card k24d-say' }, [token(V.foe), h('p', {}, [h('span', { class: 'k24d-sayw', text: V.foeName }), h('q', { class: 'k24d-line' }), h('em', { class: 'k24d-hint' })])]));
      host.appendChild(h('div', { class: 'k24d-tri', 'aria-label': 'Cut beats Lunge, Lunge beats Guard, Guard beats Cut' }, [h('span', { text: 'Cut \u203a Lunge' }), h('span', { text: 'Lunge \u203a Guard' }), h('span', { text: 'Guard \u203a Cut' })]));
      host.appendChild(h('div', { class: 'k24d-moves', role: 'group', 'aria-label': 'Your move' }, ['cut', 'guard', 'lunge'].map(function (m) {
        return h('button', { type: 'button', class: 'k24d-mv', 'data-m': m, on: { click: function () { choose(m); } } }, [h('span', { class: 'k24d-ic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="26" height="26">' + ICON[m] + '</svg>' }),
          h('b', { text: NAME[m] }), h('small', { text: 'beats ' + NAME[BEATS[m]] + ' \u00b7 ' + (m === 'lunge' ? 2 : 1) })]);
      })));
      host.appendChild(h('div', { class: 'k24d-skills' }, [
        K24UI.btn('Read \u00b7 2 Focus', function () { if (RPG.k24DuelRead && RPG.k24DuelRead(V.s)) { hud(); $('.k24d-log').textContent = 'Read: the next move shows plainly.'; } }, 'k24d-read'),
        K24UI.btn('Heartwood Flash \u00b7 3', function () { if (RPG.k24DuelFlash && RPG.k24DuelFlash(V.s)) { hud(); $('.k24d-log').textContent = 'Heartwood Flash: your next win hits +1.'; } }, 'k24d-flash')]));
      host.appendChild(h('p', { class: 'k24d-log', 'aria-live': 'polite' }));
      host.appendChild(h('div', { class: 'k24-card k24d-end', hidden: true }));
      V.cv = V.stage.querySelector('canvas'); V.g = V.cv.getContext('2d');
      size(); V.onResize = function () { size(); kick(); }; root.addEventListener('resize', V.onResize);
      V.onKey = function (e) { if (e.key === 'Escape' && V.anim) skip(); }; root.document.addEventListener('keydown', V.onKey);
      hud(); draw(0); kick();
      if (args.picks) String(args.picks).split(',').forEach(function (m) { if (NAME[m]) choose(m, true); });
    },
    close: function () { if (!V) return; if (V.raf) root.cancelAnimationFrame(V.raf); root.removeEventListener('resize', V.onResize); root.document.removeEventListener('keydown', V.onKey); V = null; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
