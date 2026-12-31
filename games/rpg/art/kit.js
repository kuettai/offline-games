// RPG art kit (Outline Pop): one navy outline on every shape, a navy extrusion stepped down-right, flat pop fills,
// navy hatching on the shade side (light from the top-left). No gradients. Drawings only, as SVG strings.
// Also the generic people builders (a back view for fights, a 3/4 face for story scenes) driven by a look.
// Names nothing from any scenario. window.RPGArt.
(function (root) {
  'use strict';
  var N = '#1f1c4d', SW = 2.6, uid = 0, EXK = 1, EXC = null, EXO = 1, TONE = null, TH = false;   // HOOK: theme() sets these
  var P = { white: '#ffffff', pink: '#ff5fa8', lemon: '#ffe36e', orange: '#ffb547', cream: '#fff4d8', violet: '#8f5cff',
    peri: '#7d7ff7', mint: '#34e2c4', lime: '#b9f14d', aqua: '#4fe3ec', sky: '#5bb8f7', skin: '#ffd0b0', skin2: '#c68660',
    red: '#ff6b5a', sand: '#f6d58e', sand2: '#e8b96a', stone: '#d9cdb4', stone2: '#b9a98a' };
  function defs() {
    if (TONE) return '<defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="' + TONE.col + '" fill-opacity="' + TONE.op + '"/></pattern>' +   // HOOK: hatch -> flat cel tone
      '<pattern id="d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1" fill="' + TONE.col + '" fill-opacity="' + Math.min(1, TONE.op * 2.4) + '"/></pattern>' +
      '<pattern id="d2" width="4.6" height="4.6" patternUnits="userSpaceOnUse"><circle cx="2.3" cy="2.3" r=".7" fill="' + TONE.col + '" fill-opacity="' + Math.min(1, TONE.op * 2.4) + '"/></pattern></defs>';
    return '<defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="' + N + '" stroke-width="1.25"/></pattern>' +
      '<pattern id="d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.1" fill="' + N + '"/></pattern>' +
      '<pattern id="d2" width="4.6" height="4.6" patternUnits="userSpaceOnUse"><circle cx="2.3" cy="2.3" r=".75" fill="' + N + '"/></pattern></defs>';
  }
  // A shape: extrusion (navy, down-right), fill, optional texture clipped to a band, outline.
  function sh(d, fill, o) {
    o = o || {};
    var ex = (o.ex == null ? 3 : o.ex) * EXK, s = '', ec = EXC || N;   // HOOK: extrusion size and colour
    if (ex) s += '<path d="' + d + '" transform="translate(' + ex + ' ' + ex + ')" fill="' + ec + '" stroke="' + ec + '" stroke-width="' + SW + '" stroke-linejoin="round"' + (EXO < 1 ? ' opacity="' + EXO + '"' : '') + '/>';
    s += '<path d="' + d + '" fill="' + fill + '"/>';
    if (o.tex) {
      var id = 'c' + (++uid);
      s += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')">' +
        (o.band ? '<rect x="' + o.band[0] + '" y="' + o.band[1] + '" width="' + o.band[2] + '" height="' + o.band[3] + '" fill="url(#' + o.tex + ')"/>' : '<rect x="-500" y="-500" width="1500" height="1500" fill="url(#' + o.tex + ')"/>') + '</g>';
    }
    return s + '<path d="' + d + '" fill="none" stroke="' + N + '" stroke-width="' + (o.w ? (TH ? o.w * SW / 2.6 : o.w) : SW) + '" stroke-linejoin="round" stroke-linecap="round"/>';   // HOOK: o.w scales with sw
  }
  function circ(cx, cy, r, f, o) { return sh('M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z', f, o); }
  function rect(x, y, w, h, f, o) { return sh('M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z', f, o); }
  function tube(d, col, w) { return '<path d="' + d + '" stroke="' + N + '" stroke-width="' + (TH ? w + SW * 1.9 : w + 5) + '" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="' + col + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>'; }
  function line(d, w, col) { return '<path d="' + d + '" stroke="' + (col || N) + '" stroke-width="' + (w || 1.5) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function wrap(vb, body, attr) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" ' + (attr || 'aria-hidden="true"') + '>' + defs() + body + '</svg>'; }

  // ---- people seen from behind (viewBox -4 -6 98 130): head top ~6, shoulders ~50 ----
  var TORSO = 'M20 60 Q18 50 30 48 L60 48 Q72 50 70 60 L68 120 L22 120 Z';
  function backBody(coat, skin, tex) {
    return tube('M22 60 L14 92', coat, 9) + tube('M68 60 L76 92', coat, 9) +
      circ(13, 96, 5, skin) + circ(77, 96, 5, skin) +
      sh('M38 38 h14 v12 h-14z', skin, { ex: 0 }) +
      sh(TORSO, coat, { tex: tex || 'h', band: tex ? null : [56, 40, 20, 90] }) + line('M45 50 L45 118', 1.4);
  }
  function backHead(hair, skin) {
    return circ(26, 30, 4, skin, { ex: 0 }) + circ(64, 30, 4, skin, { ex: 0 }) +
      sh('M45 8 C60 8 64 20 63 32 C62 42 55 46 45 46 C35 46 28 42 27 32 C26 20 30 8 45 8z', hair, { tex: 'h', band: [54, 0, 14, 50] });
  }
  // ---- the same people seen from the front and from the side (facing right), same viewBox, for walking ----
  function frontBody(coat, skin, tex) {
    return tube('M22 60 L14 92', coat, 9) + tube('M68 60 L76 92', coat, 9) +
      circ(13, 96, 5, skin) + circ(77, 96, 5, skin) +
      sh('M38 38 h14 v12 h-14z', skin, { ex: 0 }) +
      sh(TORSO, coat, { tex: tex || 'h', band: tex ? null : [56, 40, 20, 90] }) + line('M38 50 L45 60 L52 50', 1.6) + line('M45 60 L45 118', 1.4);
  }
  // hair: the colour of a short top cap, or null when the hero draws their own hair over it. mood: smile | flat
  function frontHead(hair, skin, mood) {
    return circ(26, 30, 4, skin, { ex: 0 }) + circ(64, 30, 4, skin, { ex: 0 }) +
      sh('M45 8 C60 8 64 20 63 32 C62 42 55 46 45 46 C35 46 28 42 27 32 C26 20 30 8 45 8z', skin, { tex: 'h', band: [58, 0, 10, 50] }) +
      (hair ? sh('M27 28 C26 12 34 7 45 7 C56 7 64 12 63 28 C58 20 52 18 45 18 C38 18 32 20 27 28z', hair, { ex: 0, w: 2.2 }) : '') +
      '<ellipse cx="38" cy="30" rx="2.4" ry="3.2" fill="' + N + '"/><ellipse cx="52" cy="30" rx="2.4" ry="3.2" fill="' + N + '"/>' +
      (mood === 'flat' ? line('M41 39 h8', 2.2) : line('M40 38 q5 4 10 0', 2.2));
  }
  var STORSO = 'M32 60 Q31 50 40 48 L52 48 Q61 50 60 60 L58 120 L33 120 Z';
  function sideBody(coat, skin, tex) {
    return tube('M38 58 L32 90', coat, 8) + circ(31, 94, 4.5, skin) +
      sh('M40 38 h12 v12 h-12z', skin, { ex: 0 }) +
      sh(STORSO, coat, { tex: tex || 'h', band: tex ? null : [50, 40, 14, 90] }) +
      tube('M50 58 L60 90', coat, 8) + circ(61, 94, 4.5, skin);
  }
  function sideHead(hair, skin) {
    return sh('M46 8 C60 8 65 20 64 30 L68 34 L64 36 C62 42 56 46 46 46 C36 46 29 40 29 30 C29 18 34 8 46 8z', skin, { tex: 'h', band: [60, 0, 10, 50] }) +
      (hair ? sh('M29 34 C26 16 34 7 47 7 C58 7 64 13 64 20 C56 18 50 19 46 24 C43 30 38 35 29 34z', hair, { ex: 0, w: 2.2 }) : '') +
      circ(37, 31, 3.6, skin, { ex: 0, w: 2 }) +
      '<ellipse cx="56" cy="28" rx="2.2" ry="3" fill="' + N + '"/>' + line('M56 39 q4 1 7 -1', 2);
  }
  // A side view facing right, turned to face left (a mirror about the middle of the viewBox -4 -6 98 130).
  // shortcut: the mirror also turns the navy extrusion down-left; at walk size (about 34 px) it is 1 px.
  function faceLeft(body) { return '<g transform="translate(90 0) scale(-1 1)">' + body + '</g>'; }

  // ---- a 3/4 face for story scenes (viewBox 0 0 96 120). mood: flat | smile | sad | open ----
  function face(skin, mood, coat) {
    var mouth = mood === 'smile' ? line('M45 58 q6 5 12 0', 2.2) : mood === 'sad' ? line('M45 62 q6 -4 12 0', 2.2) :
      mood === 'open' ? sh('M46 58 h10 v5 q-5 4 -10 0z', N, { ex: 0, w: 1.6 }) : line('M46 60 h10', 2.2);
    return sh('M18 120 Q16 90 34 86 L62 86 Q80 90 78 120z', coat || P.peri, { tex: 'h', band: [64, 84, 20, 40] }) +
      sh('M40 70 h16 v18 h-16z', skin, { ex: 0 }) +
      sh('M48 14 C68 14 74 30 72 46 C70 62 60 74 48 74 C36 74 26 62 26 46 C24 30 30 14 48 14z', skin, { tex: 'h', band: [64, 10, 14, 70] }) +
      '<ellipse cx="44" cy="46" rx="2.2" ry="3" fill="' + N + '"/><ellipse cx="60" cy="46" rx="2" ry="2.8" fill="' + N + '"/>' +
      line(mood === 'sad' ? 'M39 36 l8 3 M56 39 l8 -3' : 'M39 38 h8 M56 38 h8', 2.2) + mouth;
  }
  // A white place circle (unvisited), and a round place badge with an icon inside (viewBox 0 0 60 60).
  function badge(fill, inner) { return circ(30, 30, 24, fill, { ex: 4 }) + (inner || ''); }
  // An SVG string as an <img> source (data: URI), for canvas or plain <img> tags.
  function uri(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  // HOOK: T = { ink, sw, ex (extrusion scale, 0 = none), exInk, exOp, tone: { col, op } (replaces the hatch), P: { name: hex } }.
  // P changes in place, so art that kept a reference to RPGArt.P sees the new colours. Call before scenario art loads
  // (scenario files keep K.N at load). Star Crew never calls it and draws exactly as before.
  function theme(T) {
    TH = true;
    if (T.ink) N = A.N = T.ink;
    if (T.sw) SW = A.SW = T.sw;
    if (T.ex != null) EXK = T.ex;
    EXC = T.exInk || null; EXO = T.exOp == null ? 1 : T.exOp; TONE = T.tone || null;
    if (T.P) for (var k in T.P) P[k] = T.P[k];
  }
  var A = { theme: theme, N: N, P: P, SW: SW, defs: defs, sh: sh, circ: circ, rect: rect, tube: tube, line: line, wrap: wrap,
    backBody: backBody, backHead: backHead, frontBody: frontBody, frontHead: frontHead, sideBody: sideBody, sideHead: sideHead, faceLeft: faceLeft, face: face, badge: badge, uri: uri };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.RPGArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
