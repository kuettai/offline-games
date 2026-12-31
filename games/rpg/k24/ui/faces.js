// Pip Knights24 screens (K6): face tokens, chibi SVG busts ported from rpg3-knights/cast/src/face.js. OWNER: K6-B castle.
// K24UI.face(id, size, opts) -> '<svg ...>' string (our own SVG only). Unknown ids get a plain initial token;
// K24UI.faceDark(size) is the dashed '?' token for a dark seat. Pure string building: node-safe, no DOM.
// opts: { dim: true } greys the token. K24UI.castInfo(id) -> { role, line, ch, foe } or null.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  // Cast looks (from rpg3-knights/cast/src/cast.js, cast ids = story ids): id: [skin, hair, top, extra, crest, foe, role, line, chapter no]
  var CAST = {
    aled: ["#f1c6a4","#5a3a22","spiky","scarf","#b8392c",0,"ferry boy","Everyone aboard? Then we go.",1],
    hedda: ["#eebf9c","#7a3a24","widehat","","#d8a43a",0,"rune carver","Hold still. It only stings a bit.",1],
    ewan: ["#e3ad86","#d9d2c4","bald","beard","#4b6b8c",0,"old squire's grandson","It counts seats, not swords.",2],
    tansy: ["#f1c6a4","#b0602e","bun","kerchief","#5f8a3a",0,"camp cook","Eat first. Then panic.",2],
    rook: ["#e3ad86","#2c2018","hood","","#3b2617",0,"fen thief","Borrowed. Not stolen. Big difference.",2],
    ottilie: ["#c98d68","#8a2a1a","braids","goggles","#b8392c",0,"smith","If it bends, I mend.",3],
    wat: ["#e3ad86","#8a6a3a","cap","pencil","#8a5a3b",0,"carpenter","Measure twice. Hug once.",3],
    wyn: ["#d9a07a","#3d5e24","long","feather","#5f8a3a",0,"fen hunter","...Hm. Wind's left.",3],
    clem: ["#f1c6a4","#e8e2d6","tufts","earmuffs","#d8a43a",0,"bell ringer","WHAT? Oh. YES!",3],
    marta: ["#e3ad86","#8a6a3a","bob","glasses","#4b6b8c",0,"town scribe","For the record...",4],
    dunstan: ["#e3ad86","#c9a34a","helm","moustache","#4b6b8c",0,"axe knight","Honour first. Lunch second.",4],
    bee: ["#f1c6a4","#e0b04a","veil","","#d8a43a",0,"beekeeper","Shh. They're listening.",4],
    kit: ["#d9a07a","#5a3a22","messy","freckles","#b8392c",0,"runner","Already done!",4],
    mags: ["#c98d68","#d9d2c4","tricorn","patch","#4b6b8c",0,"boat captain","Feet wet, heads up!",5],
    iolo: ["#e3ad86","#6a2a3a","curly","feather","#b8392c",0,"street bard","That's going in a song.",5],
    rosamund: ["#f1c6a4","#3b2617","updo","pearls","#d8a43a",0,"lady of Tallowmarket","Put it on my account.",5],
    ned: ["#d9a07a","#8a5a3b","short","straw","#8a5a3b",0,"stable master","Easy now. Easy.",5],
    sorrel: ["#eebf9c","#5f8a3a","long","leaf","#5f8a3a",0,"herbalist","Probably not poison.",6],
    nell: ["#c98d68","#2c2018","lamp","smudge","#7a4f33",0,"miner girl","Door's where I say it is.",6],
    anselm: ["#a8704e","#3b2617","tonsure","","#5f8a3a",0,"fen monk","Breathe. Then again.",6],
    horne: ["#e3ad86","#3b2617","crop","scar","#4b6b8c",0,"ex-Clasp captain","Yes, sir! I mean... no. By choice!",6],
    wilda: ["#f1c6a4","#b0602e","beret","glasses","#4b6b8c",0,"map maker","That's not on the map. Yet.",6],
    tam: ["#d9a07a","#e8e2d6","woolly","beard","#5f8a3a",0,"big shepherd","Nobody gets left in the field.",7],
    saffi: ["#eebf9c","#2f4a66","witch","ink","#2f4a66",0,"ink witch of the Gull Rocks","The ink says... soup.",6],
    linnet: ["#f1c6a4","#c9a34a","ponytail","collar","#4b6b8c",0,"rival","Again. Properly, this time.",8],
    gloamwell: ["#e8e0e6","#2c2018","slick","fangs","#7e2219",0,"night knight (vampire)","Good evening. For me it is always evening.",5],
    odrec: ["#d9c6b0","#6e6e6e","greathelm","","#2f4a66",1,"villain","Nobody leaves.",1],
    corve: ["#e3cfc0","#5a4a6a","cowl","monocle","#5a4a6a",1,"Odrec's rune-mage","Behold...! (Hm? Not now?)",5],
    brask: ["#e3ad86","#5a4a6a","plume","moustache","#5a4a6a",1,"Clasp sergeant","You again?! ...Me again.",1],
    banwick: ["#e3ad86","#c9a34a","helm","beard","#2f4a66",1,"Clasp captain","I hold. That is all I do.",3],
    sedge: ["#c98d68","#9a9a9a","tricorn","","#2f4a66",1,"Clasp harbour captain","Mind the paint, Mags.",5],
    hask: ["#d9a07a","#3b2617","furhat","beard","#5a4a6a",1,"Clasp hound master","Heel! ...Please heel?",4],
    harl: ["#c98d68","#2c2018","lamp","beard","#5a4a6a",1,"the Clasp Foreman of the Bind Mines","Dig. Dig. ...Nell?",6]
  };
  // old ids still in ids.js (story/ids-more.js renames them)
  var ALIAS = { corvane: 'gloamwell', varn: 'banwick', kroll: 'hask', claspforeman: 'harl' };
  var N = '#3b2617', W = 1.6;
  function p(d, f, w) { return '<path d="' + d + '" fill="' + f + '" stroke="' + N + '" stroke-width="' + (w || W) + '" stroke-linejoin="round" stroke-linecap="round"/>'; }
  function ln(d, w, c) { return '<path d="' + d + '" fill="none" stroke="' + (c || N) + '" stroke-width="' + (w || W) + '" stroke-linecap="round"/>'; }
  function c(x, y, r, f, w) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" stroke="' + N + '" stroke-width="' + (w == null ? W : w) + '"/>'; }
  function tint(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(r + (255 - r) * k); g = Math.round(g + (255 - g) * k); b = Math.round(b + (255 - b) * k); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  var HEAD = 'M18 31 C18 22 23 17.5 30 17.5 C37 17.5 42 22 42 31 C42 39 37 45 30 46 C23 45 18 39 18 31Z';
  // behind the head
  function back(t, h) {
    switch (t) {
      case 'long': return p('M17 30 C15 42 16 52 20 56 L40 56 C44 52 45 42 43 30Z', h);
      case 'braids': return p('M17 32 C14 40 15 48 13 54 L18 55 C20 48 20 40 21 34Z', h) + p('M43 32 C46 40 45 48 47 54 L42 55 C40 48 40 40 39 34Z', h);
      case 'ponytail': return p('M40 22 C50 22 52 34 48 44 C46 38 44 32 40 30Z', h);
      case 'bob': return p('M16 32 C15 40 17 45 21 46 L39 46 C43 45 45 40 44 32Z', h);
      case 'curly': return c(18, 34, 5, h) + c(42, 34, 5, h) + c(19, 42, 4, h) + c(41, 42, 4, h);
      case 'updo': return c(30, 12, 6, h);
      case 'bun': return c(30, 14, 5.5, h);
      case 'veil': return p('M14 26 C12 40 14 52 18 57 L42 57 C46 52 48 40 46 26Z', '#fffaf0');
      case 'hood': return p('M15 34 C14 20 22 12 30 12 C38 12 46 20 45 34 L47 56 L13 56Z', '#5a4a3a');
      case 'cowl': return p('M15 34 C14 20 22 11 30 11 C38 11 46 20 45 34 L48 57 L12 57Z', '#5a4a6a');
      case 'witch': return p('M16 30 C14 42 15 50 18 55 L42 55 C45 50 46 42 44 30Z', h);
    }
    return '';
  }
  // over the head (hair fronts, hats)
  function top(t, h, col) {
    switch (t) {
      case 'spiky': return p('M17 31 C15 22 19 14 26 12 L25 8 L30 11 L34 6 L36 12 L42 10 L40 16 C44 21 43 27 42 31 L39 27 C36 23 33 23 30 22 L27 26 L25 22 L21 27Z', h);
      case 'widehat': return p('M8 24 C18 21 42 21 52 24 C46 27 14 27 8 24Z', '#a07a4a') + p('M19 23 C19 12 25 8 30 8 C35 8 41 12 41 23Z', '#a07a4a') + p('M19 20 h22 v3 h-22z', '#b8392c', 1.2) + ln('M37 19 L40 7', 1.8, '#a7bccf') + c(23, 9, 1.6, '#d8a43a', 1);
      case 'bald': return ln('M22 21 C26 18 34 18 38 21', 1.2, h) + p('M17 30 C16 26 18 24 20 25 L20 31Z', h) + p('M43 30 C44 26 42 24 40 25 L40 31Z', h);
      case 'bun': return p('M18 29 C18 20 24 17 30 17 C36 17 42 20 42 29 C38 24 34 22 30 22 C26 22 22 24 18 29Z', h) + p('M17 23 C24 19 36 19 43 23 L42 26 C35 23 25 23 18 26Z', '#e07a6a', 1.2);
      case 'hood': return p('M17 32 C16 22 22 16 30 16 C38 16 44 22 43 32 C40 25 36 22 30 22 C24 22 20 25 17 32Z', '#5a4a3a') + p('M23 21 C26 23 34 23 37 21', '#2c2018', 1.2);
      case 'braids': return p('M18 29 C18 20 24 17 30 17 C36 17 42 20 42 29 L38 24 L30 21 L22 24Z', h);
      case 'cap': return p('M17 26 C17 16 24 13 30 13 C36 13 43 16 43 26Z', '#8a6a3a') + p('M38 24 C44 23 48 25 50 27 C46 28 40 27 38 26Z', '#6b4f2a');
      case 'long': return p('M18 30 C17 20 23 16 30 16 C37 16 43 20 42 30 C38 24 34 21 28 22 C24 24 21 26 18 30Z', h);
      case 'tufts': return p('M17 30 C14 26 15 22 19 24 L20 30Z', h) + p('M43 30 C46 26 45 22 41 24 L40 30Z', h) + ln('M26 19 C28 15 30 18 31 15', 1.4);
      case 'bob': return p('M17 32 C16 21 22 16 30 16 C38 16 44 21 43 32 L40 26 C36 23 24 23 20 26Z', h);
      case 'helm': return p('M16 30 C16 18 23 13 30 13 C37 13 44 18 44 30 L40 30 L40 25 L20 25 L20 30Z', '#a7bccf') + ln('M30 13 V25', 1.4) + p('M27 12 C27 6 33 4 36 6 C33 7 32 9 32 12Z', col);
      case 'veil': return p('M15 27 C15 15 22 10 30 10 C38 10 45 15 45 27 C40 23 20 23 15 27Z', '#f1d68e') + ln('M18 26 C24 24 36 24 42 26', 1, '#8a6a3a');
      case 'messy': return p('M17 30 C14 20 21 13 30 14 C40 13 46 20 43 30 L40 25 L36 27 L34 22 L30 26 L27 22 L24 27 L21 24Z', h);
      case 'tricorn': return p('M10 23 C16 14 24 18 30 12 C36 18 44 14 50 23 C42 26 18 26 10 23Z', '#3b2617') + p('M18 23 h24', '#3b2617', 1) + c(30, 18, 1.8, '#d8a43a', 1) + (h ? p('M18 28 C17 25 19 24 20 25 L20 30Z', h) + p('M42 28 C43 25 41 24 40 25 L40 30Z', h) : '');
      case 'curly': return c(22, 20, 4.5, h) + c(30, 17, 5, h) + c(38, 20, 4.5, h) + c(19, 26, 3.5, h) + c(41, 26, 3.5, h);
      case 'updo': return p('M18 29 C18 20 24 16 30 16 C36 16 42 20 42 29 C39 23 35 21 30 21 C25 21 21 23 18 29Z', h) + c(36, 13, 1.6, '#d8a43a', 1);
      case 'short': return p('M18 28 C18 19 24 16 30 16 C36 16 42 19 42 28 C38 22 33 21 28 22 C25 22 21 24 18 28Z', h);
      case 'lamp': return p('M17 27 C17 16 24 12 30 12 C36 12 43 16 43 27Z', '#d8a43a') + p('M16 26 h28 v3 h-28z', '#8a5a3b', 1.2) + c(30, 18, 3, '#fff3c4', 1.2);
      case 'tonsure': return p('M18 30 C17 24 19 21 22 21 L22 29Z', h) + p('M42 30 C43 24 41 21 38 21 L38 29Z', h) + ln('M22 21 C26 19.5 34 19.5 38 21', 2, h);
      case 'crop': return p('M18 28 C18 19 24 16 30 16 C36 16 42 19 42 28 L41 23 C36 20 24 20 19 23Z', h);
      case 'beret': return p('M15 23 C15 14 26 11 34 12 C42 13 46 18 44 23 C36 21 24 21 15 23Z', '#b8392c') + c(32, 11.5, 1.4, N, 0) + p('M18 29 C18 25 20 23 22 23 L21 30Z', h) + p('M42 29 C42 25 40 23 38 23 L39 30Z', h);
      case 'woolly': return c(20, 22, 4, h) + c(26, 18, 4.4, h) + c(33, 17.5, 4.4, h) + c(40, 21, 4, h) + c(43, 27, 3, h) + c(17, 27, 3, h);
      case 'witch': return p('M10 24 C20 21 40 21 50 24 C44 27 16 27 10 24Z', '#2f4a66') + p('M20 23 L33 3 L40 23Z', '#2f4a66') + p('M21 20 h18 v3 h-18z', '#d8a43a', 1.1) + p('M18 30 C18 25 20 24 22 25 L22 31Z', h) + p('M42 30 C42 25 40 24 38 25 L38 31Z', h);
      case 'ponytail': return p('M18 29 C18 20 24 16 30 16 C36 16 42 20 42 29 C38 23 32 21 26 23 C22 24 20 26 18 29Z', h) + p('M38 18 l4 -2 l1 4z', '#b8392c', 1);
      case 'slick': return p('M18 28 C18 18 24 15 30 15 C36 15 42 18 42 28 L36 22 L30 27 L24 22Z', h);
      case 'greathelm': return p('M16 44 L16 24 C16 15 23 11 30 11 C37 11 44 15 44 24 L44 44 C38 47 22 47 16 44Z', '#6e7f8f') + p('M20 30 h20 v3 h-20z', '#2f4a66', 1.2) + ln('M30 11 V44', 1.2) + p('M27 11 C27 5 33 3 36 5 C33 6 32 8 32 11Z', '#5a4a6a');
      case 'cowl': return p('M17 33 C16 21 22 15 30 15 C38 15 44 21 43 33 C40 25 36 21 30 21 C24 21 20 25 17 33Z', '#5a4a6a');
      case 'plume': return p('M17 27 C17 17 23 13 30 13 C37 13 43 17 43 27Z', '#8a8aa0') + p('M18 25 h24 v3 h-24z', '#5a4a6a', 1.2) + p('M30 13 C28 4 36 0 44 2 C38 4 35 8 34 13Z', '#b8392c');
      case 'furhat': return p('M16 26 C16 15 23 11 30 11 C37 11 44 15 44 26 C40 24 20 24 16 26Z', '#8a6a4a') + p('M15 25 C20 22 40 22 45 25 L45 29 C40 26 20 26 15 29Z', '#c9b08a', 1.2);
    }
    return '';
  }
  function extra(t, x) {
    switch (t) {
      case 'scarf': return p('M20 48 C26 52 34 52 40 48 L42 53 C34 57 26 57 18 53Z', '#b8392c') + p('M38 52 L46 56 L44 60 L36 56Z', '#b8392c', 1.3);
      case 'beard': return p('M20 37 C21 45 25 50 30 51 C35 50 39 45 40 37 C37 41 34 43 30 43 C26 43 23 41 20 37Z', x.hair);
      case 'moustache': return p('M25 39.5 C27 37.5 29 38 30 39 C31 38 33 37.5 35 39.5 C33 40.5 31 40 30 39.6 C29 40 27 40.5 25 39.5Z', x.hair, 1);
      case 'kerchief': return p('M21 49 L39 49 L30 56Z', '#e07a6a', 1.3);
      case 'goggles': return '';
      case 'pencil': return ln('M40 22 L45 14', 2, '#d8a43a');
      case 'feather': return p('M41 22 C46 14 50 10 52 6 C50 12 47 18 43 24Z', '#d8a43a', 1.1);
      case 'earmuffs': return c(17, 32, 3.6, '#b8392c', 1.3) + c(43, 32, 3.6, '#b8392c', 1.3) + ln('M17 28 C18 16 42 16 43 28', 1.6, '#b8392c');
      case 'glasses': return '<circle cx="25" cy="33" r="3.3" fill="none" stroke="' + N + '" stroke-width="1.1"/><circle cx="35" cy="33" r="3.3" fill="none" stroke="' + N + '" stroke-width="1.1"/>' + ln('M28.3 33 h3.4', 1.1);
      case 'freckles': return '<g fill="#b0602e"><circle cx="23" cy="38" r=".6"/><circle cx="25" cy="39" r=".6"/><circle cx="35" cy="39" r=".6"/><circle cx="37" cy="38" r=".6"/></g>';
      case 'patch': return p('M32 30 h6 v5 c-1 1.5 -5 1.5 -6 0z', N, 1) + ln('M20 26 L42 30', 1);
      case 'pearls': return '<g fill="#fffaf0" stroke="' + N + '" stroke-width=".7"><circle cx="24" cy="49" r="1.2"/><circle cx="27" cy="50.5" r="1.2"/><circle cx="30" cy="51" r="1.2"/><circle cx="33" cy="50.5" r="1.2"/><circle cx="36" cy="49" r="1.2"/></g>';
      case 'straw': return ln('M33 40 L42 43', 1.2, '#d8a43a');
      case 'leaf': return p('M41 18 C46 14 50 16 49 19 C47 22 43 21 41 18Z', '#5f8a3a', 1.1);
      case 'smudge': return '<ellipse cx="36" cy="38" rx="2.4" ry="1.3" fill="#7a5a48" opacity=".55"/>';
      case 'scar': return ln('M36 35 L39 40', 1.1, '#b8392c');
      case 'ink': return '<circle cx="22" cy="40" r="1.2" fill="#2f4a66"/>';
      case 'collar': return p('M18 47 L24 44 L30 50 L36 44 L42 47 L40 54 L20 54Z', '#4b6b8c', 1.3);
      case 'fangs': return '<path d="M27.6 40.2 l.9 2 .9 -2z M30.6 40.2 l.9 2 .9 -2z" fill="#fff" stroke="' + N + '" stroke-width=".6"/>';
      case 'monocle': return '<circle cx="35" cy="33" r="3.4" fill="none" stroke="#d8a43a" stroke-width="1.2"/>' + ln('M38 35 L40 46', .8, '#d8a43a');
    }
    return '';
  }
  var uidN = 0;
  function bust(id, look, o) {
    var L = { skin: look[0], hair: look[1], top: look[2], extra: look[3], col: look[4] }, foe = !!look[5], sz = o.size || 60;
    var u = 'k24f' + (++uidN), s = '';
    s += '<circle cx="30" cy="30" r="29" fill="' + tint(L.col, 0.72) + '" stroke="' + (foe ? '#2f4a66' : N) + '" stroke-width="' + (foe ? 2.4 : 1.6) + '"' + (foe ? ' stroke-dasharray="4 2"' : '') + '/>';
    s += '<g clip-path="url(#' + u + ')">' + back(L.top, L.hair);
    s += p('M8 62 C9 52 17 47 24 46 L36 46 C43 47 51 52 52 62Z', L.col) + p('M26 41 h8 v7 h-8z', L.skin, 1.2);
    s += c(18, 32, 2.4, L.skin, 1.2) + c(42, 32, 2.4, L.skin, 1.2) + p(HEAD, L.skin);
    [25, 35].forEach(function (x) { s += '<ellipse cx="' + x + '" cy="33" rx="1.7" ry="2.2" fill="' + N + '"/><circle cx="' + (x + 0.6) + '" cy="32.2" r=".6" fill="#fff"/>'; });
    s += ln('M22.5 29 L27 28.3', 1.2) + ln('M33 28.3 L37.5 29', 1.2);
    s += '<ellipse cx="22.5" cy="37.2" rx="1.8" ry="1" fill="#e07a6a" opacity=".45"/><ellipse cx="37.5" cy="37.2" rx="1.8" ry="1" fill="#e07a6a" opacity=".45"/>';
    s += foe && id !== 'harl' && id !== 'hask' && id !== 'claspforeman' && id !== 'kroll' ? ln('M27.5 40.4 Q30 39.6 32.5 40.4', 1.2) : ln('M27 39.4 Q30 42 33 39.4', 1.3);
    s += extra(L.extra, L) + top(L.top, L.hair, L.col);
    if (L.extra === 'goggles') s += '<g fill="#a7bccf" stroke="' + N + '" stroke-width="1.1"><circle cx="25" cy="21" r="2.6"/><circle cx="35" cy="21" r="2.6"/></g>' + ln('M18 22 h4.4 M27.6 21 h4.8 M37.6 22 h4.4', 1.1);
    if (foe) s += c(30, 54, 2.4, '#d8a43a', 1.1);
    s += '</g>';
    return wrap('<defs><clipPath id="' + u + '"><circle cx="30" cy="30" r="28.2"/></clipPath></defs>' + s, sz, o);
  }
  function wrap(inner, sz, o) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="' + sz + '" height="' + sz + '" aria-hidden="true" focusable="false" class="k24-face' +
      (o.dim ? ' dim' : '') + '">' + inner + '</svg>';
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  // A plain token with the first letter, for ids the cast has no look for.
  function plain(id, sz, o) {
    var nm = K24UI.who ? K24UI.who(id) : String(id || '?');
    var ch = esc((String(nm).replace(/^(Sir|Sgt\.?|Captain|Capt\.|Warden|Foreman|Marshal|The) /, '')[0] || '?').toUpperCase());
    return wrap('<circle cx="30" cy="30" r="28" fill="#ece6d8" stroke="' + N + '" stroke-width="1.6"/><text x="30" y="38" text-anchor="middle" font-size="24" font-weight="700" fill="' + N + '" font-family="Georgia, serif">' + ch + '</text>', sz, o);
  }
  K24UI.face = function (id, size, opts) {
    var o = opts || {}; o.size = size || 48;
    var look = CAST[id] || CAST[ALIAS[id]];
    return look ? bust(id, look, o) : plain(id, o.size, o);
  };
  K24UI.faceDark = function (size) {
    return wrap('<circle cx="30" cy="30" r="27.5" fill="#f3ecdc" stroke="' + N + '" stroke-width="1.8" stroke-dasharray="5 4"/>' +
      '<path d="M22 44 C22 34 25 30 30 30 C35 30 38 34 38 44Z M30 29 C26 29 24 26 24 22 C24 18 27 16 30 16 C33 16 36 18 36 22 C36 26 34 29 30 29Z" fill="#e3dccb"/>' +
      '<text x="30" y="27" text-anchor="middle" font-size="12" font-weight="700" fill="#9a8a78">?</text>', size || 48, {});
  };
  K24UI.castInfo = function (id) { var c = CAST[id] || CAST[ALIAS[id]]; return c ? { role: c[6], line: c[7], ch: c[8], foe: !!c[5] } : null; };
  K24UI.CAST_IDS = Object.keys(CAST);
  // tryCall(fn, fallback): an engine call that may throw (e.g. a rule another line is still wiring) gives the fallback.
  K24UI.tryCall = function (fn, fallback) { try { var v = fn(); return v == null ? fallback : v; } catch (e) { return fallback; } };
  // heroText(id) -> { name, role, catch, gag } from K3's D.text.heroes (alias-aware), else the cast copy above.
  K24UI.heroText = function (id) {
    var D = K24UI.D && K24UI.D(), T = D && D.text && D.text.heroes, al = D && D.text && D.text.heroAlias, t = T && (T[id] || (al && T[al[id]]));
    var c = K24UI.castInfo(id) || {};
    return { name: K24UI.who ? K24UI.who(id) : id, role: (t && t.role) || c.role || '', 'catch': (t && t['catch']) || c.line || '', gag: (t && t.gag) || '' };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
