// Pip Parade worlds (v1.175.0; design offline-apps-design/block-quest/worlds). Only builds HTML and words, no state:
// the world cards (v1.175.1: a list that fills the screen; 5 across on a turned phone), a world's map (its 5 stages on one path, stage 5 the boss),
// the stage card (the stage's question: element, weak to, back row, statuses, the boss trick) and the party check (which
// answers the picked party, skills, charm and gear bring). ui.js owns the save and the clicks.
// Each world asks a question; parties and gear are the answers (rock, paper, scissors on a large scale).
(function (root) {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis;
  var PQ = G.PQ, A = function (id) { return G.PQArt.svg(id); }, H = PQ.HEROES, FO = PQ.FOES, ST = PQ.STAGES, WD = PQ.WORLDS, N = 5;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pct(x) { return Math.round(x * 100) + '%'; }
  // The world's question in one line (numbers from the tables).
  var ABOUT = [
    'Plain hits. The ' + FO.umb.name + ' hides under his umbrella: guard it, or knock it off with a lid-off 3-chain.',
    'Heat. ' + FO.can.name + 's shrug off Physical; ' + FO.ember.name + 's burn you from the back row.',
    'Damp. ' + FO.jar.name + 's shrug off Spell; ' + FO.drip.name + 's make heroes Wet.',
    'Spark. ' + FO.mite.name + 's charge the ' + FO.spring.name + ' from the back row; Boing knocks the front hero dizzy.',
    'Dust. ' + FO.moth.name + 's grime the party; the ' + FO.king.name + '\u2019s storm hits everyone and he calls Bunnies.'
  ];
  var BOSS = { umb: 'Umbrella', toast: 'Hot Crumbs', duke: 'Big Splash', spring: 'Boing', king: 'Dust Storm' };
  function code(i) { return (ST[i].w + 1) + '.' + ST[i].n; }
  function worldOf(i) { return ST[i].w; }
  function stagesOf(w) { var o = []; for (var k = 0; k < N; k++) o.push(w * N + k); return o; }
  function icon(id, cls) { return '<span class="' + (cls || 'wi') + '" aria-hidden="true">' + A(id) + '</span>'; }
  // The stage's traits as chips: [{ ic, t, k }] (k: a key the party check answers).
  function traits(i) {
    var t = PQ.traits(i), out = [];
    if (t.el) out.push({ ic: t.el, t: PQ.EL[t.el].name, k: 'el', cls: 'el-' + t.el });
    if (t.weak === 'spell') out.push({ ic: 'arm', t: 'Weak to Spell', k: 'spell', cls: 'weak' });
    if (t.weak === 'phys') out.push({ ic: 'ward', t: 'Weak to Physical', k: 'phys', cls: 'weak' });
    if (t.back) out.push({ ic: 'back', t: 'Back row', k: 'back' });
    t.st.forEach(function (s) { out.push({ ic: PQ.STATUS[s].el, t: PQ.STATUS[s].name, k: 'clean', cls: 'st' }); });
    if (t.boss) { var b = FO[t.boss].big; out.push({ ic: t.boss, t: 'Boss: ' + b.name, k: t.boss, cls: 'boss' }); }
    return out;
  }
  function chips(list, sm) { return '<span class="tchips' + (sm ? ' sm' : '') + '">' + list.map(function (c) { return '<span class="tch ' + (c.cls || '') + '">' + icon(c.ic, 'ti') + esc(c.t) + '</span>'; }).join('') + '</span>'; }
  // What the party brings. p = { party: [ids], sk: { id: k }, charm, gear: PQGear.stats(...) }. Each answer: { t, ok, why }.
  var SPELL = function (id, k) { return H[id].dt === 's' && id !== 'brew' || (H[id].sk[k] && H[id].sk[k].dt === 's'); };
  var MANY = { peg1: 1, peg2: 1, zap0: 1, zap2: 1, nip2: 1, peg0: 1 }; // skills that reach the back row (Peg hits it x REACH)
  function answers(i, p) {
    var t = PQ.traits(i), out = [], has = function (id) { return p.party.indexOf(id) >= 0; }, k = function (id) { return (p.sk && p.sk[id]) | 0; };
    var g = p.gear || {}, any = function (f) { return p.party.some(f); }, gs = function (id) { return g[id] || {}; };
    var guard = any(function (id) { return H[id].sk[k(id)].guard; });
    var phys = p.party.filter(function (id) { return id !== 'brew' && !SPELL(id, k(id)); }).length;
    if (t.weak === 'spell') out.push({ t: 'Spell hitter', ok: any(function (id) { return SPELL(id, k(id)); }) || any(function (id) { return gs(id).pierce > 0; }), why: 'Zap, or Nip with Shadow (a Nail File helps Physical)' });
    if (t.weak === 'phys') out.push({ t: 'Physical hitters', ok: phys >= 2 || any(function (id) { return gs(id).wpierce > 0; }), why: '2 of Tuff, Pip, Nip, Peg (a Glow Stick helps Spell)' });
    if (t.back || (t.boss && FO[t.boss].charged)) out.push({ t: 'Back-row reach', ok: has('peg') || any(function (id) { return MANY[id + k(id)]; }) || p.charm === 'light', why: 'Peg, a skill that hits many, or Night Light' });
    if (t.st.length) out.push({ t: 'Clean', ok: has('brew') || p.charm === 'bottle' || any(function (id) { return gs(id).clean > 0; }), why: 'Brew, the Warm Bottle or a Soap Chip' });
    if (t.el) out.push({ t: PQ.EL[t.el].name + ' resist', ok: any(function (id) { return gs(id)[t.el] > 0; }), why: 'its world gear' });
    if (t.boss && FO[t.boss].big.n) out.push({ t: 'Slow its big hit', ok: any(function (id) { return PQ.DRAIN[id + k(id)] > 0; }), why: 'Peg Shot or Volley, Zap Frost or Nip Trip push it back' }); // v1.187.0 Tick back
    if (t.boss === 'umb') out.push({ t: 'Guard or lid-off', ok: guard || any(function (id) { return H[id].sk[k(id)].lid; }), why: 'a guard skill, or a lid-off 3-chain' });
    else if (t.boss === 'spring') out.push({ t: 'Two in front', ok: has('tuff') && has('pip') || guard && (has('tuff') || has('pip')), why: 'Tuff and Pip share the Boing' });
    else if (t.boss) out.push({ t: 'Guard', ok: guard, why: 'a guard skill for ' + FO[t.boss].big.name });
    return out;
  }
  function check(i, p) {
    var a = answers(i, p), n = a.filter(function (x) { return x.ok; }).length;
    return '<div class="pfit" role="group" aria-label="Your party answers ' + n + ' of ' + a.length + '">' + a.map(function (x) {
      return '<span class="pa' + (x.ok ? ' ok' : '') + '" title="' + esc(x.why) + '"><i aria-hidden="true">' + (x.ok ? '\u2713' : '\u2013') + '</i>' + esc(x.t) + '<span class="sr-only">' + (x.ok ? ': yes' : ': no. ' + esc(x.why)) + '</span></span>';
    }).join('') + '</div>';
  }
  // c = { stars(i), open(i), next(w) -> stage or null, loot(i) -> 'loot' | 'xp' | 'done', tag(w) -> { html, says } today's loot (v1.175.1) }
  function starRow(n) { var s = ''; for (var k = 0; k < 3; k++) s += '<i>' + A(k < n ? 'star' : 'starOff') + '</i>'; return '<span class="stars" aria-hidden="true">' + s + '</span>'; }
  function wStars(c, w) { return stagesOf(w).reduce(function (a, i) { return a + (c.stars(i) || 0); }, 0); }
  function card(c, w, sel) {
    var W = WD[w], open = c.open(w * N), n = wStars(c, w), nx = c.next(w), el = W.el, tg = open && c.tag ? c.tag(w) : null;
    var lockT = w ? 'Win ' + code(w * N - 1) + ' ' + ST[w * N - 1].name + ' to open' : '';
    return '<button class="pc world wc-' + (w + 1) + (open ? '' : ' locked') + '" type="button" data-w="' + w + '" style="--i:' + w + '" aria-pressed="' + !!sel + '"' +
      ' aria-label="World ' + (w + 1) + ', ' + esc(W.name) + (el ? ', ' + PQ.EL[el].name : '') + (open ? ', ' + n + ' of 15 stars' + (nx != null ? '. Next: ' + code(nx) + ' ' + esc(ST[nx].name) : '') + (tg ? ', ' + tg.says : '') : ', locked. ' + lockT) + '. ' + esc(ABOUT[w]) + '">' +
      '<span class="wtop"><span class="wn">' + (w + 1) + '</span><span class="wt"><b>' + esc(W.name) + '</b><small>' + (el ? icon(el, 'ti') + PQ.EL[el].name : 'Plain') + ' \u00b7 Lv ' + W.lv + '+</small></span>' +
      '<span class="wboss">' + A(ST[w * N + N - 1].waves[2][0]) + '</span></span>' +
      '<span class="wab">' + esc(ABOUT[w]) + '</span>' +
      (open ? '<span class="wrow"><span class="wst">' + icon('star', 'ti') + n + '/15<span class="wbar"><i style="width:' + Math.round(100 * n / 15) + '%"></i></span></span><span class="wft"><span class="wnx">' + (nx != null ? 'Next: <b>' + code(nx) + ' ' + esc(ST[nx].name) + '</b>' : 'All 5 won') + '</span>' + (tg ? tg.html : '') + '</span></span>'
        : '<span class="wlock">' + esc(lockT) + '</span>') + '</button>';
  }
  function picker(c, w) { return '<div class="wcar wlist" role="group" aria-label="Worlds">' + WD.map(function (x, k) { return card(c, k, k === w); }).join('') + '</div>'; }
  // The map: 5 nodes on a path. sel: the picked stage.
  // v1.183.1 calmer map: a stop shows its code (the boss its face) and stars; today's loot is a small gift, not a word.
  var GIFT = '<svg viewBox="0 0 24 24"><rect x="3" y="10" width="18" height="11" rx="2" fill="#7fd38c" stroke="#23703a" stroke-width="1.3"/><rect x="2" y="7" width="20" height="4.5" rx="1.5" fill="#a8e4b2" stroke="#23703a" stroke-width="1.3"/><path d="M12 7 V21" stroke="#e5484d" stroke-width="2.4"/></svg>';
  var SPOT = [[12, 70], [32, 38], [52, 68], [70, 34], [88, 58]];
  function map(c, w, sel) {
    var path = 'M' + SPOT.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
    return '<div class="wmapv wc-' + (w + 1) + '"><svg class="wpath" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + path + '"/></svg>' +
      stagesOf(w).map(function (i, k) {
        var on = c.open(i), n = c.stars(i) || 0, boss = k === N - 1, lt = c.loot(i);
        return '<button class="snode' + (boss ? ' boss' : '') + (n ? ' won' : '') + (i === sel ? ' sel' : '') + '" type="button" data-st="' + i + '" style="left:' + SPOT[k][0] + '%;top:' + SPOT[k][1] + '%"' + (on ? '' : ' disabled') +
          ' aria-pressed="' + (i === sel) + '" aria-label="Stage ' + code(i) + ', ' + esc(ST[i].name) + (boss ? ', the boss' : '') + (on ? (n ? ', ' + n + ' of 3 stars' : ', not won yet') + (lt === 'loot' ? ', loot ready today' : lt === 'done' ? ', played today: plus 1 XP' : '') : ', locked') + '">' +
          '<span class="sn">' + (boss ? A(ST[i].waves[2][0]) : (on ? code(i) : '<span class="lk">' + A('shieldIc') + '</span>')) + '</span>' + starRow(n) + (lt === 'loot' && on ? '<span class="slt" aria-hidden="true">' + GIFT + '</span>' : '') + '</button>';
      }).join('') + '</div>';
  }
  // The stage card: code, name, traits, the foes by row, and what the party brings.
  function foeRow(i) {
    var f = {}, b = {};
    ST[i].waves.forEach(function (wv) { wv.forEach(function (k) { (FO[k].row === 'b' ? b : f)[k] = 1; }); });
    var face = function (k) { return '<span class="ff" title="' + esc(FO[k].name) + '">' + A(k) + '</span>'; };
    return '<div class="frows" aria-label="Foes: front ' + Object.keys(f).map(function (k) { return FO[k].name; }).join(', ') + (Object.keys(b).length ? '; back row ' + Object.keys(b).map(function (k) { return FO[k].name; }).join(', ') : '') + '">' +
      '<span class="fr"><small>Front</small>' + Object.keys(f).map(face).join('') + '</span>' + (Object.keys(b).length ? '<span class="fr bk"><small>Back</small>' + Object.keys(b).map(face).join('') + '</span>' : '') + '</div>';
  }
  function stageCard(i, p) {
    return '<div class="pc scard" aria-live="polite"><div class="sh"><span class="sc">' + code(i) + '</span><h3>' + esc(ST[i].name) + '</h3><small>' + ST[i].waves.length + ' waves</small></div>' +
      chips(traits(i)) + foeRow(i) + '<div class="lab2">Your party</div>' + check(i, p) + '</div>';
  }
  // Fight helpers: a hero's status icons with numbers, and the foe badges (armour, ward, back row).
  function statusIcons(h) {
    var o = [], txt = [];
    if (h.burn) { o.push(['heat', h.burn, 'burn']); txt.push('Burn ' + h.burn); }
    if (h.grime) { o.push(['dust', h.grime, 'grime']); txt.push('Grime ' + h.grime); }
    if (h.wet) { o.push(['damp', Math.ceil(h.wet) + 's', 'wet']); txt.push('Wet ' + Math.ceil(h.wet) + ' s'); }
    if (h.daze) { o.push(['spark', Math.ceil(h.daze) + 's', 'daze']); txt.push('Dazed ' + Math.ceil(h.daze) + ' s'); }
    return { html: o.map(function (x) { return '<span class="sti s-' + x[2] + '" aria-hidden="true">' + A(x[0]) + '<b>' + x[1] + '</b></span>'; }).join(''), say: txt.join(', ') };
  }
  function foeBadge(k) { var d = FO[k], b = ''; if (d.arm) b += '<span class="fb" title="Armour ' + pct(d.arm) + '">' + A('arm') + '</span>'; if (d.ward) b += '<span class="fb" title="Ward ' + pct(d.ward) + '">' + A('ward') + '</span>'; return b; }
  function foeSays(k) { var d = FO[k], t = []; if (d.row === 'b') t.push('back row'); if (d.arm) t.push('armour ' + pct(d.arm) + ': Spell hits it full'); if (d.ward) t.push('ward ' + pct(d.ward) + ': Physical hits it full'); return t.join(', '); }
  var PQWorlds = { ABOUT: ABOUT, BOSS: BOSS, code: code, worldOf: worldOf, stagesOf: stagesOf, traits: traits, chips: chips, answers: answers, check: check, card: card, picker: picker, map: map,
    stageCard: stageCard, foeRow: foeRow, statusIcons: statusIcons, foeBadge: foeBadge, foeSays: foeSays, wStars: wStars, N: N };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQWorlds; else root.PQWorlds = PQWorlds;
})(this);
