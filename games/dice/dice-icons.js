// Pip Climb icon text (v1.137.0, offline-apps-design/pip-wording/README.md): 24 x 24 SVG, a 2 px near-black outline, one
// fill (Bug Path's stat-icon style). Each icon has a word for screen readers. Offline: no fonts, no requests.
// Text grammar (after.txt): {name} = an icon, {v} = "the die's number", {d5} = a die showing 5, {d4-6} = a die range,
// {dodd} / {deven} / {dany} = odd / even / any die. html(s) -> HTML with inline SVG; md(s) -> plain text for tables.
(function (root) {
  'use strict';
  var K = '#1a1a1a';
  function pips(n) {   // pip spots on a 24 box die face
    var P = { 1: [[12, 12]], 2: [[8, 8], [16, 16]], 3: [[7.5, 7.5], [12, 12], [16.5, 16.5]], 4: [[8, 8], [16, 8], [8, 16], [16, 16]],
      5: [[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]], 6: [[8, 7], [16, 7], [8, 12], [16, 12], [8, 17], [16, 17]] }[n] || [];
    return P.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.9" fill="' + K + '"/>'; }).join('');
  }
  var DIE = '<rect x="3" y="3" width="18" height="18" rx="4" fill="#fffdf6" stroke="' + K + '" stroke-width="2"/>';
  var I = {
    coin:    { say: 'gold', md: '🪙', svg: '<circle cx="12" cy="12" r="8.5" fill="#f2c230" stroke="#5a3d00" stroke-width="2"/><path d="M12 7.5v9M9.5 9.5h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4" fill="none" stroke="#5a3d00" stroke-width="1.6" stroke-linecap="round"/>' },
    fist:    { say: 'damage', md: '👊', svg: '<path d="M6 10.5V8a1.8 1.8 0 013.6 0V7a1.8 1.8 0 013.6 0v.5a1.8 1.8 0 013.6 0v1a1.8 1.8 0 013.2 1.2V14a6 6 0 01-6 6h-2a6 6 0 01-6-6z" fill="#e8473d" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.6 8v3M13.2 7.5v3.5M16.8 8.5v3" stroke="#4a0a0a" stroke-width="1.4" stroke-linecap="round"/>' },
    shield:  { say: 'block', md: '🛡️', svg: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.5V6z" fill="#7fa8d6" stroke="#14325a" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v12" stroke="#14325a" stroke-width="1.4"/>' },
    heart:   { say: 'heal', md: '❤️', svg: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0112 7.6 4.2 4.2 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="#e8473d" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/>' },
    maxhp:   { say: 'max health', md: '💗', svg: '<path d="M11 20s-7-4.4-7-9.5A4 4 0 0111 8a4 4 0 017 2.5c0 5.1-7 9.5-7 9.5z" fill="#f4a3a8" stroke="#4a0a0a" stroke-width="1.8" stroke-linejoin="round"/><path d="M18.5 2.5v6M15.5 5.5h6" stroke="#1d6b3c" stroke-width="2.4" stroke-linecap="round"/>' },
    hurt:    { say: 'lose health', md: '💔', svg: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0112 7.6 4.2 4.2 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="#5a1a1a" stroke="#1a0505" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 8l-1.5 4 3 1.5L12 18" fill="none" stroke="#fffdf6" stroke-width="1.6" stroke-linejoin="round"/>' },
    xp:      { say: 'XP', md: '⭐', svg: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#ffd34d" stroke="#5a3d00" stroke-width="1.8" stroke-linejoin="round"/>' },
    burn:    { say: 'burn', md: '🔥', svg: '<path d="M12 21c-4 0-6.5-2.7-6.5-6.3 0-3.4 2.4-5 3.5-8 1 1.6 1.4 2.8 1.4 4 1.3-1.6 2-4 1.6-7.7 3.8 2.3 6.5 6.4 6.5 11.4 0 3.8-2.7 6.6-6.5 6.6z" fill="#ff8a1f" stroke="#5a1d00" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 19c-1.6 0-2.6-1.1-2.6-2.6 0-1.5 1.2-2.4 1.8-3.8.9 1 2.4 2.2 2.4 3.9 0 1.5-.6 2.5-1.6 2.5z" fill="#ffd34d"/>' },
    corrode: { say: 'Corrode', md: '🧪', svg: '<path d="M12 3c3 4.4 6 7.6 6 11a6 6 0 01-12 0c0-3.4 3-6.6 6-11z" fill="#9bd14a" stroke="#253d05" stroke-width="2" stroke-linejoin="round"/><circle cx="10" cy="15" r="1.6" fill="#253d05"/><circle cx="14" cy="12.5" r="1" fill="#253d05"/>' },
    weak:    { say: 'Weak', md: '‹Weak›', svg: '<path d="M6 13V10.5a1.6 1.6 0 013.2 0V10a1.6 1.6 0 013.2 0v.5a1.6 1.6 0 013.2 0v3.5a5 5 0 01-5 5h-1.6A5 5 0 014 14z" fill="#c9b8e6" stroke="#2a1a4a" stroke-width="1.8" stroke-linejoin="round"/><path d="M19 4v7m-2.6-2.6L19 11l2.6-2.6" fill="none" stroke="#2a1a4a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
    dazed:   { say: 'Dazed', md: '‹Dazed›', svg: '<circle cx="12" cy="14" r="6.5" fill="#c9b8e6" stroke="#2a1a4a" stroke-width="1.8"/><path d="M6 6.5c2-2.5 5-2.5 6 0s4 2.5 6 0" fill="none" stroke="#2a1a4a" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 13.5l1.5 1.5M11 13.5l-1.5 1.5M13 13.5l1.5 1.5M14.5 13.5L13 15" stroke="#2a1a4a" stroke-width="1.3" stroke-linecap="round"/>' },
    clumsy:  { say: 'Clumsy', md: '‹Clumsy›', svg: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.5V6z" fill="#c9b8e6" stroke="#2a1a4a" stroke-width="2" stroke-linejoin="round"/><path d="M13 5l-2.5 5.5 3 1.5-2 6" fill="none" stroke="#2a1a4a" stroke-width="1.8" stroke-linejoin="round"/>' },
    frozen:  { say: 'Frozen', md: '‹Frozen›', svg: '<rect x="4" y="4" width="16" height="16" rx="3" fill="#cdeeff" stroke="#0e3a5a" stroke-width="2"/><path d="M8 8l3 3M14 7l2 2M7 15l2-2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' },
    mute:    { say: 'Mute', md: '‹Mute›', svg: '<path d="M4 6h13a3 3 0 013 3v4a3 3 0 01-3 3h-6l-4 3.5V16H4a0 0 0 010 0V6z" fill="#e6e1d8" stroke="' + K + '" stroke-width="2" stroke-linejoin="round"/><path d="M5 20L20 4" stroke="#b3201e" stroke-width="2.4" stroke-linecap="round"/>' },
    chill:   { say: 'Chill', md: '❄️', svg: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#1d6fa8" stroke-width="2.2" stroke-linecap="round"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" fill="none" stroke="#1d6fa8" stroke-width="1.6" stroke-linecap="round"/>' },
    shock:   { say: 'Shock', md: '⚡', svg: '<path d="M13.5 2.5L5 13.5h6l-1.5 8 8.5-11h-6z" fill="#ffe14d" stroke="#4a3a00" stroke-width="1.8" stroke-linejoin="round"/>' },
    bleed:   { say: 'Bleed', md: '🩸', svg: '<path d="M12 3c3 4.4 6 7.6 6 11a6 6 0 01-12 0c0-3.4 3-6.6 6-11z" fill="#b3201e" stroke="#3a0505" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 14.5a2.5 2.5 0 002.5 2.5" fill="none" stroke="#ff9a90" stroke-width="1.6" stroke-linecap="round"/>' },
    thorns:  { say: 'Thorns', md: '🌵', svg: '<path d="M3 15l3-6 2 5 3-8 2 8 3-6 2 6 3-5v8H3z" fill="#5d9b4a" stroke="#14300a" stroke-width="1.8" stroke-linejoin="round"/>' },
    fury:    { say: 'Fury', md: '💢', svg: '<path d="M4 12l4-1-2-4 4 1 2-4 2 4 4-1-2 4 4 1-4 2 2 4-4-1-2 4-2-4-4 1 2-4z" fill="#ff5a3c" stroke="#4a0a0a" stroke-width="1.6" stroke-linejoin="round"/>' },
    grudge:  { say: 'Grudge', md: '🌩️', svg: '<path d="M6.5 15a4 4 0 01-.4-8 5.5 5.5 0 0110.4 1.3A3.4 3.4 0 0117.5 15z" fill="#8b8f9c" stroke="' + K + '" stroke-width="1.8" stroke-linejoin="round"/><path d="M12.5 15l-2 3.5h3l-1.5 3" fill="none" stroke="#b3201e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    mana:    { say: 'mana', md: '🔷', svg: '<path d="M12 3l7 9-7 9-7-9z" fill="#5b7cff" stroke="#10205a" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.5l3.5 5.5" stroke="#cbd6ff" stroke-width="1.6" stroke-linecap="round"/>' },
    aura:    { say: 'Aura', md: '🌀', svg: '<circle cx="12" cy="12" r="8.5" fill="#d9ccff" stroke="#3a2a8a" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#3a2a8a" stroke-width="1.6" stroke-dasharray="2.5 2"/>' },
    guard:   { say: 'foe guard', md: '‹guard›', svg: '<path d="M5 20v-8a7 7 0 0114 0v8z" fill="#9aa0a8" stroke="' + K + '" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 13h7M12 13v5" stroke="' + K + '" stroke-width="1.8"/>' },
    pierce:  { say: 'through guard', md: '↣', svg: '<path d="M7 20v-7a5 5 0 0110 0v7z" fill="#cfd3d8" stroke="' + K + '" stroke-width="1.8"/><path d="M2 12h17m-3.5-3.5L19.5 12l-4 3.5" fill="none" stroke="#b3201e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
    reroll:  { say: 're-roll', md: '🔄', svg: '<path d="M18.5 9A7 7 0 006 7.5M5.5 15A7 7 0 0018 16.5" fill="none" stroke="' + K + '" stroke-width="2" stroke-linecap="round"/><path d="M5 4v4h4M19 20v-4h-4" fill="none" stroke="' + K + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
    dodge:   { say: 'dodge', md: '💨', svg: '<path d="M3 9h11a3 3 0 10-3-3M3 14h15a3 3 0 11-3 3M3 19h6" fill="none" stroke="#24548a" stroke-width="2.2" stroke-linecap="round"/>' },
    skip:    { say: 'foe skips', md: '💤', svg: '<path d="M5 6h6l-6 7h6M13 12h6l-6 7h6" fill="none" stroke="#24548a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
    turns:   { say: 'turns', md: '⏳', svg: '<path d="M6 3h12M6 21h12M7.5 3c0 5 9 5 9 9s-9 4-9 9M16.5 3c0 5-9 5-9 9s9 4 9 9" fill="none" stroke="#5a3d00" stroke-width="2" stroke-linecap="round"/><path d="M9.5 19h5l-2.5-3z" fill="#e0a800"/>' },
    grove:   { say: 'Grove pips', md: '🌿', svg: '<path d="M12 21V11M12 11c-5 0-7-3-7-7 4 0 7 2 7 7zM12 14c4 0 7-2.5 7-6.5-4 0-7 2-7 6.5z" fill="#7cc35a" stroke="#14300a" stroke-width="1.8" stroke-linejoin="round"/>' },
    key:     { say: 'key', md: '🔑', svg: '<circle cx="8" cy="12" r="4.5" fill="#f2c230" stroke="#5a3d00" stroke-width="2"/><path d="M12.5 12H21M18 12v3M15.5 12v2.5" stroke="#5a3d00" stroke-width="2" stroke-linecap="round"/>' },
    camp:    { say: 'camp', md: '⛺', svg: '<path d="M3 20L12 4l9 16z" fill="#e0a860" stroke="#3d2a10" stroke-width="2" stroke-linejoin="round"/><path d="M12 20l-3-6h6z" fill="#3d2a10"/>' },
    foe:     { say: 'foe', md: '👹', svg: '<path d="M5 10a7 7 0 0114 0v5l-2 2v3h-3v-2h-4v2H7v-3l-2-2z" fill="#a8d08d" stroke="' + K + '" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9.5" cy="11" r="1.6" fill="' + K + '"/><circle cx="14.5" cy="11" r="1.6" fill="' + K + '"/>' },
    v:       { say: 'the die', md: '🎲', svg: DIE + '<text x="12" y="16.2" text-anchor="middle" font-size="11" font-weight="700" font-family="system-ui,sans-serif" fill="' + K + '">?</text>' }
  };
  function die(n) { return DIE + pips(n); }
  function chip(label) { return '<rect x="1.5" y="3" width="21" height="18" rx="4" fill="#fffdf6" stroke="' + K + '" stroke-width="2"/><text x="12" y="15.8" text-anchor="middle" font-size="' + (label.length > 3 ? 7.5 : 10) + '" font-weight="700" font-family="system-ui,sans-serif" fill="' + K + '">' + label + '</text>'; }
  var FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  function tok(name) {   // -> { svg, say, md, w }
    var m;
    if (I[name]) return I[name];
    if ((m = /^d([1-6])$/.exec(name))) return { svg: die(+m[1]), say: 'a ' + m[1], md: FACE[+m[1]] };
    if ((m = /^d([1-6])-([1-6])$/.exec(name))) return { svg: chip(m[1] + '–' + m[2]), say: 'a die ' + m[1] + ' to ' + m[2], md: FACE[+m[1]] + '–' + FACE[+m[2]], w: 30 };
    if (name === 'dodd') return { svg: chip('odd'), say: 'an odd die', md: '🎲odd', w: 30 };
    if (name === 'deven') return { svg: chip('even'), say: 'an even die', md: '🎲even', w: 30 };
    if (name === 'dany') return { svg: chip('any'), say: 'any die', md: '🎲any', w: 30 };
    return null;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function html(s, size) {
    size = size || 18;
    return esc(s).replace(/\{([a-z0-9-]+)\}/g, function (all, n) {
      var t = tok(n); if (!t) return all;
      var w = Math.round(size * (t.w || 24) / 24);
      return '<svg class="pi" role="img" aria-label="' + t.say + '" width="' + w + '" height="' + size + '" viewBox="' + (t.w ? '-3 0 30 24' : '0 0 24 24') + '">' + t.svg + '</svg>';
    });
  }
  function md(s) { return s.replace(/\{([a-z0-9-]+)\}/g, function (all, n) { var t = tok(n); return t ? t.md : all; }).replace(/\|/g, '\\|'); }
  function say(s) { return s.replace(/\{([a-z0-9-]+)\}/g, function (all, n) { var t = tok(n); return t ? t.say : all; }); }
  // A short text as card HTML. o.v: the die's number in place of the ? die; o.cls: the class name ('Magician'): a part in
  // [Class, Class: ...] shows only to those classes (the user's Q2). ' \u00b7 ' starts a new line; 1×/turn is a tag.
  function only(s, cls) { return s.replace(/ ?\u00b7? ?\[([A-Z][a-z]+(?:, [A-Z][a-z]+)*): ([^\]]*)\]/g, function (all, who, what) { return cls && who.split(', ').indexOf(cls) >= 0 ? ' \u00b7 ' + what : ''; }); }
  function text(s, o) {
    o = o || {};
    var t = only(String(s), o.cls);
    return t.split(' \u00b7 ').map(function (l) {
      // a number and its icon never part (one nowrap span): '3 [fist]', '[corrode]+1'. \u0001 \u0002 mark it through html().
      l = l.replace(/(\u00bd?\{v\}[^\s{}]*|[^\s{}]*\d[^\s{}]*) (\{[a-z0-9-]+\})/g, '\u0001$1 $2\u0002').replace(/(\{[a-z0-9-]+\})([+\u2212-]?\d+)/g, '\u0001$1$2\u0002');
      var h = html(l, o.size || 18).replace(/(\d)\u00d7\/(turn|fight|run|cycle)/g, '<span class="wtag">$1\u00d7/$2</span>');
      if (o.v != null) h = h.replace(/<svg class="pi" role="img" aria-label="the die"[^]*?<\/svg>/g, '<b class="wv">' + o.v + '</b>');
      h = h.replace(/\u0001/g, '<span class="wn">').replace(/\u0002/g, '</span>');
      return '<span class="wl">' + h + '</span>';
    }).join('');
  }
  function sayAll(s, o) { return say(only(String(s), o && o.cls)).replace(/ \u00b7 /g, '. '); }
  // ---- v1.137.1 the lookup (was dice-ui.js wordsOf): a long text -> its short line, or null (it shows long). ----
  // 1. the text, with X read as the die ({v}); 2. a text the game built with other numbers (Long Trap's Dazed 3, the Long
  // Sword with its tree, Quest 2/9): the short line of the same text with the numbers moved over; 3. a text of several
  // sentences: the longest head with a line, then each sentence after it (a card + its quest, weapon mod and notch lines);
  // 4. the reward wrappers ('5+: <card>.', 'Once a fight, tap it: <card>.', '<artifact> No gear slot.').
  // Numbers: '{v}+2' is one slot (the die and its add); a plain number is a slot. Its n-th use in the long text is its
  // n-th use in the short line (not inside a {token}); if the counts differ, no line (it shows long, never a wrong number).
  var NUM = /\{v\}(?:\+(\d+))?|\{[a-z0-9-]+\}|\d+/g;
  // [{ v: the die?, n: number or the die's add, i: start, len }] (other {tokens} are not slots)
  function slots(s) {
    var o = [], m; NUM.lastIndex = 0;
    while ((m = NUM.exec(s))) { if (m[0].charAt(0) !== '{') o.push({ n: +m[0], i: m.index, len: m[0].length }); else if (/^\{v\}/.test(m[0])) o.push({ v: 1, n: +(m[1] || 0), i: m.index, len: m[0].length }); }
    return o;
  }
  function canon(s) { return s.replace(/\{v\}(?:\+\d+)?/g, '{v}').replace(/\d+/g, '#'); }
  var IDX = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function index(W) {
    var x = IDX && IDX.get(W); if (x) return x;
    x = {}; Object.keys(W).forEach(function (k) { var c = canon(k); if (!x[c]) x[c] = k; });
    if (IDX) IDX.set(W, x);
    return x;
  }
  // short line s, whose long text has slots a, for a text with slots b (same words): s with b's numbers, or null
  function renum(s, a, b) {
    var ss = slots(s), sv = ss.filter(function (x) { return x.v; }), av = a.filter(function (x) { return x.v; }), ed = [], seen = {};
    for (var k = 0; k < a.length; k++) {
      if (a[k].v) {
        if (a[k].n === b[k].n) continue;
        if (sv.length !== av.length) return null;
        var vi = av.indexOf(a[k]); ed.push({ i: sv[vi].i, len: sv[vi].len, t: '{v}' + (b[k].n ? '+' + b[k].n : '') });
        continue;
      }
      var n = a[k].n, j = seen[n] = (seen[n] || 0) + 1;
      if (n === b[k].n) continue;
      var sh = ss.filter(function (x) { return !x.v && x.n === n; });
      if (sh.length !== a.filter(function (x) { return !x.v && x.n === n; }).length) return null;
      ed.push({ i: sh[j - 1].i, len: sh[j - 1].len, t: String(b[k].n) });
    }
    ed.sort(function (x, y) { return y.i - x.i; }).forEach(function (e) { s = s.slice(0, e.i) + e.t + s.slice(e.i + e.len); });
    return s;
  }
  function look1(W, k) {
    if (W[k]) return W[k];
    if (W[k + '.']) return W[k + '.'];
    var c = index(W), L = c[canon(k)];
    if (!L && (L = c[canon(k + '.')])) k += '.';
    return L ? renum(W[L], slots(L), slots(k)) : null;
  }
  function look(W, k) {
    var x = look1(W, k); if (x) return x;
    var ps = k.split('. ');
    for (var h = ps.length - 1; h >= 1; h--) {   // the longest head with a line, then each sentence after it
      var o = [look1(W, ps.slice(0, h).join('. '))];
      if (!o[0]) continue;
      for (var i = h; i < ps.length && o; i++) { var y = look1(W, ps[i].replace(/\.$/, '')); if (y) o.push(y); else o = null; }
      if (o) return o.join(' \u00b7 ');
    }
    return null;
  }
  function find(W, t) {
    if (!W || !t) return null;
    var k = String(t).replace(/\bX\b/g, '{v}'), x = look(W, k), pre = '', suf = '', m;
    if (x) return x;
    if ((m = /^(.*?) (No gear slot(?:, no die)?\.)$/.exec(k))) { k = m[1]; suf = m[2]; }
    if ((m = /^(Once a fight, tap it|Takes [^:]{1,12}|Up|But|[^ :]{1,8}(?: dice)?): (.+)$/.exec(k)) && look(W, m[2].replace(/\.$/, ''))) { pre = m[1] + ': '; k = m[2]; }
    x = look(W, k.replace(/\.$/, '')) || look(W, k);
    return x ? pre + x + (suf ? ' \u00b7 ' + suf : '') : null;
  }
  // v1.137.2 does short line s keep the numbers of long text t (each as often; a {d5} die counts as 5)? A line the game
  // builds (the foe's next move, a foe die's sheet) shows only when it does; else the long text shows.
  function nums(s) { return (String(s).replace(/\{d([1-6])\}/g, ' $1 ').replace(/\{[a-z0-9-]+\}/g, ' ').match(/\d+/g) || []).sort().join(','); }
  function fits(t, s) { return !!s && nums(t) === nums(s); }
  // v1.137.2 a pact's line ('▲ up · ▼ down · [Magician: ▲ more · ▼ more]') split into { up, down } for the tree sheet's
  // Up and But rows. A class part keeps its class name in front ('Magician: 1 {reroll} a turn, not 2').
  function ud(w) {
    if (!w) return null;
    var o = { up: [], down: [] }, side = 'up', parts = [], d = 0, b = 0;
    for (var i = 0; i < w.length; i++) {   // ' · ' outside [ ] splits the parts
      var c = w.charAt(i); if (c === '[') d++; else if (c === ']') d--;
      if (!d && w.substr(i, 3) === ' \u00b7 ') { parts.push(w.slice(b, i)); b = i + 3; i += 2; }
    }
    parts.push(w.slice(b));
    parts.forEach(function (p) {
      var m = /^\[([^:\]]+): (.*)\]$/.exec(p);
      if (m) return m[2].split(' \u00b7 ').forEach(function (q) { var dn = /^\u25bc /.test(q); o[dn ? 'down' : 'up'].push(m[1] + ': ' + q.replace(/^[\u25b2\u25bc] /, '')); });
      if (/^\u25b2 /.test(p)) side = 'up'; else if (/^\u25bc /.test(p)) side = 'down';
      o[side].push(p.replace(/^[\u25b2\u25bc] /, ''));
    });
    var cap = function (a) { var s = a.join(' \u00b7 '); return s.charAt(0).toUpperCase() + s.slice(1); };
    return { up: cap(o.up), down: cap(o.down) };
  }
  var api = { I: I, tok: tok, html: html, md: md, say: say, text: text, sayAll: sayAll, only: only, find: find, fits: fits, ud: ud };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DiceIcons = api;
})(this);
