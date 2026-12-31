// Pip Knights24 screens (K6): cut-scene hookup (K24UI.screens.cut { scene, then, t, talk }). OWNER: K6-C roam.
// rpg-cutscenes skill: DOM layers of our own SVG moved by CSS transforms, played by the shared RPGCut player
// (games/rpg/ui/cut-player.js, read-only). A scene plays its cut first (D.scenes[id].cut, or a preview cut in K24UI.CUTS
// keyed by scene id), then its say steps as talk boxes, then its set steps, then goes to `then`.
// Settings: K24UI.set().cuts false = no cut and no talk, straight to `then` (set steps still apply).
// Reduced motion (K24UI.calm()): the cut shows its stills, tap steps through them.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;

  // ---- preview cut: ch1_open, "the seed in the mud" (paper theatre, style 'stop', 7.2 s) ----
  // Shot list: S1 0-2.5 Aled walks in on the lit cloth from the left (hops on threes), stops. Still 1.5.
  //            S2 2.5-4.6 he kneels; a seed of cut gold paper rises out of the mud on its rod. Still 3.9.
  //            S3 4.6-7.2 the seed glows (two drawings, uneven gaps), the one line. Still 6.4. Out: ink.
  // Palette: Oak and Banner walnut #3b2617, curtain red #b8392c, cloth cream #f6e7c4, lamp wheat #d8a43a, mud #6b5238; accent gold #f2c14e.
  var P = { ink: '#3b2617', red: '#b8392c', redD: '#8e2a20', cloth: '#f6e7c4', cloth2: '#efd9a8', wheat: '#d8a43a', mud: '#6b5238', gold: '#f2c14e' };
  function svg(w, h, body) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>'; }
  var ART = { cut: {
    ptStage: function (v) {   // curtains, the lit cloth screen, a lamp glow (variant b: the lamp flickers)
      var glow = v === 'b' ? 0.18 : 0.28;
      return svg(390, 693, '<rect width="390" height="693" fill="' + P.ink + '"/>' +
        '<rect x="28" y="70" width="334" height="470" rx="6" fill="' + P.cloth + '"/>' +
        '<ellipse cx="195" cy="300" rx="190" ry="230" fill="' + P.wheat + '" opacity="' + glow + '"/>' +
        '<rect x="28" y="70" width="334" height="470" rx="6" fill="none" stroke="' + P.ink + '" stroke-width="6"/>' +
        '<path d="M0 0H120Q80 200 104 560H0Z" fill="' + P.red + '" stroke="' + P.ink + '" stroke-width="4"/><path d="M390 0H270Q310 200 286 560H390Z" fill="' + P.red + '" stroke="' + P.ink + '" stroke-width="4"/>' +
        '<path d="M30 0V540M60 0Q50 300 64 560M330 0Q340 300 326 560M360 0V540" stroke="' + P.redD + '" stroke-width="3" fill="none"/>' +
        '<path d="M0 0H390V60Q195 96 0 60Z" fill="' + P.redD + '" stroke="' + P.ink + '" stroke-width="4"/>');
    },
    ptMud: function () {   // the mud bank and reeds, a silhouette
      var reeds = '';
      for (var i = 0; i < 14; i++) { var x = 10 + i * 27 + (i % 3) * 5, h = 40 + (i * 37 % 30); reeds += '<path d="M' + x + ' 60Q' + (x + 4) + ' ' + (60 - h / 2) + ' ' + (x + (i % 2 ? 8 : -6)) + ' ' + (60 - h) + '" stroke="#000" stroke-width="4" fill="none"/>'; }
      return svg(390, 120, reeds + '<path d="M0 60Q90 40 180 58Q280 76 390 52V120H0Z" fill="#000"/>');
    },
    ptAled: function (v) {   // Aled on his rod: standing, or kneeling (variant k)
      var body = v === 'k' ?
        '<circle cx="50" cy="64" r="13"/><path d="M38 60H62V56H38Z"/><path d="M40 78H62L66 104H84V114H40Z"/><path d="M56 84 78 96 74 102 52 92Z"/>' :
        '<circle cx="50" cy="26" r="13"/><path d="M38 22H62V18H38Z"/><path d="M38 40H62L64 84H36Z"/><path d="M40 84H48L46 120H38ZM52 84H60L64 120H56Z"/><path d="M62 44 76 70 70 72 58 50Z"/><path d="M22 34 38 42 36 80 16 74Z"/>';
      return svg(100, 170, '<g fill="#000">' + body + '</g><rect x="48" y="118" width="4" height="52" fill="#000"/>');
    },
    ptSeed: function (v) {   // cut gold paper, not a silhouette; variant g = the bright glow drawing
      var r = v === 'g' ? 26 : 16;
      return svg(80, 300, '<circle cx="40" cy="40" r="' + (r + 12) + '" fill="' + P.gold + '" opacity=".35"/>' +
        '<path d="M40 22Q56 40 40 58Q24 40 40 22Z" fill="' + P.gold + '" stroke="' + P.ink + '" stroke-width="3"/><path d="M40 30V52" stroke="' + P.ink + '" stroke-width="2"/>' +
        '<rect x="38" y="58" width="4" height="242" fill="#000"/>');
    },
    ptBoard: function () { return svg(390, 160, '<rect y="10" width="390" height="150" fill="' + P.mud + '" stroke="' + P.ink + '" stroke-width="5"/><path d="M0 10H390" stroke="' + P.wheat + '" stroke-width="3"/>'); }
  } };
  var bob = function (x0, x1, t0, t1, step, up) { var k = [], n = Math.round((t1 - t0) / step); for (var i = 0; i <= n; i++) k.push([t0 + i * step, { x: x0 + (x1 - x0) * i / n, y: i % 2 ? -up : 0 }]); return k; };
  var CUTS = K24UI.CUTS = K24UI.CUTS || {};
  CUTS.ch1_open = { id: 'ch1_open', style: 'stop', w: 390, h: 693, len: 7.2, out: 0.4, stills: [1.5, 3.9, 6.4], label: 'Paper theatre: Aled walks the mud bank, kneels, and a seed of light rises from the mud.',
    cam: [[0, 195, 346.5, 1]],
    layers: [
      { id: 'stage', flat: 1, art: 'cut.ptStage', screen: 1, x: 0, y: 0, w: 390, h: 693, keys: [[0, {}], [0.375, { art: 'cut.ptStage:b' }], [0.75, { art: 'cut.ptStage' }], [3.6, { art: 'cut.ptStage:b' }], [3.75, { art: 'cut.ptStage' }]] },
      { id: 'seed', art: 'cut.ptSeed', screen: 1, x: 205, y: 470, w: 80, h: 300, keys: [[0, { o: 0 }], [2.75, { o: 1, y: 0 }], [3.0, { y: -24 }], [3.25, { y: -48 }], [3.5, { y: -72 }], [3.75, { y: -90 }], [4.6, { art: 'cut.ptSeed:g' }], [5.0, { art: 'cut.ptSeed' }], [5.25, { art: 'cut.ptSeed:g' }], [6.0, { sx: 1.15, sy: 1.15 }]] },
      { id: 'mud', cls: 'sil', art: 'cut.ptMud', screen: 1, x: 0, y: 420, w: 390, h: 120 },
      { id: 'aled', cls: 'sil', art: 'cut.ptAled', screen: 1, x: -60, y: 300, w: 100, h: 170, ox: 50, oy: 170,
        keys: bob(-60, 120, 0, 2.25, 0.375, 7).concat([[2.5, { art: 'cut.ptAled:k', y: 6 }], [5.4, { r: -3 }], [6.0, { r: 0 }]]) },
      { id: 'board', flat: 1, art: 'cut.ptBoard', screen: 1, x: 0, y: 533, w: 390, h: 160 }
    ],
    say: [{ at: 0.6, until: 2.4, text: 'Low Ferry. Rain all week.' }, { at: 4.9, name: 'Aled', col: '#d8a43a', text: 'A seed... glowing in the mud?' }] };

  // ---- pure helpers ----
  var C = K24UI.cutKit = { ART: ART };
  C.cutFor = function (D, sid) { var S = D.scenes && D.scenes[sid]; var id = (S && S.cut) || sid; return CUTS[id] || null; };
  C.talk = function (D, sid) { var S = D.scenes && D.scenes[sid]; return ((S && S.steps) || []).filter(function (x) { return x.say || x.text; }); };
  // shortcut: set steps apply here until K3 adds a scene-step runner (RPG.k24SceneEnd, if it lands, wins).
  C.finish = function (D, st, sid) {
    if (RPG.k24SceneEnd) return RPG.k24SceneEnd(D, st, sid);
    var S = D.scenes && D.scenes[sid];
    ((S && S.steps) || []).forEach(function (x) { if (x.set) st.flags[x.set] = true; });
    st.cuts = st.cuts || {}; st.cuts[sid] = true;
  };
  C.speaker = function (x) { return x.say && x.say !== 'say' && x.say !== 'narrator' ? K24UI.who(x.say) : ''; };

  // ---- the screen ----
  var V = null;
  // Where a scene goes next: its gives.then (K3: scene | duel | boss | fight | board), else the caller's `then`.
  C.next = function (D, sid, then, has) {
    var S = D.scenes && D.scenes[sid], g = S && S.gives && S.gives.then;
    then = then || { screen: 'board', args: {} }; if (typeof then === 'string') then = { screen: then, args: {} };
    if (g && g.scene && D.scenes[g.scene]) return { screen: 'cut', args: { scene: g.scene, then: then } };
    if (g && g.duel && has('duel')) return { screen: 'duel', args: { duel: g.duel, back: then } };
    if (g && (g.boss || g.fight) && has('fight5')) return { screen: 'fight5', args: { group: g.group || g.fight || (D.bosses && D.bosses[g.boss] && D.bosses[g.boss].group), boss: g.boss, back: then } };
    if (g && g.board) return { screen: 'board', args: { board: g.board } };
    var fl = g && K24UI.flow ? K24UI.flow.sceneNext(D, K24UI.st, g, then) : null;   // KI join: battle, choice, split, ending
    return fl || then;
  };
  function done() {
    if (!V) return;
    var nx = C.next(V.D, V.sid, V.then, K24UI.has);
    C.finish(V.D, K24UI.st, V.sid);
    if (V.join && K24UI.flow) K24UI.flow.join(V.D, K24UI.st, V.join);   // KI join: a recruit scene seats its recruit
    if (K24UI.flow) K24UI.flow.sync(V.D, K24UI.st);
    K24UI.save();
    K24UI.go(nx.screen, nx.args || {});
  }
  function stopPlayer() { if (V && V.P) { V.P.stop(); V.P = null; } }
  function playCut(S, t) {
    var h = K24UI.h, host = V.host, calm = K24UI.calm();
    var wrap = h('div', { class: 'k24c-wrap' }), stage = h('div', { class: 'k24c-stage' + (S.style === 'stop' ? ' stop' : ''), role: 'img', 'aria-label': S.label || 'Cut-scene' });
    var pill = h('button', { type: 'button', class: 'k24c-skip', text: calm ? 'Next' : 'Skip' }), line = h('p', { class: 'sr-only', 'aria-live': 'polite', text: S.label || '' });
    wrap.appendChild(stage); host.appendChild(wrap); host.appendChild(pill); host.appendChild(line);
    var fit = function () { var s = Math.min(1, (Math.min(root.innerWidth, 440) - 20) / 390, (root.innerHeight - 70) / 693); stage.style.transform = 'scale(' + s + ')'; wrap.style.height = Math.round(693 * s) + 'px'; wrap.style.width = Math.round(390 * s) + 'px'; };
    fit(); V.onResize = fit; root.addEventListener('resize', fit);
    if (S.style === 'stop' && root.RPGCut.grain) stage.style.setProperty('--grainimg', root.RPGCut.grain(root.document));
    var prev = root.RPGCut.artRoot; root.RPGCut.artRoot = ART; V.prevArt = prev;
    var next = function () { stopPlayer(); root.RPGCut.artRoot = V.prevArt; root.removeEventListener('resize', fit); talk(0); };
    V.P = root.RPGCut.play(stage, S, { style: S.style || 'anime', onEnd: function () { root.setTimeout(next, calm ? 0 : 350); } });
    var inn = stage.querySelector('.cs-in'); if (inn) stage.insertBefore(inn, stage.firstChild);
    if (t != null && t !== '') { V.P.render(+t, calm); return; }   // a fixed frame for shots
    V.P.start(calm);
    var tap = function () { if (V && V.P && V.P.tap(K24UI.calm()) === false) next(); };
    stage.addEventListener('click', tap); pill.addEventListener('click', function () { if (K24UI.calm()) tap(); else next(); });
    V.onKey = function (e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
    root.document.addEventListener('keydown', V.onKey);
  }
  function face(id) {
    var f = K24UI.face && K24UI.face(id, 48);
    if (typeof f === 'string' && f) return K24UI.h('span', { class: 'k24c-face', 'aria-hidden': 'true', html: f });
    if (f && f.nodeType) return f;
    var n = K24UI.who(id) || '?';
    return K24UI.h('span', { class: 'k24c-tok', 'aria-hidden': 'true', text: n.replace(/^(Sgt\.|Captain|Warden|Marshal|Sir|The)\s+/, '').charAt(0) });
  }
  function talk(i) {
    if (!V) return;
    if (V.onKey) { root.document.removeEventListener('keydown', V.onKey); V.onKey = null; }
    var lines = C.talk(V.D, V.sid), h = K24UI.h, host = V.host;
    if (i >= lines.length) { done(); return; }
    K24UI.clear(host); host.classList.add('k24c');
    K24UI.top(host, (V.D.scenes[V.sid] && V.D.scenes[V.sid].title) || K24UI.chapterTitle(V.D, K24UI.st.ch), null, K24UI.btn('Skip', done, 'k24-ghost k24c-skipall'));
    var x = lines[i], who = C.speaker(x);
    var box = h('button', { type: 'button', class: 'k24c-talk', 'aria-label': (who ? who + ': ' : '') + x.text + '. Tap to go on.' }, [
      who ? face(x.say) : null, h('span', { class: 'k24c-tb' }, [who ? h('b', { text: who }) : null, h('span', { class: 'k24c-tx', text: x.text }),
        h('small', { text: (i + 1) + ' / ' + lines.length + ' \u00b7 tap to go on' })])]);
    // KI fix round 1: the whole scene area takes the tap (the box's own clicks bubble here), so fast taps still land
    // when the box changes height between lines; one tap = one line.
    var went = false;
    host.appendChild(h('div', { class: 'k24c-scene', on: { click: function () { if (went) return; went = true; talk(i + 1); } } }, [box]));
    K24UI.say((who ? who + ': ' : '') + x.text);
    try { box.focus({ preventScroll: true }); } catch (e) { /* old browsers */ }
  }

  K24UI.screens.cut = {
    open: function (host, args) {
      var D = K24UI.D();
      var sid = RPG.k24ScenePick ? RPG.k24ScenePick(D, K24UI.st, args.scene) : args.scene;
      V = { host: host, D: D, sid: sid, then: args.then, join: args.join || null };
      if (!K24UI.set().cuts) { root.setTimeout(done, 0); return; }
      var S = C.cutFor(D, sid);
      host.classList.add('k24c');
      if (S && root.RPGCut && !args.talk) playCut(S, args.t);
      else talk(0);
    },
    close: function () {
      if (!V) return; stopPlayer();
      if (V.prevArt !== undefined && root.RPGCut) root.RPGCut.artRoot = V.prevArt;
      if (V.onResize) root.removeEventListener('resize', V.onResize);
      if (V.onKey) root.document.removeEventListener('keydown', V.onKey);
      V = null;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
