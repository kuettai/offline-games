// Pip Climb fight backdrop (v1.166.0, design offline-apps-design/pip-ux): the floor's place drawn behind the foe row,
// so a fight looks like the map it came from. Same stage hues as map-art.js. Three layers in one inline SVG:
// sky wash, far (a low skyline), mid (props cut by the right edge) and a ground strip the portrait stands on, plus
// up to 8 ambient bits (CSS, transform and opacity only). Boss fights: a darker wash, a crown flag, faster bits.
// Built once per fight and on resize, never per frame. No DOM reads in build (the tests call it in Node).
// Readability: wall marks are one ink at <= 24% opacity, no line crosses the HP bar band (y 28-58% of the row).
// Light mode only, no outside requests. UI only: it reads the floor and the foe, never game state.
(function (root) {
  'use strict';
  // stage: [sky, far, ground, ink, bit colour, bit kind]. 4 = the secret floor (gold cave).
  var ST = {
    1: { sky: '#cfe2bd', far: '#86b46d', gnd: '#86b46d', ink: '#3d6e35', bit: '#b9d99a', kind: 'leaf' },
    2: { sky: '#ecd9a8', far: '#d2a24c', gnd: '#d2a24c', ink: '#8a5a1c', bit: '#f3e2b3', kind: 'sand' },
    3: { sky: '#d6d0ca', far: '#c0472a', gnd: '#8f7f74', ink: '#5c1212', bit: '#f0a060', kind: 'ember' },
    4: { sky: '#3a3833', far: '#6d6658', gnd: '#5a5448', ink: '#d9b44a', bit: '#ffe08a', kind: 'glint' }
  };
  var BOSS = { sky: .5, far: .3, n: 8, speed: .6 }, MAX = 8, BLEED = 8;   // BLEED: the band runs 8 px past the row each side
  function n1(x) { return Math.round(x * 10) / 10; }
  function rng(seed) { return function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }
  // Far skyline per stage, as one path across w (repeats every 120 px so wide screens stay cheap to draw).
  function far(kind, w, h) {
    var y0 = h * 0.72, p = 'M0 ' + n1(h) + ' L0 ' + n1(y0), x;
    for (x = 0; x <= w + 120; x += 120) {
      if (kind === 'leaf') p += ' Q' + n1(x + 30) + ' ' + n1(y0 - h * .16) + ' ' + n1(x + 60) + ' ' + n1(y0 - h * .04) + ' T' + n1(x + 120) + ' ' + n1(y0);
      else if (kind === 'sand') p += ' C' + n1(x + 40) + ' ' + n1(y0 - h * .14) + ' ' + n1(x + 70) + ' ' + n1(y0 - h * .12) + ' ' + n1(x + 120) + ' ' + n1(y0);
      else if (kind === 'ember') p += ' L' + n1(x + 50) + ' ' + n1(y0 - h * .22) + ' L' + n1(x + 62) + ' ' + n1(y0 - h * .22) + ' L' + n1(x + 120) + ' ' + n1(y0);
      else p += ' L' + n1(x + 20) + ' ' + n1(y0 - h * .1) + ' L' + n1(x + 34) + ' ' + n1(y0 - h * .02) + ' L' + n1(x + 70) + ' ' + n1(y0 - h * .14) + ' L' + n1(x + 120) + ' ' + n1(y0);
    }
    return p + ' L' + n1(w + 120) + ' ' + n1(h) + ' Z';
  }
  // Mid props: two shapes cut by the right edge, below the HP band.
  function mid(kind, w, h, c) {
    var x = w - 26, g = h * 0.86, s = '<g fill="' + c + '" stroke="none">';
    if (kind === 'leaf') s += '<path d="M' + n1(x) + ' ' + n1(g) + ' l14 -' + n1(h * .5) + ' l14 ' + n1(h * .5) + 'Z"/><path d="M' + n1(x + 18) + ' ' + n1(g) + ' l12 -' + n1(h * .36) + ' l12 ' + n1(h * .36) + 'Z"/>';
    else if (kind === 'sand') s += '<rect x="' + n1(x + 8) + '" y="' + n1(g - h * .44) + '" width="4" height="' + n1(h * .44) + '"/><path d="M' + n1(x + 10) + ' ' + n1(g - h * .44) + ' q-18 2 -24 12 q12 -10 24 -8 q16 -6 26 6 q-8 -12 -26 -10Z"/>';
    else if (kind === 'ember') s += '<path d="M' + n1(x) + ' ' + n1(g) + ' l6 -' + n1(h * .3) + ' l8 4 l6 -' + n1(h * .12) + ' l10 ' + n1(h * .42) + 'Z"/>';
    else s += '<path d="M' + n1(x + 4) + ' ' + n1(g) + ' l6 -' + n1(h * .34) + ' l6 ' + n1(h * .34) + 'Z"/><path d="M' + n1(x + 16) + ' ' + n1(g) + ' l5 -' + n1(h * .22) + ' l5 ' + n1(h * .22) + 'Z"/>';
    return s + '</g>';
  }
  // build(floor, { w, h, boss, seed }): { svg, bits, kind, band: [y0, y1], lines: [y of each thin line] }.
  function build(floor, o) {
    var st = ST[floor] || ST[1], w = Math.max(200, Math.round(o.w || 366)), h = Math.max(80, Math.round(o.h || 130)), boss = !!o.boss, r = rng((o.seed || 7) + floor * 31);
    var gy = n1(h * 0.86), skyA = boss ? BOSS.sky : .32, farA = boss ? BOSS.far : .2, id = 'fbg' + floor + (boss ? 'b' : '');
    var s = '<svg class="fbg-art" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (boss ? st.ink : st.sky) + '" stop-opacity="' + skyA + '"/>' +
      '<stop offset="1" stop-color="' + st.sky + '" stop-opacity="' + n1(skyA * .35) + '"/></linearGradient></defs>' +
      '<rect class="sky" width="' + w + '" height="' + h + '" fill="url(#' + id + 's)"/>' +
      '<path class="far" d="' + far(st.kind, w, h) + '" fill="' + st.far + '" opacity="' + farA + '"/>' +
      mid(st.kind, w, h, st.ink).replace('<g ', '<g class="mid" opacity="' + (boss ? .3 : .2) + '" ') +
      '<rect class="gnd" y="' + gy + '" width="' + w + '" height="' + n1(h - gy) + '" fill="' + st.gnd + '" opacity="' + (boss ? .4 : .28) + '"/>' +
      '<path class="gline" d="M0 ' + gy + ' H' + w + '" stroke="' + st.ink + '" stroke-opacity=".24" stroke-width="1"/>';
    if (boss) s += '<g class="flag" opacity=".28" fill="' + st.ink + '"><rect x="' + n1(w * .62) + '" y="' + n1(h * .62) + '" width="2" height="' + n1(gy - h * .62) + '"/>' +
      '<path d="M' + n1(w * .62 + 2) + ' ' + n1(h * .62) + ' h14 l-4 5 l4 5 h-14Z"/></g>';
    s += '</svg>';
    var n = boss ? BOSS.n : 5, bits = [];
    for (var i = 0; i < Math.min(n, MAX); i++) bits.push({ x: n1(8 + r() * 84), y: n1(st.kind === 'ember' ? 60 + r() * 25 : 20 + r() * 60), d: n1((st.kind === 'glint' ? 2.4 : 6) * (boss ? BOSS.speed : 1) * (0.8 + r() * 0.5)), dl: n1(-r() * 6) });
    return { svg: s, bits: bits, kind: st.kind, colour: st.bit, band: [n1(h * .28), n1(h * .58)], lines: [Number(gy)], w: w, h: h };
  }
  // paint(box, floor, opts): puts the backdrop as the first child of box (the .foe row). Same key = no work.
  function paint(box, floor, o) {
    if (!box) return null;
    var w = box.clientWidth + 2 * BLEED, h = box.clientHeight, key = [floor, !!o.boss, w, h, o.seed].join(':');
    var el = box.querySelector(':scope > .fbg');
    if (el && el.dataset.key === key) return el;
    var b = build(floor, { w: w, h: h, boss: o.boss, seed: o.seed });
    if (!el) { el = document.createElement('div'); el.className = 'fbg'; el.setAttribute('aria-hidden', 'true'); box.insertBefore(el, box.firstChild); }
    el.dataset.key = key; el.dataset.floor = String(floor); el.dataset.kind = b.kind; el.classList.toggle('boss', !!o.boss);
    el.innerHTML = b.svg + b.bits.map(function (t) { return '<i class="fb ' + b.kind + '" style="left:' + t.x + '%;top:' + t.y + '%;--d:' + t.d + 's;--dl:' + t.dl + 's;background:' + b.colour + '"></i>'; }).join('');
    return el;
  }
  // Hit-stop (40 / 70 / 120 ms by hit size): the bits hold too.
  function hold(box, ms) {
    var el = box && box.querySelector(':scope > .fbg'); if (!el || !ms) return;
    el.dataset.held = String((+el.dataset.held || 0) + 1);   // a count for the tests
    el.classList.add('hold'); clearTimeout(el._h); el._h = setTimeout(function () { el.classList.remove('hold'); }, ms);
  }
  function stopMs(n) { return n >= 20 ? 120 : n >= 10 ? 70 : 40; }
  var api = { build: build, paint: paint, hold: hold, stopMs: stopMs, ST: ST, MAX: MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PCBack = api;
})(typeof window !== 'undefined' ? window : this);
