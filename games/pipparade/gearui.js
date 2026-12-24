// Pip Parade gear screens (v1.163.0; design offline-apps-design/block-quest/gear, option C): item art, tiles with a rarity
// mark (Common a circle, Rare a diamond, Epic a star), the Home gear row and stage tags, the gear sheet (slot, compare, bag),
// the win panel's loot card and the fight mark. ui.js owns the save and hands it over: PQGearUI.init(ctx),
// ctx = { g(), party(), lv(id), sk(id), open(stage), write(), refresh(), say(t) }.
(function (root) {
  'use strict';
  var GR = root.PQGear, PQ = root.PQ, H = PQ.HEROES, IT = GR.ITEMS;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function T(w) { return 'stroke="#3b2f5a" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"'; }
  var I = {
    toothpick: '<path d="M4 20 L20 4" ' + T(3.2) + '/><path d="M4 20 L20 4" stroke="#f3d7a0" stroke-width="1.8" stroke-linecap="round"/>',
    pencil: '<path d="M5 19 l2-6 9-9 4 4-9 9z" fill="#ffd36b" ' + T(1.4) + '/><path d="M5 19 l2-6 4 4z" fill="#f6e3c4" ' + T(1.4) + '/><path d="M14 6 l4 4" ' + T(1.4) + '/><path d="M16 4 l4 4 1-1-4-4z" fill="#ff8aa0" ' + T(1.4) + '/>',
    clothespin: '<rect x="9" y="3" width="3" height="18" rx="1.3" fill="#e8c58e" ' + T(1.4) + '/><rect x="12.4" y="3" width="3" height="18" rx="1.3" fill="#d7ad6e" ' + T(1.4) + '/><rect x="7.5" y="10" width="9" height="3" rx="1" fill="#9aa4b8" ' + T(1.4) + '/>',
    needle: '<path d="M5 19 L18 6" ' + T(2.6) + '/><path d="M5 19 L18 6" stroke="#dfe6f2" stroke-width="1.2"/><ellipse cx="18.5" cy="5.5" rx="2" ry="1.1" transform="rotate(-45 18.5 5.5)" fill="none" ' + T(1.4) + '/><path d="M18 6 C 22 10, 14 16, 19 21" fill="none" stroke="#e5484d" stroke-width="1.4"/>',
    crayon: '<path d="M6 18 l9-9 3 3-9 9z" fill="#8e4ec6" ' + T(1.4) + '/><path d="M15 9 l2-4 2 2-1 5z" fill="#c89bff" ' + T(1.4) + '/><path d="M8 15 l3 3" stroke="#fff" stroke-width="1.2"/>',
    fork: '<path d="M12 21 V11" ' + T(2.4) + '/><path d="M12 21 V11" stroke="#cfd6e4" stroke-width="1.1"/><path d="M8 3 v5 a4 4 0 0 0 8 0 V3" fill="none" ' + T(1.4) + '/><path d="M10.6 3 v5 M13.4 3 v5" ' + T(1.4) + '/>',
    ladle: '<path d="M16 3 L11 13" ' + T(2.4) + '/><path d="M16 3 L11 13" stroke="#cfd6e4" stroke-width="1.1"/><path d="M5 13 h11 a5.5 5.5 0 0 1 -11 0z" fill="#cfd6e4" ' + T(1.4) + '/><path d="M6.5 14 h8" stroke="#0f9b8e" stroke-width="1.6"/>',
    hammer: '<path d="M12 11 L7 21" ' + T(2.6) + '/><path d="M12 11 L7 21" stroke="#b07a3c" stroke-width="1.2"/><path d="M8 4 h10 v6 h-10 z" fill="#c9cfe0" ' + T(1.4) + '/><path d="M9 6 h8 M9 8 h8" stroke="#8b89a6" stroke-width=".8"/>',
    cork: '<path d="M6 12 a6 6 0 0 1 12 0 v2 H6z" fill="#d7ad6e" ' + T(1.4) + '/><rect x="4.5" y="14" width="15" height="3" rx="1.5" fill="#b8874a" ' + T(1.4) + '/><circle cx="10" cy="10" r=".9" fill="#8a5a2a"/><circle cx="14" cy="9" r=".8" fill="#8a5a2a"/>',
    pin: '<path d="M6 18 C 4 14, 10 6, 18 5 L 8 17" fill="none" ' + T(1.8) + '/><circle cx="6.5" cy="18" r="2.2" fill="none" ' + T(1.4) + '/><rect x="15" y="3.5" width="5" height="3.5" rx="1" fill="#f5c542" ' + T(1.4) + '/>',
    band: '<ellipse cx="12" cy="12" rx="8" ry="5" fill="none" stroke="#3b2f5a" stroke-width="3.4"/><ellipse cx="12" cy="12" rx="8" ry="5" fill="none" stroke="#e5484d" stroke-width="2"/>',
    sock: '<path d="M8 3 h7 v9 l3 4 a3 3 0 0 1 -3 5 l-6 -3 a4 4 0 0 1 -1 -3z" fill="#8da4ff" ' + T(1.4) + '/><path d="M8 6 h7" stroke="#fff" stroke-width="1.4"/><path d="M11 10 l-2 3 h3 l-2 3" fill="none" stroke="#ffd36b" stroke-width="1.4"/>',
    strainer: '<circle cx="10" cy="11" r="6" fill="#e8ecf4" ' + T(1.4) + '/><path d="M7 9 h6 M6.5 11 h7 M7 13 h6" stroke="#9aa4b8" stroke-width=".8"/><path d="M15.5 14.5 L21 20" ' + T(2.4) + '/><path d="M15.5 14.5 L21 20" stroke="#cfd6e4" stroke-width="1.1"/>',
    button: '<circle cx="12" cy="12" r="8" fill="#ff8aa0" ' + T(1.4) + '/><circle cx="12" cy="12" r="5.2" fill="none" stroke="#c94b66" stroke-width="1"/><circle cx="10.3" cy="10.3" r="1" fill="#3b2f5a"/><circle cx="13.7" cy="10.3" r="1" fill="#3b2f5a"/><circle cx="10.3" cy="13.7" r="1" fill="#3b2f5a"/><circle cx="13.7" cy="13.7" r="1" fill="#3b2f5a"/>',
    felt: '<rect x="4" y="6" width="16" height="12" rx="4" fill="#7fd38c" ' + T(1.4) + '/><path d="M6.5 9 h11 M6.5 12 h11 M6.5 15 h11" stroke="#2f8f46" stroke-width=".8" stroke-dasharray="1.5 1.5"/>',
    marble: '<circle cx="12" cy="12" r="8" fill="#5fd4c4" ' + T(1.4) + '/><path d="M7 14 C 10 8, 14 16, 17 10" fill="none" stroke="#3e63dd" stroke-width="2"/><circle cx="9" cy="8.5" r="1.8" fill="#fff" opacity=".85"/>',
    acorn: '<path d="M6 10 h12 a6 6 0 0 1 -12 0" fill="#d7ad6e" ' + T(1.4) + '/><path d="M5 10 a7 4.5 0 0 1 14 0z" fill="#8a5a2a" ' + T(1.4) + '/><path d="M12 5.5 V3" ' + T(1.4) + '/>',
    scarf: '<path d="M4 8 C 9 5, 15 5, 20 8 L 19 12 C 14 10, 10 10, 5 12z" fill="#ff8a8a" ' + T(1.4) + '/><path d="M14 11 l1 9 h3 l-1-9" fill="#e5484d" ' + T(1.4) + '/><path d="M7 8.3 v3 M10 7.4 v3 M13 7.2 v3" stroke="#fff" stroke-width="1"/>',
    tealight: '<rect x="5" y="13" width="14" height="6" rx="2" fill="#e8ecf4" ' + T(1.4) + '/><path d="M12 13 V11" ' + T(1.4) + '/><path d="M12 3 C 15 7, 15 10, 12 11 C 9 10, 9 7, 12 3z" fill="#ffb020" ' + T(1.4) + '/><path d="M12 6.5 C 13.3 8.5, 13 9.6, 12 10 C 11 9.6, 10.7 8.5, 12 6.5z" fill="#fff1b8"/>',
    goldthimble: '<path d="M7 19 L8 8 a4 4 0 0 1 8 0 L17 19z" fill="#f5c542" ' + T(1.4) + '/><rect x="6" y="18" width="12" height="2.6" rx="1.2" fill="#d18a0b" ' + T(1.4) + '/><g fill="#9a6406"><circle cx="10" cy="11" r=".7"/><circle cx="12" cy="10" r=".7"/><circle cx="14" cy="11" r=".7"/><circle cx="11" cy="13.5" r=".7"/><circle cx="13" cy="13.5" r=".7"/></g>',
    globe: '<circle cx="12" cy="10" r="7" fill="#dff1ff" ' + T(1.4) + '/><path d="M8 13 l2-3 2 2 2-4 2 5" fill="#fff" stroke="#8da4ff" stroke-width="1"/><path d="M6 17 h12 l1 4 H5z" fill="#8e4ec6" ' + T(1.4) + '/><circle cx="10" cy="7" r=".8" fill="#fff"/><circle cx="14.5" cy="8" r=".6" fill="#fff"/>',
    feather: '<path d="M18 3 C 8 5, 5 13, 6 19 C 13 18, 18 11, 18 3z" fill="#fff" ' + T(1.4) + '/><path d="M5 21 L15 8" ' + T(1.4) + '/><path d="M9 13 l4 1 M10.5 11 l4 .6" stroke="#c89bff" stroke-width="1"/>',
    // v1.175.0 world gear
    mitt: '<path d="M7 20 V10 a5 5 0 0 1 10 0 V20z" fill="#f28c28" ' + T(1.4) + '/><path d="M7 13 a3 3 0 0 1 -3 -3 a2 2 0 0 1 4 0" fill="#f28c28" ' + T(1.4) + '/><rect x="6" y="18" width="12" height="3" rx="1.2" fill="#ffe2b8" ' + T(1.2) + '/><path d="M9 12 h6 M9 15 h6" stroke="#b5560c" stroke-width=".9"/>',
    cap: '<path d="M4 15 a8 7 0 0 1 16 0z" fill="#8da4ff" ' + T(1.4) + '/><path d="M3 15 h18" ' + T(1.8) + '/><path d="M3 15 q1.5 2 3 0 q1.5 2 3 0 q1.5 2 3 0 q1.5 2 3 0 q1.5 2 3 0" fill="none" stroke="#3e63dd" stroke-width="1.1"/><circle cx="9" cy="11" r="1" fill="#fff"/><circle cx="14" cy="10" r="1" fill="#fff"/>',
    boot: '<path d="M7 3 h7 v10 l5 3 v4 H6z" fill="#f5d04a" ' + T(1.4) + '/><path d="M6 18 h13" stroke="#3b2f5a" stroke-width="1.4"/><path d="M11 6 l-2 3 h3 l-2 3" fill="none" stroke="#b86f00" stroke-width="1.2"/>',
    mask: '<path d="M4 10 q8 -4 16 0 v3 q-8 8 -16 0z" fill="#e8ecf4" ' + T(1.4) + '/><path d="M4 10 L1.5 8 M20 10 L22.5 8" ' + T(1.2) + '/><path d="M7 12 h10 M8 14.5 h8" stroke="#9aa4b8" stroke-width=".9"/>',
    soap: '<rect x="4" y="8" width="16" height="10" rx="4" fill="#ffd0e0" ' + T(1.4) + '/><circle cx="18" cy="6" r="2.2" fill="#e6f3ff" ' + T(1) + '/><circle cx="7" cy="5" r="1.4" fill="#e6f3ff" ' + T(1) + '/><path d="M7 11 q3 -1.5 6 0" stroke="#fff" stroke-width="1.2" fill="none"/>',
    file: '<path d="M6 20 L18 4" ' + T(3.2) + '/><path d="M6 20 L18 4" stroke="#cfd6e4" stroke-width="1.8" stroke-linecap="round"/><path d="M10 13.5 l1.5 1 M12 11 l1.5 1 M14 8.5 l1.5 1" stroke="#7d869c" stroke-width=".9"/><path d="M4 22 L7 18" stroke="#ff8aa0" stroke-width="3.2" stroke-linecap="round"/>',
    glow: '<rect x="9" y="3" width="6" height="18" rx="3" fill="#b8f5c8" ' + T(1.4) + '/><rect x="9" y="3" width="6" height="18" rx="3" fill="none" stroke="#46a758" stroke-width="3" opacity=".35"/><path d="M12 6 v12" stroke="#fff" stroke-width="1.4"/>'
  };
  var GIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="10" width="18" height="11" rx="2" fill="#7fd38c" stroke="#23703a" stroke-width="1.3"/><rect x="2" y="7" width="20" height="4.5" rx="1.5" fill="#a8e4b2" stroke="#23703a" stroke-width="1.3"/><path d="M12 7 V21" stroke="#e5484d" stroke-width="2.4"/><path d="M12 7 C 8 2, 5 6, 12 7 C 19 6, 16 2, 12 7z" fill="#ff8a8a" stroke="#c62f35" stroke-width="1.1"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3 a9 9 0 1 0 5 13 a7 7 0 1 1 -5 -13z" fill="currentColor" opacity=".6"/></svg>';
  var DUST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 l2.2 6.6 6.8.4-5.4 4.2 1.9 6.6L12 16l-5.5 3.8 1.9-6.6L3 9l6.8-.4z" fill="#c89bff" stroke="#6b4aa0" stroke-width="1.2" stroke-linejoin="round"/><circle cx="19" cy="4" r="1.4" fill="#c89bff"/><circle cx="4" cy="19" r="1.1" fill="#c89bff"/></svg>';
  var RC = { c: '#2f8f46', r: '#3e63dd', e: '#8e4ec6' };
  function icon(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[id] + '</svg>'; }
  // The rarity mark: shape and colour (Common a circle, Rare a diamond, Epic a star).
  function mark(r) {
    var p = r === 'c' ? '<circle cx="8" cy="8" r="5.5"/>' : r === 'r' ? '<path d="M8 1.8 L14.2 8 L8 14.2 L1.8 8z"/>' : '<path d="M8 1.2 l2 4.4 4.8.5-3.6 3.2 1 4.7L8 11.6 3.8 14l1-4.7L1.2 6.1 6 5.6z"/>';
    return '<svg class="rm" viewBox="0 0 16 16" aria-hidden="true"><g fill="' + RC[r] + '" stroke="#fff" stroke-width="1.4" stroke-linejoin="round">' + p + '</g></svg>';
  }
  function rname(id) { return GR.RAR[IT[id].r].name; }
  function slotName(k) { return k ? 'Trinket' : 'Tool'; }
  function rtag(id) { var r = IT[id].r; return '<span class="rtag r-' + r + '">' + mark(r) + GR.RAR[r].name + '</span>'; }
  function nameUp(g, id) { var u = g.own[id]; return IT[id].name + (u ? ' +' + u : ''); }
  function label(g, id) { return nameUp(g, id) + ', ' + rname(id) + ' ' + slotName(GR.slotOf(id)) + '. ' + GR.says(id, g.own[id]); }
  // A tile. o: { g (pips from g.own), up, sm, sel, on (a hero id: its small face), q (not found: '?'), btn (a button, data-gi), aria }
  function tile(id, o) {
    o = o || {};
    if (o.q) return '<span class="gt q' + (o.sm ? ' sm' : '') + '" role="img" aria-label="Not found yet">?</span>';
    var it = IT[id], u = o.g && o.g.own[id] != null ? o.g.own[id] : (o.up || 0), ups = '', k;
    for (k = 0; k < GR.MAX_UP; k++) ups += '<i class="' + (k < u ? 'on' : '') + '"></i>';
    var inner = '<span class="gi">' + icon(id) + '</span>' + mark(it.r) + '<span class="ups">' + ups + '</span>' + (o.on ? '<span class="onh">' + PQArt.svg(o.on) + '</span>' : '');
    var cls = 'gt r-' + it.r + (o.sm ? ' sm' : '') + (o.sel ? ' sel' : '');
    if (o.btn) return '<button type="button" class="' + cls + '" data-gi="' + id + '" aria-pressed="' + !!o.sel + '" aria-label="' + esc((o.g ? label(o.g, id) : it.name) + (o.on ? ' Worn by ' + H[o.on].name + '.' : '')) + '">' + inner + '</button>';
    return '<span class="' + cls + '"' + (o.aria === false ? ' aria-hidden="true"' : ' role="img" aria-label="' + esc(it.name + ', ' + rname(id)) + '"') + '>' + inner + '</span>';
  }

  // ---- numbers for the compare card: HP, the hero's skill (1 block, 3-chain) and auto hit with a set of worn items
  var DMG = { tuff0: 1, pip0: 1, pip1: 1, pip2: 1, nip0: 1, nip1: 1, nip2: 1, peg0: 1, peg1: 1, peg2: 1, zap0: 1, zap1: 1, zap2: 1 }, HEAL = { brew0: 1, brew2: 1 };
  function nums(hero, ids, g, lv, sk) {
    var s = GR.statsOf(hero, ids.filter(Boolean).map(function (x) { return [x, g.own[x] | 0]; }), sk), h = H[hero], m = PQ.lvMul(lv), key = hero + sk, q = h.sk[sk];
    var out = [{ t: h.name + ' HP', short: 'HP', n: Math.round(h.hp * m * (1 + s.hp)) }], cm = 1 + (PQ.AOE[key] ? s.aoe : s.one);
    [1, 3].forEach(function (n) {
      var base = Math.round(q.v[0] * PQ.MUL[n]), v = DMG[key] ? Math.round(base * m * (1 + s.dmg) * cm) : HEAL[key] ? Math.round(base * (1 + s.heal)) : null;
      if (v != null) out.push({ t: q.name + (n === 1 ? ' (1 block)' : ' (3-chain)'), short: q.name, n: v });
    });
    out.push({ t: 'Auto hit', short: 'Hit', n: Math.round(h.hit * m * (1 + s.dmg) * (1 + s.auto)) });
    return out;
  }
  var NUMS = { hp: 1, dmg: 1, aoe: 1, one: 1, heal: 1, auto: 1 };
  function effect(id, g) { return id && (!NUMS[IT[id].stat] || IT[id].for) ? GR.says(id, g.own[id]) : ''; }

  var C = null, st = { view: 'slot', hero: 'pip', slot: 0, pick: null, tab: 'all', from: 'slot' }, opener = null;
  function g() { return C.g(); }
  // Why a hero can't wear an item now, in words, or ''.
  function block(hero, id) {
    var y = GR.why(g(), hero, id, C.party());
    return y === 'hero' ? H[IT[id].for].name + ' only' : y === 'epic' ? '1 Epic per party' : y === 'none' ? 'Not found' : '';
  }
  function chip(hero, slot, id) {
    var G = g(), w = GR.wornBy(G, id), cur = (G.on[hero] || [])[slot], b = block(hero, id);
    if (cur === id) return '<span class="gch on">On</span>';
    if (b) return '<span class="gch eq">' + (b === '1 Epic per party' ? '1 Epic' : esc(b)) + '</span>';
    if (IT[id].for && !GR.works(id, hero, C.sk(hero))) return '<span class="gch eq">Needs ' + esc(H[hero].sk[IT[id].skill].name) + '</span>';
    if (w && w !== hero) return '<span class="gch eq">On ' + H[w].name + '</span>';
    var a = (G.on[hero] || [null, null]).slice(), bb = a.slice(); bb[slot] = id;
    var na = nums(hero, a, G, C.lv(hero), C.sk(hero)), nb = nums(hero, bb, G, C.lv(hero), C.sk(hero));
    for (var i = 0; i < na.length; i++) if (nb[i].n !== na[i].n) { var d = nb[i].n - na[i].n; return '<span class="gch ' + (d > 0 ? 'up' : 'dn') + '">' + esc(na[i].short) + ' ' + (d > 0 ? '+' : '') + d + '</span>'; }
    return effect(id, G) ? '<span class="gch up">New effect</span>' : '<span class="gch eq">Same</span>';
  }

  // ---- Home: stage tags, the day line, the gear row
  // v1.175.0 worlds: a world's stages 1-4 share one drop a day, its boss stage has its own (PQGear.worldLoot).
  function stageTag(i) { return GR.wonToday(g(), i) ? '<span class="today done">' + MOON + '+' + GR.REPEAT_XP + ' XP</span>' : GR.worldLoot(g(), i) ? '<span class="today ready">' + GIFT + 'Loot</span>' : '<span class="today">Full XP</span>'; }
  function stageSays(i) { return GR.wonToday(g(), i) ? ', played today: plus ' + GR.REPEAT_XP + ' XP' : GR.worldLoot(g(), i) ? ', loot ready today' + (GR.isBoss(i) ? ' (the boss drop)' : ' (this world\u2019s drop)') : ', full XP; this world\u2019s loot is taken today'; }
  // v1.175.1 the world card: how many of the world's 2 drops are still open today (its first win, its boss).
  function worldTag(w) {
    var G = g(), a = w * GR.BOSS_N, b = a + GR.BOSS_N - 1, n = (C.open(a) && GR.worldLoot(G, a) ? 1 : 0) + (C.open(b) && !GR.wonToday(G, b) ? 1 : 0);
    return { html: n ? '<span class="today ready">' + GIFT + 'Loot \u00d7' + n + '</span>' : '<span class="today done">' + MOON + 'Looted</span>',
      says: n ? n + ' loot drop' + (n > 1 ? 's' : '') + ' left today' : 'today\u2019s loot taken' };
  }
  function dayNote() {
    var n = g().won.length;
    return n ? '<b>Today:</b> ' + n + ' stage' + (n > 1 ? 's' : '') + ' done: +' + GR.REPEAT_XP + ' XP there. New loot at midnight.' : '<b>Today:</b> each world drops gear twice: its first win, and its boss. Each world drops its own gear more often.';
  }
  function partySorted() { return C.party().slice().sort(function (a, b) { return H[a].role - H[b].role; }); }
  function gearRow() {
    var G = g(), party = partySorted(), ep = [];
    var html = party.map(function (h) {
      var on = G.on[h] || [null, null];
      return '<div class="pc gr c-' + h + '"><span class="face">' + PQArt.svg(h) + '</span>' + [0, 1].map(function (k) {
        var id = on[k];
        if (id && IT[id].r === 'e') ep.push(h);
        return '<button type="button" class="gs" data-gslot="' + h + ':' + k + '" aria-label="' + H[h].name + ' ' + slotName(k) + ': ' + esc(id ? label(G, id) : 'empty. Tap to pick') + '">' +
          (id ? tile(id, { g: G, sm: 1, aria: false }) : '<span class="gt sm empty" aria-hidden="true">+</span>') + '<small>' + slotName(k) + '</small></button>';
      }).join('') + '</div>';
    }).join('');
    return html + (ep.length > GR.EPIC_MAX ? '<p class="gwarn">' + ep.length + ' Epics in the party: only ' + H[ep[0]].name + '\u2019s works. 1 Epic per party.</p>' : '');
  }

  // ---- the sheet
  function dust() { return '<span class="dust" aria-label="' + g().dust + ' dust"><i>' + DUST + '</i>' + g().dust + '</span>'; }
  function head(title, h) { return '<div class="grab" aria-hidden="true"></div><div class="gh">' + (h ? '<span class="face">' + PQArt.svg(h) + '</span>' : '') + '<h2 id="gs-h">' + esc(title) + '</h2>' + dust() + '<button class="gb sm" type="button" data-gclose aria-label="Close">\u2715</button></div>'; }
  function slotView() {
    var G = g(), h = st.hero, on = G.on[h] || [null, null], ids = GR.IDS.filter(function (id) { return GR.slotOf(id) === st.slot; });
    ids = ids.filter(function (id) { return G.own[id] != null; }).concat(ids.filter(function (id) { return G.own[id] == null; }));
    var p = st.pick && G.own[st.pick] != null ? st.pick : null, b = p ? block(h, p) : '', cur = on[st.slot];
    var sel = '<div class="sl" role="group" aria-label="Slot">' + [0, 1].map(function (k) {
      return '<button type="button" data-gslotsel="' + k + '" aria-pressed="' + (k === st.slot) + '">' + (on[k] ? tile(on[k], { g: G, aria: false }) : '<span class="gt empty" aria-hidden="true">+</span>') +
        '<span><b>' + slotName(k) + '</b>' + (on[k] ? esc(nameUp(G, on[k])) : 'Empty') + '</span></button>'; }).join('') + '</div>';
    var grid = '<div class="ggrid">' + ids.map(function (id) {
      if (G.own[id] == null) return '<div class="cell">' + tile(id, { q: 1 }) + '<span class="gch eq">?</span></div>';
      var w = GR.wornBy(G, id);
      return '<div class="cell">' + tile(id, { g: G, btn: 1, sel: id === p, on: w }) + chip(h, st.slot, id) + '</div>';
    }).join('') + '</div>';
    var info = p ? '<p class="gsay"><b>' + esc(nameUp(G, p)) + '</b> ' + rtag(p) + ' ' + esc(GR.says(p, G.own[p])) + (b ? '. <em>' + esc(b) + '.</em>' : '') + '</p>'
      : '<p class="gsay">' + (GR.found(G) ? 'Tap an item to see it.' : 'No gear yet. Each stage\u2019s first win today drops one.') + '</p>';
    var act = p === cur && p ? '<button class="gb" type="button" data-goff>Take off</button>' : '<button class="gb go" type="button" data-gwear' + (p && !b ? '' : ' disabled') + '>' + (p ? 'Wear ' + esc(IT[p].name) : 'Wear') + '</button>';
    return head(H[h].name + ' \u00b7 ' + slotName(st.slot), h) + sel + grid + info + '<div class="row2">' + act +
      '<button class="gb" type="button" data-gcmp' + (p && p !== cur && !b ? '' : ' disabled') + '>Compare</button><button class="gb" type="button" data-gbag>Bag</button></div>';
  }
  function cmpView() {
    var G = g(), h = st.hero, a = (G.on[h] || [null, null]).slice(), b = a.slice(), old = a[st.slot], p = st.pick; b[st.slot] = p;
    var na = nums(h, a, G, C.lv(h), C.sk(h)), nb = nums(h, b, G, C.lv(h), C.sk(h));
    var side = function (id) { return '<div>' + (id ? tile(id, { g: G }) + '<b>' + esc(nameUp(G, id)) + '</b>' + rtag(id) + '<span>' + esc(GR.says(id, G.own[id])) + '</span>' : '<span class="gt empty" aria-hidden="true">+</span><b>Empty</b>') + '</div>'; };
    var rows = na.map(function (r, i) {
      var d = nb[i].n - r.n;
      return '<tr><td>' + esc(r.t) + '</td><td>' + r.n + '</td><td><span class="gch ' + (d > 0 ? 'up' : d < 0 ? 'dn' : 'eq') + '">' + nb[i].n + (d ? ' ' + (d > 0 ? '+' : '') + d : ' same') + '</span></td></tr>';
    }).join('');
    var ea = effect(old, G), eb = effect(p, G);
    return head('Compare', h) + '<div class="cmp"><div class="vs">' + side(old) + '<span class="arrow" aria-hidden="true">\u2192</span>' + side(p) + '</div>' +
      '<table><caption class="sr-only">' + esc(H[h].name) + ': now and with ' + esc(IT[p].name) + '</caption>' + rows + '</table>' +
      (ea || eb ? '<p class="note2">' + (ea ? 'Now: ' + esc(ea) + '. ' : '') + (eb ? 'New: ' + esc(eb) + '.' : '') + '</p>' : '') +
      (old ? '<p class="note2">The ' + esc(IT[old].name) + ' goes back to the bag' + (G.own[old] ? ', with its +' + G.own[old] : '') + '.</p>' : '') +
      '<div class="row2"><button class="gb go" type="button" data-gwear>Wear ' + esc(IT[p].name) + '</button><button class="gb" type="button" data-gback>Back</button></div></div>';
  }
  function bagView() {
    var G = g(), ids = GR.IDS.filter(function (id) { return st.tab === 'all' || IT[id].slot === st.tab; }), p = st.pick && G.own[st.pick] != null ? st.pick : null;
    var tabs = '<div class="tabs" role="group" aria-label="Show">' + [['all', 'All ' + GR.found(G) + '/' + GR.IDS.length], ['tool', 'Tools'], ['trinket', 'Trinkets']].map(function (t) {
      return '<button type="button" data-gtab="' + t[0] + '" aria-pressed="' + (st.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var det = '';
    if (p) {
      var u = G.own[p], c = GR.cost(G, p), w = GR.wornBy(G, p);
      det = '<div class="det">' + tile(p, { g: G }) + '<h3>' + esc(nameUp(G, p)) + ' ' + rtag(p) + '</h3><p>' + slotName(GR.slotOf(p)) + (IT[p].for ? ', ' + H[IT[p].for].name + ' only' : '') + '. ' + esc(GR.says(p, u)) + '.</p>' +
        '<p class="lv">' + [0, 1, 2].map(function (k) { var t = '+' + k + ' ' + esc(GR.says(p, k).replace(/^.*?([-+]?[0-9.]+%?( s)?)$/, '$1')); return k === u ? '<b>' + t + '</b>' : t; }).join(' \u00b7 ') + (w ? ' \u00b7 on ' + H[w].name : '') + '</p>' +
        '<div class="uprow"><button class="gb go" type="button" data-gup' + (c != null && G.dust >= c ? '' : ' disabled') + '>' + (c == null ? 'Top: +' + GR.MAX_UP : 'Make it +' + (u + 1) + ' \u00b7 ' + c + ' dust') + '</button></div></div>';
    }
    return head('Bag') + tabs + det + '<div class="bag">' + ids.map(function (id) { return G.own[id] == null ? tile(id, { q: 1 }) : tile(id, { g: G, btn: 1, sel: id === p, on: GR.wornBy(G, id) }); }).join('') + '</div>' +
      '<p class="gsay">A small face: who wears it. ? is not found yet. Doubles melt into dust: Common ' + GR.RAR.c.melt + ', Rare ' + GR.RAR.r.melt + ', Epic ' + GR.RAR.e.melt + '. +1 costs ' + GR.UP_COST[0] + ', +2 costs ' + GR.UP_COST[1] + '.</p>' +
      (st.from === 'slot' ? '<div class="row2"><button class="gb" type="button" data-gback>Back</button></div>' : '');
  }
  function render(focus) {
    var sh = $('gsheet'); if (!sh) return;
    sh.innerHTML = st.view === 'cmp' ? cmpView() : st.view === 'bag' ? bagView() : slotView();
    var f = focus && sh.querySelector(focus); if (!f) f = sh.querySelector('[aria-pressed="true"][data-gi]') || sh.querySelector('button:not([disabled])'); if (f) f.focus();
  }
  function open(hero, slot, pick) { opener = document.activeElement; st = { view: 'slot', hero: hero, slot: slot | 0, pick: pick || null, tab: 'all', from: 'slot' }; show(); }
  function openBag() { opener = document.activeElement; st = { view: 'bag', hero: partySorted()[0], slot: 0, pick: null, tab: 'all', from: 'home' }; show(); }
  function show() { $('gdim').hidden = false; $('gsheet').hidden = false; render(); }
  function close() { if (!$('gsheet') || $('gsheet').hidden) return; $('gdim').hidden = true; $('gsheet').hidden = true; C.refresh(); if (opener && document.body.contains(opener)) opener.focus(); }
  function isOpen() { return !!$('gsheet') && !$('gsheet').hidden; }
  // "Wear it" on the win panel: the item's own hero for an Epic Tool, else the first party hero with that slot empty.
  function openFor(id) {
    var k = GR.slotOf(id), party = partySorted(), G = g(), h = IT[id].for || party.filter(function (x) { return !(G.on[x] || [])[k]; })[0] || party[0];
    open(h, k, id);
  }
  function click(e) {
    var t = e.target.closest('button'); if (!t || t.disabled) return;
    var G = g(), A = function (n) { return t.hasAttribute(n); }, focus = null;
    if (A('data-gclose')) { close(); return; }
    if (A('data-gslotsel')) { st.slot = +t.getAttribute('data-gslotsel'); st.pick = null; focus = '[data-gslotsel="' + st.slot + '"]'; }
    else if (A('data-gi')) { var id = t.getAttribute('data-gi'); st.pick = st.pick === id && st.view === 'slot' ? null : id; focus = '[data-gi="' + id + '"]'; }
    else if (A('data-gwear')) {
      if (GR.wear(G, st.hero, st.slot, st.pick, C.party())) { C.write(); C.say(H[st.hero].name + ' wears ' + IT[st.pick].name + '.'); }
      st.view = 'slot'; focus = '[data-gi="' + st.pick + '"]';
    }
    else if (A('data-goff')) { var was = (G.on[st.hero] || [])[st.slot]; GR.wear(G, st.hero, st.slot, null, C.party()); C.write(); C.say(H[st.hero].name + ' takes off ' + IT[was].name + '.'); focus = '[data-gi="' + was + '"]'; }
    else if (A('data-gcmp')) { st.view = 'cmp'; }
    else if (A('data-gback')) { st.view = 'slot'; st.from = 'slot'; } // compare, or the bag opened from a slot: back to the slot
    else if (A('data-gbag')) { st.view = 'bag'; st.from = 'slot'; st.pick = null; }
    else if (A('data-gtab')) { st.tab = t.getAttribute('data-gtab'); focus = '[data-gtab="' + st.tab + '"]'; }
    else if (A('data-gup')) { if (GR.upgrade(G, st.pick)) { C.write(); C.say(IT[st.pick].name + ' is +' + G.own[st.pick] + '.'); } focus = '[data-gup]'; }
    else return;
    render(focus);
  }

  // ---- the win panel: the loot card. r = PQGear.award(...); won, stage, stars as the fight ended.
  function loot(r, won, stage, stars) {
    var G = g();
    if (!r) return '';
    if (r.got) {
      var id = r.got.id, it = IT[id], rib = r.kind === 'repeat' ? 'Lucky drop' : 'First win today' + (r.kind === 'boss' || r.kind === 'boss5' ? ' \u00b7 boss' : r.kind === 'fresh3' ? ' \u00b7 3 stars' : '');
      return '<div class="loot r-' + it.r + '" role="group" aria-label="' + esc((r.got.fresh ? 'New gear: ' : 'Gear you have: ') + it.name + ', ' + rname(id) + ' ' + slotName(GR.slotOf(id))) + '"><span class="giftb" aria-hidden="true">' + GIFT + '</span><span class="ribbon">' + rib + '</span>' +
        tile(id, { g: G, aria: false }) + '<h3>' + esc(it.name) + (r.got.fresh ? '<span class="new">NEW</span>' : '') + '</h3><p>' + rtag(id) + ' \u00b7 ' + slotName(GR.slotOf(id)) + (it.for ? ' \u00b7 ' + H[it.for].name + ' only' : '') + (it.home && it.home.indexOf(PQ.STAGES[stage].w) >= 0 ? ' \u00b7 ' + esc(PQ.WORLDS[PQ.STAGES[stage].w].name) + ' gear' : '') + '</p>' +
        (r.got.fresh ? '<p>' + esc(GR.says(id, 0)) + '</p>' : '<p>You have it: melts into <b>+' + r.got.dust + ' dust</b> (' + G.dust + ' now).</p>') + '</div>';
    }
    if (won && r.kind === 'repeat') {
      var left = []; for (var i = 0; i < PQ.STAGES.length; i++) if (GR.worldLoot(G, i) && C.open(i) && (GR.isBoss(i) || left.indexOf(PQ.WORLDS[PQ.STAGES[i].w].name) < 0)) left.push(GR.isBoss(i) ? PQ.WORLDS[PQ.STAGES[i].w].name + ' boss' : PQ.WORLDS[PQ.STAGES[i].w].name);
      return '<div class="loot small"><p><b>Played today.</b> No loot this time: +' + r.xp + ' XP each. ' + (left.length ? 'Loot is ready on ' + esc(left.join(', ')) + '.' : 'New loot at midnight.') + '</p></div>';
    }
    if (!won && r.xp === GR.REPEAT_XP) return '<div class="loot small"><p><b>Played today:</b> +' + r.xp + ' XP each. The first win today still drops gear.</p></div>';
    return '';
  }
  // The fight: one rarity mark on the hero card (the best worn), and the Epic glow under the hero (S.gm, kept in the run).
  function fightMark(S, hero) { var r = S.gm && S.gm[hero]; return r ? '<span class="gmk" aria-hidden="true">' + mark(r) + '</span>' : ''; }
  function marks(party) { var o = {}, G = g(); party.forEach(function (h) { var b = GR.best(G, h); if (b) o[h] = b; }); return o; }

  function init(ctx) {
    C = ctx;
    var m = document.querySelector('main.pq');
    m.insertAdjacentHTML('beforeend', '<div class="gdim" id="gdim" hidden></div><div class="gsheet" id="gsheet" role="dialog" aria-modal="true" aria-labelledby="gs-h" hidden></div>');
    $('gsheet').addEventListener('click', click);
    $('gdim').addEventListener('click', close);
  }
  root.PQGearUI = { init: init, icon: icon, mark: mark, tile: tile, rtag: rtag, nums: nums, stageTag: stageTag, stageSays: stageSays, worldTag: worldTag, dayNote: dayNote, gearRow: gearRow,
    open: open, openBag: openBag, openFor: openFor, close: close, isOpen: isOpen, loot: loot, fightMark: fightMark, marks: marks, GIFT: GIFT, DUST: DUST, st: function () { return st; } };
})(this);
