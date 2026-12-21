// Bug Path stat icons (v1.135.0, design bug-path-2/stat-icons). 24 x 24 SVG, drawn like the game's own icons: a 2 px near-black outline, one fill
// colour. Each icon has a word for screen readers (role=img + aria-label) and a colour; the number next to it is text.
// Each icon also has a key: 2-4 words for the icon key (v1.151.0). A new icon needs one (tests/logic-bugpath.test.js).
// render('+1 {fist} {wing}') -> HTML: tokens {name} become icons. Works in Node (README table) and the browser.
(function (root) {
  'use strict';
  var I = {
    coin:   { say: 'gold', key: 'gold, cost', col: '#e0a800', svg: '<circle cx="12" cy="12" r="8.5" fill="#f2c230" stroke="#5a3d00" stroke-width="2"/><path d="M12 7.5v9M9.5 9.5h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4" fill="none" stroke="#5a3d00" stroke-width="1.6" stroke-linecap="round"/>' },
    reward: { say: 'gold earned', key: 'gold you earn', col: '#2f7a3a', svg: '<circle cx="10" cy="14" r="6.5" fill="#f2c230" stroke="#5a3d00" stroke-width="2"/><path d="M17 3v8M13 7h8" stroke="#2f7a3a" stroke-width="2.6" stroke-linecap="round"/>' },
    fist:   { say: 'damage', key: 'damage', col: '#c0261f', svg: '<path d="M6 10.5V8a1.8 1.8 0 013.6 0V7a1.8 1.8 0 013.6 0v.5a1.8 1.8 0 013.6 0v1a1.8 1.8 0 013.2 1.2V14a6 6 0 01-6 6h-2a6 6 0 01-6-6z" fill="#e8473d" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.6 8v3M13.2 7.5v3.5M16.8 8.5v3" stroke="#4a0a0a" stroke-width="1.4" stroke-linecap="round"/>' },
    ring:   { say: 'range', key: 'range', col: '#24548a', svg: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#24548a" stroke-width="2.2" stroke-dasharray="3.5 2.5"/><circle cx="12" cy="12" r="2.6" fill="#24548a"/>' },
    clock:  { say: 'fire rate', key: 'time between shots', col: '#6b4fa3', svg: '<circle cx="12" cy="13" r="8" fill="#ece6f7" stroke="#3a2a66" stroke-width="2"/><path d="M12 8.5V13l3 2" fill="none" stroke="#3a2a66" stroke-width="2" stroke-linecap="round"/><path d="M9 3h6" stroke="#3a2a66" stroke-width="2" stroke-linecap="round"/>' },
    snail:  { say: 'slow', key: 'slows bugs', col: '#7a5636', svg: '<path d="M3 18h15a3 3 0 003-3V8" fill="none" stroke="#3d2a10" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="12" r="5.5" fill="#d9a066" stroke="#3d2a10" stroke-width="2"/><path d="M10 12a2 2 0 112 2" fill="none" stroke="#3d2a10" stroke-width="1.5"/><path d="M19 8l-1.5-3M21 8l1-3" stroke="#3d2a10" stroke-width="1.5" stroke-linecap="round"/>' },
    splash: { say: 'splash', key: 'splash size', col: '#1b2a6b', svg: '<circle cx="12" cy="12" r="4" fill="#3b5bb8" stroke="#1b2a6b" stroke-width="1.8"/><g fill="#3b5bb8" stroke="#1b2a6b" stroke-width="1.2"><circle cx="4.5" cy="9" r="1.8"/><circle cx="19" cy="7" r="1.6"/><circle cx="18.5" cy="17" r="2"/><circle cx="6" cy="18" r="1.5"/></g>' },
    bug:    { say: 'targets', key: 'how many bugs', col: '#3a3a3a', svg: '<ellipse cx="12" cy="13" rx="5" ry="6" fill="#6b5a45" stroke="#111" stroke-width="1.8"/><path d="M7 9L3.5 7M7 13H3M7 17l-3.5 2M17 9l3.5-2M17 13h4M17 17l3.5 2M10 6l-1-3M14 6l1-3" stroke="#111" stroke-width="1.5" stroke-linecap="round"/>' },
    hourglass: { say: 'lasts', key: 'how long it lasts', col: '#8a5a00', svg: '<path d="M6 3h12M6 21h12M7.5 3c0 5 9 5 9 9s-9 4-9 9M16.5 3c0 5-9 5-9 9s9 4 9 9" fill="none" stroke="#5a3d00" stroke-width="2" stroke-linecap="round"/><path d="M9.5 19h5l-2.5-3z" fill="#e0a800"/>' },
    heart:  { say: 'health', key: 'lives or health', col: '#c0392b', svg: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0112 7.6 4.2 4.2 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="#e8473d" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/>' },
    eye:    { say: 'sees hidden', key: 'sees hidden bugs', col: '#5a3d8a', svg: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="#fff" stroke="#2a1a4a" stroke-width="2"/><circle cx="12" cy="12" r="3.4" fill="#5a3d8a"/>' },
    crown:  { say: 'bosses', key: 'bosses', col: '#b8860b', svg: '<path d="M3 18h18l-1.5-10-5 4L12 4l-2.5 8-5-4z" fill="#f2c230" stroke="#111" stroke-width="2" stroke-linejoin="round"/>' },
    wing:   { say: 'flyers', key: 'flyers', col: '#3d6f8f', svg: '<path d="M3 15c4-9 11-11 18-10-2 3-4 4-7 4 2 0 3 1 4 2-3 2-6 2-8 1 1 1 2 2 2 3-3 1-6 1-9 0z" fill="#cfe0ee" stroke="#1d3a52" stroke-width="1.8" stroke-linejoin="round"/>' },
    shell:  { say: 'shells', key: 'bugs with shells', col: '#5a4a3a', svg: '<path d="M3.5 16c0-6 3.8-10 8.5-10s8.5 4 8.5 10z" fill="#8a7a6a" stroke="#2b201a" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v10M7.5 8l1.5 8M16.5 8L15 16M3 16h18" stroke="#2b201a" stroke-width="1.6" stroke-linecap="round"/>' },
    // needed by the texts, not in the first list:
    push:   { say: 'push back', key: 'pushes bugs back', col: '#2f78c4', svg: '<path d="M20 12H6M11 6l-6 6 6 6" fill="none" stroke="#1d4f8a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' },
    flame:  { say: 'fire', key: 'fire, burning', col: '#e8590c', svg: '<path d="M12 21c-4 0-6.5-2.8-6.5-6.2 0-4 3.5-5.8 4-10.3 3 2 3.5 4.5 3 6.5 1.2-.8 2-2 2.2-3.4 2 1.8 3.8 4.3 3.8 7.2 0 3.4-2.5 6.2-6.5 6.2z" fill="#ff8a3d" stroke="#6a2a00" stroke-width="1.8" stroke-linejoin="round"/>' },
    stun:   { say: 'stun', key: 'stops the bug', col: '#c99700', svg: '<path d="M12 3l2 6.2h6.5l-5.2 3.8 2 6.2L12 15.4 6.7 19.2l2-6.2-5.2-3.8H10z" fill="#f2c230" stroke="#5a3d00" stroke-width="1.6" stroke-linejoin="round"/>' },
    wet:    { say: 'wet', key: 'wet bugs', col: '#2463b0', svg: '<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 01-12 0c0-3.4 3-6.5 6-11z" fill="#9fcae6" stroke="#1d4f8a" stroke-width="2" stroke-linejoin="round"/>' },
    crumb:  { say: 'crumbs', key: 'tree Crumbs', col: '#7a4a00', svg: '<path d="M4 8l8-5 9 4-1 11-10 3-7-5z" fill="#b8863b" stroke="#3d2a10" stroke-width="2" stroke-linejoin="round"/>' },   // v1.135.0 the tree's Crumbs (respec)
    ink:    { say: 'inked', key: 'inked or oiled', col: '#1b2a6b', svg: '<path d="M12 4c4 0 7 2.5 7 6 0 2-1 3-1 5s1 3 0 4-3 0-4-1-2-1-4 0-4 1-5 0 0-3 0-5-1-3-1-5c0-3.5 3-6 8-6z" fill="#1b2a6b" stroke="#0a1230" stroke-width="1.4"/>' },
    // v1.149.0 trouble bugs (the kit-aid chips)
    web:    { say: 'webs', key: 'webs a tower', col: '#555049', svg: '<g fill="none" stroke="#3b3a36" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/><path d="M12 6.5 15.9 8.1 17.5 12 15.9 15.9 12 17.5 8.1 15.9 6.5 12 8.1 8.1Z"/></g>' },
    stink:  { say: 'stink clouds', key: 'stink cloud', col: '#5b6630', svg: '<g fill="#b9c27a" stroke="#3f4720" stroke-width="1.8"><circle cx="8" cy="14" r="4.5"/><circle cx="15" cy="12" r="5"/><circle cx="12" cy="8" r="3.5"/></g><path d="M6 21c1-1 2-1 3 0s2 1 3 0 2-1 3 0" fill="none" stroke="#3f4720" stroke-width="1.6" stroke-linecap="round"/>' },
    jolt:   { say: 'clicks', key: 'jams a tower', col: '#9a7406', svg: '<path d="M13 2 5 13h6l-2 9 9-12h-6z" fill="#f2c230" stroke="#5a3d00" stroke-width="1.8" stroke-linejoin="round"/>' },
    gnaw:   { say: 'gnaws', key: 'gnaws a tower', col: '#8a4f18', svg: '<path d="M4 4h16v16H4z" fill="#f4ead3" stroke="#3b2a10" stroke-width="2"/><path d="M4 4a2.5 2.5 0 005 0 2.5 2.5 0 005 0" fill="#fff" stroke="#3b2a10" stroke-width="1.8"/><circle cx="12" cy="15" r="2" fill="none" stroke="#c7782a" stroke-width="2"/>' },
    spray:  { say: 'sprays', key: 'sprays towers', col: '#c0581a', svg: '<g fill="#e06e1c" stroke="#6a2a05" stroke-width="1.4"><circle cx="12" cy="12" r="3.5"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/></g>' }
  };
  function icon(k, px) {
    var d = I[k]; if (!d) return '{' + k + '}';
    return '<span class="si si-' + k + '" role="img" aria-label="' + d.say + '"><svg viewBox="0 0 24 24" width="' + (px || 16) + '" height="' + (px || 16) + '" aria-hidden="true">' + d.svg + '</svg></span>';
  }
  // the text with icons; numbers next to a red damage icon or a gold coin take its colour (bold), the rest stays ink
  function render(t, px) {
    return String(t).split(/(\{[a-z]+\})/).map(function (p) { var m = /^\{([a-z]+)\}$/.exec(p); return m ? icon(m[1], px) : p.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }).join('')
      .replace(/([+\-x×]?[\d.½]+%?)(\s*)(<span class="si si-(fist|coin|reward|heart|crumb)")/g, function (a, n, sp, sp2, k) { return '<b class="sn sn-' + k + '">' + n + '</b>' + sp + sp2; });
  }
  // v1.151.0 the icon key (How to play and the Library's Icons tab): every icon in I, its picture and its 2-4 words (key)
  function keyHTML() {
    return '<ul class="ikey">' + Object.keys(I).map(function (k) { return '<li data-ic="' + k + '"><span class="si si-' + k + '" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22">' + I[k].svg + '</svg></span><span>' + I[k].key + '</span></li>'; }).join('') + '</ul>';
  }
  // the words a screen reader reads (and the plain-text table): {fist} -> damage
  function words(t) { return String(t).replace(/\{([a-z]+)\}/g, function (a, k) { return I[k] ? I[k].say : k; }).replace(/\s+/g, ' ').trim(); }
  var API = { I: I, icon: icon, render: render, words: words, keyHTML: keyHTML };
  root.BugPathIcons = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
