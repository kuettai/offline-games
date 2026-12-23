// Pip Parade Library and the short How to play (v1.145.0; design offline-apps-design/block-quest/library).
// Only builds HTML: ui.js owns the views, the save and the clicks. Every number comes from the PQ tables (HEROES, FOES,
// CHARMS, STAGES, MUL, SK_LV, BLOCKED, GAIN, METER, LANE, TUNE, RAGE, STAR_HP, CAP, ULT), so a tune never leaves old text.
// Tabs: Heroes, Foes (the boss with a gold tag), Big hits (each wind-up and its answer), Blocks, Charms, Gear (v1.163.0: ctx.gear, PQGear).
// Shut entries are '?' tiles: a hero until its stars, a foe (and its big hit) until a stage with it is open. No new save field.
// ctx = { stars, stageOpen(i), level(id), xp(id), gear (save.gear; none: no Gear tab count) }.
(function (root) {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis; // the page, or a test that sets globalThis.PQ / PQArt
  var PQ = G.PQ, A = function (id) { return G.PQArt.svg(id); };
  var H = PQ.HEROES, FO = PQ.FOES, CH = PQ.CHARMS, ST = PQ.STAGES;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function fill(t, v) { return t.replace(/\{(\d)\}/g, function (m, i) { return v[i]; }); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var FOE_KEYS = Object.keys(FO), BIGS = FOE_KEYS.filter(function (k) { return FO[k].big; });
  var GUARDS = [], LIDS = [];
  PQ.ALL.forEach(function (id) { H[id].sk.forEach(function (q) { if (q.guard) GUARDS.push([id, q.name]); if (q.lid) LIDS.push([id, q.name]); }); });
  var QUARTER = PQ.BLOCKED === 0.25 ? '¼' : pct(PQ.BLOCKED);

  function mini(c, n, gold) { var s = ''; for (var i = 0; i < n; i++) s += '<span class="mini ' + c + (gold ? ' gold' : '') + '"></span>'; return s; }
  function who(list) { return '<div class="who">' + list.map(function (x) { return '<span><i>' + A(x[0]) + '</i>' + esc(H[x[0]].name + ' ' + x[1]) + '</span>'; }).join('') + '</div>'; }

  // ---- the short How to play (6 lines and a way into the Library)
  function how() {
    var line = function (ic, t) { return '<div class="hl2"><span class="ic2" aria-hidden="true">' + ic + '</span><p>' + t + '</p></div>'; };
    return '<section class="pc how2">' +
      line(A('king'), 'Win every wave. Beat the <b>' + esc(FO.king.name) + '</b> in the ' + esc(ST[ST.length - 1].name) + '.') +
      line(mini('pip', 1), 'Tap a block: its hero uses a skill.') +
      line(mini('peg', 2) + '<span class="gap"></span>' + mini('brew', 3, 1), '2 in a row <b>x' + PQ.MUL[2] + '</b>. 3 in a row <b>x' + PQ.MUL[3] + '</b> + bonus.') +
      line('<span class="redbar"><i></i></span>', 'Red bar? Tap a <b>guard</b> block. The hit drops to <b>' + QUARTER + '</b>.') +
      line(A('light'), 'Blocks fill the <b>charm</b>. At ' + PQ.METER + ', tap it.') +
      line(A('star'), 'All 3 stand: 2 stars. ' + pct(PQ.STAR_HP) + ' HP too: 3.') +
      '<button class="gb go more" type="button" data-lib="heroes">Library: every hero, foe and skill</button></section>' +
      '<p class="keys">Keys: 1-8 block · C charm · P pause</p>';
  }

  // ---- what is open
  function heroOpen(ctx, id) { return ctx.stars >= PQ.UNLOCK[id]; }
  function foeOpen(ctx, k) { for (var i = 0; i < ST.length; i++) if (ctx.stageOpen(i) && ST[i].waves.some(function (w) { return w.indexOf(k) >= 0; })) return true; return false; }
  function firstRoom(k) { for (var i = 0; i < ST.length; i++) if (ST[i].waves.some(function (w) { return w.indexOf(k) >= 0; })) return ST[i].name; return ''; }
  function rooms(k) { return ST.filter(function (s) { return s.waves.some(function (w) { return w.indexOf(k) >= 0; }); }).map(function (s) { return s.name; }); }
  function counts(ctx) {
    return { heroes: [PQ.ALL.filter(function (id) { return heroOpen(ctx, id); }).length, PQ.ALL.length],
      foes: [FOE_KEYS.filter(function (k) { return foeOpen(ctx, k); }).length, FOE_KEYS.length],
      big: [BIGS.filter(function (k) { return foeOpen(ctx, k); }).length, BIGS.length],
      blocks: [3, 3], charms: [Object.keys(CH).length, Object.keys(CH).length], gear: ctx.gear && G.PQGear ? [G.PQGear.found(ctx.gear), G.PQGear.IDS.length] : [0, 0] };
  }
  function seen(ctx) { var c = counts(ctx), a = 0, b = 0; for (var k in c) { a += c[k][0]; b += c[k][1]; } return [a, b]; }
  var TABS = [['heroes', 'Heroes'], ['foes', 'Foes'], ['big', 'Big hits'], ['blocks', 'Blocks'], ['charms', 'Charms'], ['gear', 'Gear']];

  function lock(need) { return '<div class="pc tile lock" aria-label="Not open yet: ' + esc(need) + '"><span class="q" aria-hidden="true">?</span><b aria-hidden="true">?</b><small>' + esc(need) + '</small></div>'; }
  function tile(kind, k, name, sub, on, tag) {
    return '<button class="pc tile' + (on ? ' on' : '') + '" type="button" data-card="' + k + '" aria-pressed="' + !!on + '"><span class="face">' + A(k) + '</span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small>' + (tag || '') + '</button>';
  }

  // ---- Heroes
  function heroList(ctx, sel) {
    var ids = PQ.ALL.filter(function (id) { return heroOpen(ctx, id); }).concat(PQ.ALL.filter(function (id) { return !heroOpen(ctx, id); }));
    return '<div class="tiles">' + ids.map(function (id) {
      return heroOpen(ctx, id) ? tile('hero', id, H[id].name, H[id].job + ' · Lv ' + ctx.level(id), id === sel) : lock(PQ.UNLOCK[id] + ' stars to open');
    }).join('') + '</div><p class="lnote">Heroes get XP every stage, won or lost. Skill 2 opens at Lv ' + PQ.SK_LV[1] + ', skill 3 at Lv ' + PQ.SK_LV[2] +
      '. After each wave the party heals <b>' + pct(PQ.TUNE.rest) + '</b>.</p>' + capNote();
  }
  // The Captain: one note, shown under the hero list and in Blocks.
  function capNote() {
    return '<p class="lnote capn"><span class="crown" aria-hidden="true">' + A('crown') + '</span><b>Captain:</b> crown 1 hero at Lv ' + PQ.CAP.lv + '+ before a stage. Its blocks come a bit more often (' + pct(PQ.CAP.share) +
      '). Use ' + PQ.CAP.bar + ' of them: a <b>gold block</b> drops in. Tap it: the hero\'s <b>Ultimate</b>. It takes a lane slot, never chains and does not fill the charm.</p>';
  }
  function ultRow(ctx, id) {
    var u = PQ.ULT[id], open = ctx.level(id) >= PQ.CAP.lv;
    return '<div class="sub">Ultimate: when Captain</div><div class="skrow ult' + (open ? '' : ' shut') + '"><div class="top"><span class="crown" aria-hidden="true">' + A('crown') + '</span><b>' + esc(u.name) + '</b><span class="chip gold">' + (open ? 'Captain' : 'Lv ' + PQ.CAP.lv + ' to open') + '</span>' +
      (u.wind ? '<span class="chip blue">in a wind-up</span>' : '') + '</div><p>' + cap(esc(fill(u.says, u.v))) + '. <i>' + PQ.CAP.bar + ' ' + esc(H[id].name) + ' blocks: a gold block.</i></p></div>';
  }
  function heroCard(ctx, id) {
    var h = H[id], l = ctx.level(id), next = PQ.LEVELS[l];
    var lv = '<div class="lvl">' + PQ.LEVELS.map(function (x, i) { var L = i + 1;
      return '<div class="' + (L === l ? 'now' : L < l ? 'past' : '') + '"><b>Lv ' + L + '</b>HP ' + Math.round(h.hp * PQ.lvMul(L)) + '</div>'; }).join('') + '</div>';
    var key = '<div class="skrow"><div class="nums" aria-hidden="true">' + [1, 2, 3].map(function (n) { return '<div><span class="bx">' + mini(id, n, n === 3) + '</span>' + (n === 1 ? '1 block' : n + ' in a row') + '</div>'; }).join('') +
      '</div><p>Numbers read <b>1/2/3</b> blocks, at Lv 1. Each level: +' + pct(PQ.LV_UP) + ' hit.</p></div>';
    var sk = h.sk.map(function (q, k) {
      var open = PQ.skillOpen(l, k);
      // the says numbers grow with the chain (cast() multiplies them by MUL); the bonus keeps its own
      var says = fill(q.says, q.v.map(function (x) { return '<b>' + [1, 2, 3].map(function (n) { return Math.round(x * PQ.MUL[n]); }).join('/') + '</b>'; }));
      return '<div class="skrow' + (open ? '' : ' shut') + '"><div class="top"><b>' + esc(q.name) + '</b><span class="chip' + (open ? '' : ' gold') + '">Lv ' + PQ.SK_LV[k] + (open ? '' : ' to open') + '</span>' +
        (q.guard ? '<span class="chip blue">guard</span>' : '') + '</div><p>' + cap(says) + '. <i>3 in a row: ' + esc(fill(q.bonus, q.v)) + '.</i></p></div>';
    }).join('');
    return '<section class="pc lcard" aria-label="' + esc(h.name) + '"><div class="lhead"><span class="face">' + A(id) + '</span><h3>' + esc(h.name) + ' <small>' + esc(h.job) + '</small></h3>' +
      '<div class="chips"><span class="chip">HP ' + Math.round(h.hp * PQ.lvMul(l)) + '</span><span class="chip">Hit ' + h.hit + ' every ' + h.every + ' s</span>' +
      '<span class="chip blue">Lv ' + l + (next != null ? ' · XP ' + ctx.xp(id) + '/' + next : ' · top') + '</span></div></div>' +
      '<div class="sub">Levels: +' + pct(PQ.LV_UP) + ' HP and hit each</div>' + lv + '<div class="sub">Skills: bring 1 to a stage</div>' + key + sk + ultRow(ctx, id) + '</section>';
  }

  // ---- Foes
  var FOE_SUB = { bunny: 'hits the front', flicker: 'hits anyone', lid: 'half damage', medic: 'heals foes', king: 'calls bunnies' };
  function foeList(ctx, sel) {
    var ks = FOE_KEYS.filter(function (k) { return foeOpen(ctx, k); }).concat(FOE_KEYS.filter(function (k) { return !foeOpen(ctx, k); }));
    return '<div class="tiles">' + ks.map(function (k) {
      var f = FO[k];
      return foeOpen(ctx, k) ? tile('foe', k, f.name, f.kind + (FOE_SUB[k] ? ' · ' + FOE_SUB[k] : ''), k === sel, f.boss ? '<span class="tag boss">boss</span>' : '') : lock('meet it in the ' + firstRoom(k));
    }).join('') + '</div><p class="lnote">Long waves make foes angry: <b>+' + pct(PQ.rage({ waveT: PQ.RAGE }) - 1) + '</b> hit each ' + PQ.RAGE + ' s.</p>';
  }
  function bigRow(f) {
    var b = f.big;
    return '<div class="sub">Big hit</div><div class="skrow"><div class="top"><b>' + esc(b.name) + '</b><span class="chip red">' + b.n + (b.all ? ' to every hero' : ' to the front hero') + '</span></div>' +
      '<div class="wind"><span class="redbar"><i></i></span><span>' + b.wind + ' s</span></div><p>Answer: a guard block. See Big hits.</p></div>';
  }
  function foeCard(ctx, k) {
    var f = FO[k], parts = [];
    if (f.lid) parts.push('<div class="bad"><p><b>Lid up:</b> takes half damage.</p></div><div class="ans"><span class="h">Answer</span><p>Knock the lid off with a 3 in a row of</p>' + who(LIDS) + '</div>');
    if (f.heal) parts.push('<div class="bad"><p><b>Heals</b> the most hurt foe ' + f.heal + ' every ' + f.every + ' s.</p></div><div class="ans"><span class="h">Answer</span><p>Beat it first, or hit every foe at once.</p></div>');
    if (f.far) parts.push('<div class="bad"><p><b>Ranged:</b> hits any hero, not only the front one.</p></div>');
    if (f.boss) parts.push('<div class="bad"><p><b>Boss.</b> Calls a ' + esc(FO.bunny.name) + ' at 2/3 and 1/3 HP.</p></div>');
    if (!f.far && !f.heal && !f.boss && !f.lid) parts.push('<div class="bad"><p><b>Melee:</b> hits the front hero.</p></div>');
    var hit = f.hit ? '<span class="chip">Hit ' + f.hit + ' every ' + f.every + ' s</span>' : '<span class="chip">Heal ' + f.heal + ' every ' + f.every + ' s</span>';
    return '<section class="pc lcard" aria-label="' + esc(f.name) + '"><div class="lhead"><span class="face">' + A(k) + '</span><h3>' + esc(f.name) + ' <small>' + esc(f.kind) + '</small></h3>' +
      '<div class="chips"><span class="chip">HP ' + f.hp + '</span>' + hit + (f.boss ? '<span class="chip gold">boss</span>' : '') + '</div></div>' + parts.join('') + (f.big ? bigRow(f) : '') +
      '<p class="lfoot">In: ' + esc(rooms(k).join(', ')) + '. Rooms make foes tougher.</p></section>';
  }

  // ---- Big hits, Blocks, Charms
  function bigs(ctx) {
    return BIGS.map(function (k) {
      var f = FO[k], b = f.big;
      if (!foeOpen(ctx, k)) return lock('meet it in the ' + firstRoom(k));
      return '<section class="pc lcard" aria-label="' + esc(b.name) + '"><div class="lhead"><span class="face">' + A(k) + '</span><h3>' + esc(b.name) + ' <small>' + esc(f.name) + '</small></h3>' +
        '<div class="chips"><span class="chip red">' + b.n + (b.all ? ' to every hero' : ' to the front hero') + '</span><span class="chip">every ' + b.every + ' s</span></div></div>' +
        '<div class="wind"><span class="redbar"><i></i></span><span>' + b.wind + ' s warning</span></div>' +
        '<div class="ans"><span class="h">Answer: a guard block before the bar is full</span><p>It lands at <b>' + QUARTER + '</b>: ' + Math.round(b.n * PQ.BLOCKED) + ', not ' + b.n + '.</p>' + who(GUARDS) + '</div>' +
        '<div class="bad"><p><b>A stun</b> only holds the bar. <b>No guard</b> in the party: full hit.</p></div></section>';
    }).join('');
  }
  function blocks() {
    var r = [[1, 'One block', 'The skill once.'], [2, 'x' + PQ.MUL[2], 'Two in a row.'], [3, 'x' + PQ.MUL[3] + ' + bonus', 'Three in a row.']];
    return '<div class="chain3">' + r.map(function (x) { return '<div class="pc crow"><span class="bx" aria-hidden="true">' + mini('pip', x[0], x[0] === 3) + '</span><div><b>' + x[1] + '</b><p>' + x[2] + ' Charm +' + PQ.GAIN[x[0]] + '.</p></div></div>'; }).join('') + '</div>' +
      '<p class="lnote">A new block each ' + PQ.SPAWN + ' s. Lane full at <b>' + PQ.LANE + '</b>: no new blocks. A fallen hero\'s blocks leave. The hero with the most HP stands in front.</p>' + capNote();
  }
  function charms() {
    return Object.keys(CH).map(function (k) { return '<section class="pc lcard" aria-label="' + esc(CH[k].name) + '"><div class="lhead"><span class="face">' + A(k) + '</span><h3>' + esc(CH[k].name) + '</h3><div class="chips"><span class="chip gold">full at ' + PQ.METER + '</span></div></div><p class="lnote">' + esc(CH[k].says) + '.</p></section>'; }).join('') +
      '<p class="lnote">Pick 1 before a stage. Blocks you use fill it: ' + PQ.GAIN.slice(1).join(', ') + '.</p>';
  }

  // ---- Gear (v1.163.0): 22 tiles, '?' until found; a card with the +0 / +1 / +2 words, who can use it, where it drops.
  function gearList(ctx, sel) {
    var GR = G.PQGear, U = G.PQGearUI, g = ctx.gear;
    return '<div class="gtiles">' + GR.IDS.map(function (id) {
      var it = GR.ITEMS[id];
      return g.own[id] == null ? '<div class="pc tile lock" aria-label="Not found yet"><span class="q" aria-hidden="true">?</span><b aria-hidden="true">?</b><small>' + (it.slot === 'tool' ? 'Tool' : 'Trinket') + '</small></div>'
        : '<button class="pc tile gtl' + (id === sel ? ' on' : '') + '" type="button" data-card="' + id + '" aria-pressed="' + (id === sel) + '">' + U.tile(id, { g: g, sm: 1, aria: false }) + '<b>' + esc(it.name) + '</b><small>' + GR.RAR[it.r].name + ' ' + (it.slot === 'tool' ? 'Tool' : 'Trinket') + '</small></button>';
    }).join('') + '</div><p class="lnote">Each stage\u2019s <b>first win today</b> drops gear (3 stars: better; the ' + esc(ST[ST.length - 1].name) + ': Rare or better). Later wins that day: +' + GR.REPEAT_XP + ' XP. ' +
      'A double melts into dust; dust makes gear +1 and +2. A party wears <b>1 Epic</b>. Change gear on Home: tap a slot.</p>';
  }
  function gearCard(ctx, id) {
    var GR = G.PQGear, U = G.PQGearUI, it = GR.ITEMS[id], g = ctx.gear;
    return '<section class="pc lcard" aria-label="' + esc(it.name) + '"><div class="lhead"><span class="face gface">' + U.tile(id, { g: g, aria: false }) + '</span><h3>' + esc(it.name) + ' <small>' + (it.slot === 'tool' ? 'Tool' : 'Trinket') + '</small></h3>' +
      '<div class="chips">' + U.rtag(id) + (it.for ? '<span class="chip">' + esc(H[it.for].name) + ' only</span>' : '<span class="chip">any hero</span>') + (g.own[id] ? '<span class="chip blue">+' + g.own[id] + '</span>' : '') + '</div></div>' +
      [0, 1, 2].map(function (k) { return '<div class="skrow' + (k === (g.own[id] | 0) ? '' : ' shut') + '"><div class="top"><b>+' + k + '</b>' + (k ? '<span class="chip">' + GR.UP_COST[k - 1] + ' dust</span>' : '') + '</div><p>' + esc(cap(GR.says(id, k))) + '.</p></div>'; }).join('') +
      (it.for ? '<p class="lfoot">Works when ' + esc(H[it.for].name) + ' brings ' + esc(H[it.for].sk[it.skill].name) + '.</p>' : '') + '</section>';
  }

  // The page. st = { tab, card }: card is a hero or foe id (Heroes / Foes); wide = list and card side by side.
  function page(ctx, st, wide) {
    var c = counts(ctx), s = seen(ctx), tab = st.tab, card = st.card, body;
    if (tab === 'heroes' || tab === 'foes') {
      var isH = tab === 'heroes', ok = card && (isH ? H[card] && heroOpen(ctx, card) : FO[card] && foeOpen(ctx, card));
      if (!ok) card = null;
      if (wide && !card) card = isH ? PQ.ALL.filter(function (id) { return heroOpen(ctx, id); })[0] : FOE_KEYS.filter(function (k) { return foeOpen(ctx, k); })[0];
      var list = isH ? heroList(ctx, card) : foeList(ctx, card), cd = card ? (isH ? heroCard(ctx, card) : foeCard(ctx, card)) : '';
      body = wide ? '<div class="lib2"><div class="lcol">' + list + '</div><div class="lcol">' + cd + '</div></div>'
        : card ? '<button class="gb cback" type="button" data-list="1">‹ All ' + (isH ? 'heroes' : 'foes') + '</button>' + cd : list;
    } else if (tab === 'gear' && ctx.gear) {
      var gc = card && ctx.gear.own[card] != null ? card : null;
      if (wide && !gc) gc = G.PQGear.IDS.filter(function (id) { return ctx.gear.own[id] != null; })[0] || null;
      card = gc;
      var gl = gearList(ctx, gc), gcd = gc ? gearCard(ctx, gc) : '';
      body = wide ? '<div class="lib2"><div class="lcol">' + gl + '</div><div class="lcol">' + gcd + '</div></div>' : gc ? '<button class="gb cback" type="button" data-list="1">\u2039 All gear</button>' + gcd : gl;
    } else body = tab === 'big' ? bigs(ctx) : tab === 'blocks' ? blocks() : charms();
    return '<div class="ltop"><div class="lbar"><button class="gb" type="button" id="lib-back">Back</button><h2 id="h-lib">Library</h2><span class="seen">' + s[0] + ' of ' + s[1] + ' seen</span></div>' +
      '<div class="ltabs" role="group" aria-label="Library tabs">' + TABS.filter(function (t) { return t[0] !== 'gear' || ctx.gear; }).map(function (t) {
        return '<button class="lt" type="button" data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '" aria-label="' + t[1] + ', ' + c[t[0]][0] + ' of ' + c[t[0]][1] + ' seen">' + t[1] + '<small>' + c[t[0]][0] + '/' + c[t[0]][1] + '</small></button>'; }).join('') +
      '</div></div><div class="lbody" data-card-shown="' + (card || '') + '">' + body + '</div>';
  }
  var PQLib = { how: how, page: page, seen: seen, counts: counts, foeOpen: foeOpen, heroOpen: heroOpen };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQLib; else root.PQLib = PQLib;
})(this);
