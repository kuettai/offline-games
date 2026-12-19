// Pip Defenders: the rules. No DOM. One hero against one villain, solo.
// State is plain JSON (saved as is). Every change goes through act(S, a); the villain phase runs a step
// queue (S.vq) that stops when the player must choose (S.pend: a block or a chore).
// Targets: 'v' the villain, 'm:<uid>' a minion, 'main' the main scheme, 's:<uid>' a side scheme, 'a:<uid>' an ally.
(function (root) {
  'use strict';
  var C = (typeof module === 'object' && module.exports) ? require('./data/cards.js') : root.PipDefendersCards;
  var P = C.P, H = C.H, E = C.E, V = C.V;

  // ---- seeded random (mulberry32); the state keeps the number so a reload gives the same cards --
  function rnd(S) {
    var t = (S.rng = (S.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(S, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(S) * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function log(S, s) { S.log.push(s); if (S.log.length > 40) S.log.shift(); }

  // ---- new game -------------------------------------------------------------------------------
  function newGame(opt) {
    var h = H[opt.hero], vl = V[opt.villain], exp = opt.mode === 'exp';
    if (!h || !vl) throw new Error('unknown hero or villain');
    var S = {
      v: 1, hero: opt.hero, villain: opt.villain, mode: exp ? 'exp' : 'std', seed: opt.seed >>> 0, rng: opt.seed | 0,
      round: 1, phase: 'player', over: null, uid: 1,
      id: { side: 'ae', hp: h.hp, max: h.hp, ex: false, flipped: false, tough: 0, power: false, dent: false, blockUp: 0, noRest: false, stun: false, blocked: false },
      deck: [], hand: [], discard: [], play: [],
      vil: { stages: exp ? [1, 2] : [0, 1], at: 0, hp: 0, max: 0, tough: 0, att: [] },
      main: { mess: vl.main.start, max: vl.main.max, accel: vl.main.accel, extra: 0 },
      sides: [], minions: [], edeck: [], edisc: [], removed: [],
      vq: [], pend: null, peek: null, extraDeal: 0, rivalIn: false, hist: [], log: [], stat: { dmg: 0, tidy: 0, cards: 0 }
    };
    S.deck = shuffle(S, h.deck.slice());
    var ed = vl.set.concat(C.HOUSE, exp ? C.EXPERT : [], [h.chore]);
    S.edeck = shuffle(S, ed);
    startStage(S, 0, true);
    draw(S, handSize(S));
    S.hist = [];
    log(S, 'Round 1. You start as ' + h.ae.nm + '.');
    return S;
  }
  function stageDef(S) { return V[S.villain].stages[S.vil.stages[S.vil.at]]; }
  function startStage(S, at, first) {
    var st = V[S.villain].stages[S.vil.stages[at]];
    S.vil.at = at; S.vil.hp = S.vil.max = st.hp; S.vil.tough = 0;
    if (!first) log(S, st.nm + ' comes in.');
    if (st.on === 'stomp') allies(S).forEach(function (a) { hurtAlly(S, a, 2); });
    if (st.on === 'tough') S.vil.tough = 1;
  }

  // ---- helpers --------------------------------------------------------------------------------
  function hero(S) { return H[S.hero]; }
  function side(S) { return hero(S)[S.id.side]; }
  function handSize(S) { return side(S).hand; }
  function allies(S) { return S.play.filter(function (c) { return P[c.c].ty === 'ally'; }); }
  function find(S, u) { for (var i = 0; i < S.play.length; i++) if (S.play[i].u === u) return S.play[i]; return null; }
  function mod(S, k) { var n = 0; S.play.forEach(function (c) { var m = P[c.c].mod; if (m && m[k]) n += m[k]; }); return n; }
  function pass(S, k) {   // side schemes, minions, attachments and the villain stage add up
    var n = 0;
    S.sides.forEach(function (s) { var p = E[s.c].pass; if (p && p[k]) n += p[k]; });
    S.minions.forEach(function (m) { var p = E[m.c].pass; if (p && p[k]) n += p[k]; });
    S.vil.att.forEach(function (a) { var p = E[a.c].pass; if (p && p[k]) n += p[k]; });
    var st = stageDef(S); if (st.pass && st.pass[k]) n += st.pass[k];
    return n;
  }
  function icons(cid) { return P[cid].res.length; }
  function costOf(S, cid) {
    var c = P[cid], n = c.cost;
    if (c.ty === 'event') n += pass(S, 'eventTax');
    if (c.ty === 'ally') { n += pass(S, 'allyTax'); if (S.hero === 'witch' && S.id.side === 'ae' && !S.id.power) n -= 1; }
    return Math.max(0, n);
  }
  function swingOf(S) { return hero(S).hero.swing + mod(S, 'swing'); }
  function tidyOf(S) { return Math.max(0, hero(S).hero.tidy - pass(S, 'tidyLess')); }
  function blockOf(S) { return hero(S).hero.block + mod(S, 'block') + S.id.blockUp; }
  function restOf(S) { return Math.max(0, hero(S).ae.rest - pass(S, 'restLess')); }
  function vatk(S) { return stageDef(S).atk + pass(S, 'vatk'); }
  function vsch(S) { return stageDef(S).sch + pass(S, 'vsch'); }

  function draw(S, n) {
    for (var i = 0; i < n; i++) {
      if (!S.deck.length) {
        if (!S.discard.length) return;
        S.deck = shuffle(S, S.discard); S.discard = []; S.extraDeal++;
        log(S, 'Your deck ran out: shuffle the discard. 1 more encounter card this round.');
      }
      S.hand.push(S.deck.pop());
    }
    S.hist = [];
  }
  function edraw(S) {
    if (!S.edeck.length) {
      S.edeck = shuffle(S, S.edisc); S.edisc = []; S.main.extra++;
      log(S, 'Encounter deck shuffled: the main scheme gets +1 mess each round from now on.');
      if (!S.edeck.length) return null;
    }
    return S.edeck.pop();
  }
  function heal(S, n) { var b = S.id.hp; S.id.hp = Math.min(S.id.max, S.id.hp + n); return S.id.hp - b; }
  function lose(S, why) { if (!S.over) { S.over = { win: false, why: why, round: S.round }; S.phase = 'over'; S.vq = []; S.pend = null; log(S, why); } }
  function win(S) { if (!S.over) { S.over = { win: true, why: hero(S).nm + ' beat ' + V[S.villain].nm + '!', round: S.round }; S.phase = 'over'; S.vq = []; S.pend = null; log(S, S.over.why); } }
  function hurtId(S, n, src) {
    if (n <= 0 || S.over) return 0;
    if (S.id.tough) { S.id.tough = 0; log(S, 'Tough stops ' + n + (src ? ' from ' + src : '') + '.'); return 0; }
    if (!S.id.dent && mod(S, 'dent')) { S.id.dent = true; n -= 1; }
    if (n <= 0) return 0;
    S.id.hp -= n; log(S, 'You take ' + n + (src ? ' from ' + src : '') + '.');
    if (S.id.hp <= 0) { S.id.hp = 0; lose(S, hero(S).nm + ' is out of HP.'); }
    return n;
  }
  function hurtAlly(S, a, n) {
    a.hp -= n;
    if (a.hp <= 0) { S.play.splice(S.play.indexOf(a), 1); S.discard.push(a.c); log(S, P[a.c].nm + ' breaks.'); }
  }
  function addMess(S, n, why) {
    if (S.over || n <= 0) return;
    S.main.mess += n;
    if (why) log(S, '+' + n + ' mess' + (why ? ' (' + why + ')' : '') + '.');
    if (S.main.mess >= S.main.max) { S.main.mess = S.main.max; lose(S, V[S.villain].main.nm + ' is full of mess.'); }
  }
  function foe(S, t) {
    if (t === 'v') return { k: 'v' };
    var m = /^m:(\d+)$/.exec(t || '');
    if (m) for (var i = 0; i < S.minions.length; i++) if (S.minions[i].u === +m[1]) return { k: 'm', o: S.minions[i] };
    return null;
  }
  function scheme(S, t) {
    if (t === 'main') return { k: 'main' };
    var m = /^s:(\d+)$/.exec(t || '');
    if (m) for (var i = 0; i < S.sides.length; i++) if (S.sides[i].u === +m[1]) return { k: 's', o: S.sides[i] };
    return null;
  }
  function hitFoe(S, t, n) {
    var f = foe(S, t); if (!f || n <= 0 || S.over) return false;
    if (f.k === 'v') {
      if (S.vil.tough) { S.vil.tough = 0; log(S, 'The villain\u2019s Tough stops it.'); return true; }
      S.vil.hp -= n; S.stat.dmg += n;
      if (S.vil.hp <= 0) {
        S.vil.hp = 0;
        if (S.vil.at + 1 >= S.vil.stages.length) win(S);
        else { log(S, stageDef(S).nm + ' breaks!'); startStage(S, S.vil.at + 1); }
      }
    } else {
      f.o.hp -= n; S.stat.dmg += n;
      if (f.o.hp <= 0) { S.minions.splice(S.minions.indexOf(f.o), 1); S.edisc.push(f.o.c); log(S, E[f.o.c].nm + ' is beaten.'); }
    }
    return true;
  }
  function tidy(S, t, n) {
    var s = scheme(S, t); if (!s || n <= 0) return false;
    if (s.k === 'main') { var b = S.main.mess; S.main.mess = Math.max(0, b - n); S.stat.tidy += b - S.main.mess; return true; }
    s.o.mess -= n; S.stat.tidy += n;
    if (s.o.mess <= 0) {
      S.sides.splice(S.sides.indexOf(s.o), 1); S.edisc.push(s.o.c); log(S, E[s.o.c].nm + ' is cleared.');
      if (E[s.o.c].prize) heal(S, E[s.o.c].prize);
    }
    return true;
  }

  // ---- paying ---------------------------------------------------------------------------------
  // pay: hand indexes (not the card being played). Each icon pays 1; a Star is any; need wants one of a type.
  function payOk(S, pay, cost, need, skip) {
    var seen = {}, n = 0, hasNeed = !need;
    for (var i = 0; i < pay.length; i++) {
      var k = pay[i];
      if (k === skip || seen[k] || k < 0 || k >= S.hand.length) return false;
      seen[k] = 1;
      var r = P[S.hand[k]].res; n += r.length;
      if (need && (r.indexOf(need) >= 0 || r.indexOf('s') >= 0)) hasNeed = true;
    }
    return n >= cost && hasNeed;
  }
  function payValue(S, pay) { var n = 0; pay.forEach(function (k) { n += P[S.hand[k]].res.length; }); return n; }
  function removeIdx(S, idx) {   // take cards out of the hand, highest index first; returns their ids
    var out = []; idx.slice().sort(function (a, b) { return b - a; }).forEach(function (k) { out.push(S.hand.splice(k, 1)[0]); });
    return out;
  }

  // ---- what the player may do now --------------------------------------------------------------
  function canPlay(S, i) {
    var cid = S.hand[i]; if (!cid || S.phase !== 'player' || S.pend || S.peek) return false;
    var c = P[cid];
    if (c.ty === 'resource') return false;
    if (c.side && c.side !== S.id.side) return false;
    if (c.ty === 'ally' && allies(S).length >= 3) return false;
    if (c.fx === 'readyId' && !S.id.ex) return false;
    if (c.fx === 'readyAlly' && !allies(S).some(function (a) { return a.ex; })) return false;
    if ((c.fx === 'heal') && S.id.hp >= S.id.max) return false;
    var other = 0; for (var k = 0; k < S.hand.length; k++) if (k !== i) other += icons(S.hand[k]);
    return other >= costOf(S, cid);
  }
  function needsTarget(cid) { var c = P[cid]; return c.fx === 'dmg' || c.fx === 'starfold' || c.fx === 'tidy' || c.fx === 'readyAlly' || (c.use && (c.use.fx === 'dmg' || c.use.fx === 'tidy' || c.use.fx === 'brew')); }
  function targetKind(fx) { return fx === 'dmg' || fx === 'starfold' ? 'foe' : fx === 'tidy' ? 'scheme' : fx === 'readyAlly' || fx === 'brew' ? 'ally' : null; }
  function foes(S) { return ['v'].concat(S.minions.map(function (m) { return 'm:' + m.u; })); }
  function schemes(S) { return ['main'].concat(S.sides.map(function (s) { return 's:' + s.u; })); }
  function targets(S, kind) {
    if (kind === 'foe') return foes(S);
    if (kind === 'scheme') return schemes(S);
    if (kind === 'ally') return allies(S).map(function (a) { return 'a:' + a.u; });
    return [];
  }
  function allyBy(S, t) { var m = /^a:(\d+)$/.exec(t || ''); var a = m && find(S, +m[1]); return a && P[a.c].ty === 'ally' ? a : null; }

  // The list of legal actions (for the bot, tests and the UI's button states).
  function moves(S) {
    var out = [];
    if (S.over) return out;
    if (S.pend) {
      if (S.pend.k === 'block') { out.push({ t: 'block', who: null }); blockers(S).forEach(function (w) { out.push({ t: 'block', who: w }); }); }
      if (S.pend.k === 'chore') out.push({ t: 'chore' });
      return out;
    }
    if (S.peek) return [{ t: 'doodle', bottom: true }, { t: 'doodle', bottom: false }];
    if (S.phase !== 'player') return out;
    for (var i = 0; i < S.hand.length; i++) if (canPlay(S, i)) out.push({ t: 'play', i: i });
    if (!S.id.ex) {
      if (S.id.side === 'hero') { out.push({ t: 'swing' }); out.push({ t: 'tidy' }); }
      else if (!S.id.noRest && S.id.hp < S.id.max) out.push({ t: 'rest' });
    }
    if (!S.id.flipped) out.push({ t: 'flip' });
    if (!S.id.power && S.id.side === 'ae' && ((S.hero === 'tin' && !S.id.tough) || (S.hero === 'ninja' && S.edeck.length))) out.push({ t: 'power' });
    allies(S).forEach(function (a) { if (!a.ex) { out.push({ t: 'aswing', u: a.u }); out.push({ t: 'atidy', u: a.u }); } });
    S.play.forEach(function (c) { if (!c.ex && P[c.c].use) out.push({ t: 'use', u: c.u }); });
    S.vil.att.forEach(function (a) { out.push({ t: 'cut', u: a.u }); });
    out.push({ t: 'end' });
    return out;
  }
  function blockers(S) {
    var w = [];
    if (S.id.side === 'hero' && !S.id.ex) w.push('id');
    allies(S).forEach(function (a) { if (!a.ex) w.push('a:' + a.u); });
    return w;
  }

  // ---- one action -----------------------------------------------------------------------------
  // Returns { ok, why }. Changes S in place. A player-phase action keeps an undo copy in S.hist
  // until a card is drawn or revealed.
  // opt.manual: the villain phase waits; call advance(S) for each step (the page shows them one by one).
  function act(S, a, opt) {
    MANUAL = !!(opt && opt.manual);
    if (S.over) return no('The game is over.');
    if (a.t === 'undo') {
      if (!S.hist.length || S.phase !== 'player') return no('Nothing to undo.');
      var back = JSON.parse(S.hist.pop()), keep = S.hist;
      for (var k in S) if (Object.prototype.hasOwnProperty.call(S, k)) delete S[k];
      for (k in back) S[k] = back[k];
      S.hist = keep; return { ok: true };
    }
    if (S.pend) return answer(S, a);
    if (S.peek) {
      if (a.t !== 'doodle') return no('Pick: keep it on top, or put it at the bottom.');
      if (a.bottom) { var c = S.edeck.pop(); S.edeck.unshift(c); log(S, E[c].nm + ' goes to the bottom.'); }
      S.peek = null; return { ok: true };
    }
    if (S.phase !== 'player') return no('Not your turn.');
    var snap = snapshot(S), r = playerAct(S, a);
    if (r.ok && a.t !== 'end' && S.phase === 'player' && !S.over && r.undo !== false) { S.hist.push(snap); if (S.hist.length > 12) S.hist.shift(); }
    return r;
  }
  function snapshot(S) { var h = S.hist; S.hist = []; var s = JSON.stringify(S); S.hist = h; return s; }
  function no(why) { return { ok: false, why: why }; }

  function playerAct(S, a) {
    var id = S.id, h = hero(S), t;
    switch (a.t) {
      case 'flip':
        if (id.flipped) return no('You flip once a turn.');
        id.side = id.side === 'hero' ? 'ae' : 'hero'; id.flipped = true;
        log(S, 'Flip to ' + side(S).nm + '.');
        return { ok: true };
      case 'swing':
        if (id.side !== 'hero' || id.ex) return no('Your hero must be ready, on the hero side.');
        t = a.target || 'v'; if (!foe(S, t)) return no('Pick a foe.');
        id.ex = true; hitFoe(S, t, swingOf(S)); log(S, h.hero.nm + ' Swings ' + swingOf(S) + '.');
        if (S.hero === 'ninja' && S.minions.length && !S.over) { var mn = a.cut != null ? foe(S, 'm:' + a.cut) : null; var tg = mn ? mn.o : S.minions.slice().sort(function (x, y) { return x.hp - y.hp; })[0]; hitFoe(S, 'm:' + tg.u, 1); log(S, 'Paper Cut: 1 to ' + E[tg.c].nm + '.'); }
        return { ok: true };
      case 'tidy':
        if (id.side !== 'hero' || id.ex) return no('Your hero must be ready, on the hero side.');
        t = a.target || 'main'; if (!scheme(S, t)) return no('Pick a scheme.');
        id.ex = true; tidy(S, t, tidyOf(S)); log(S, h.hero.nm + ' Tidies ' + tidyOf(S) + '.');
        return { ok: true };
      case 'rest':
        if (id.side !== 'ae' || id.ex) return no('Rest on the alter-ego side, while ready.');
        if (id.noRest) return no('Oil Can: no Rest this turn.');
        id.ex = true; log(S, h.ae.nm + ' Rests: heal ' + heal(S, restOf(S)) + '.');
        return { ok: true };
      case 'power':
        if (id.power || id.side !== 'ae') return no('Once a round, on the alter-ego side.');
        if (S.hero === 'tin') { if (id.tough) return no('Only with no Tough.'); id.power = true; draw(S, 1); log(S, 'Key Turn: draw 1.'); return { ok: true, undo: false }; }
        if (S.hero === 'ninja') { if (!S.edeck.length) return no('The encounter deck is empty.'); id.power = true; S.peek = S.edeck[S.edeck.length - 1]; S.hist = []; return { ok: true, undo: false }; }
        return no('Pantry works by itself when you play an ally.');
      case 'aswing': case 'atidy':
        var al = find(S, a.u); if (!al || P[al.c].ty !== 'ally' || al.ex) return no('Pick a ready ally.');
        var st = P[al.c][a.t === 'aswing' ? 'sw' : 'td'];
        if (a.t === 'aswing') { t = a.target || 'v'; if (!foe(S, t)) return no('Pick a foe.'); al.ex = true; hitFoe(S, t, st[0] + mod(S, 'allySwing')); }
        else {
          t = a.target || 'main'; if (!scheme(S, t)) return no('Pick a scheme.'); al.ex = true;
          var more = S.hero === 'witch' && S.id.side === 'hero' && !S.id.stir ? 1 : 0; if (more) { S.id.stir = true; log(S, 'Stir: 1 more mess off.'); }
          tidy(S, t, st[0] + more);
        }
        log(S, P[al.c].nm + (a.t === 'aswing' ? ' Swings' : ' Tidies') + ', then takes ' + st[1] + '.');
        if (find(S, al.u)) hurtAlly(S, al, st[1]);
        return { ok: true };
      case 'use':
        var c = find(S, a.u); if (!c || c.ex || !P[c.c].use) return no('Pick a ready card with Use.');
        var u = P[c.c].use, r = effect(S, u, a.target, P[c.c].nm); if (!r.ok) return r;
        c.ex = true; return r;
      case 'cut':
        var at = null; S.vil.att.forEach(function (x) { if (x.u === a.u) at = x; }); if (!at) return no('Pick an attachment.');
        var pay = a.pay || []; if (!payOk(S, pay, E[at.c].cut, null, -1)) return no('Pay ' + E[at.c].cut + '.');
        removeIdx(S, pay).forEach(function (x) { S.discard.push(x); });
        S.vil.att.splice(S.vil.att.indexOf(at), 1); S.edisc.push(at.c); log(S, E[at.c].nm + ' comes off.');
        return { ok: true };
      case 'play': return play(S, a);
      case 'end': return endTurn(S, a);
    }
    return no('Unknown action.');
  }

  function play(S, a) {
    var i = a.i, cid = S.hand[i]; if (!cid) return no('No such card.');
    var c = P[cid], cost = costOf(S, cid), pay = a.pay || [];
    if (c.ty === 'resource') return no('Resource cards only pay.');
    if (c.side && c.side !== S.id.side) return no(c.side === 'hero' ? 'Hero side only.' : 'Alter-ego side only.');
    if (c.ty === 'ally' && allies(S).length >= 3) return no('3 allies at most.');
    if (!payOk(S, pay, cost, c.need, i)) return no('Pay ' + cost + (c.need ? ' with a ' + ({ p: 'Pin', b: 'Button', d: 'Bead' })[c.need] : '') + '.');
    var kind = targetKind(c.fx);
    if (kind && c.fx !== 'readyAlly' && !(kind === 'foe' ? foe(S, a.target || 'v') : scheme(S, a.target || 'main'))) return no('Pick a target.');
    if (c.fx === 'readyAlly' && !allyBy(S, a.target)) return no('Pick an ally.');
    // take the card and its payment out of the hand
    var ids = removeIdx(S, pay.concat([i])), me = ids.splice(ids.indexOf(cid), 1)[0];
    ids.forEach(function (x) { S.discard.push(x); });
    if (c.ty === 'ally' && S.hero === 'witch' && S.id.side === 'ae' && !S.id.power && c.cost + pass(S, 'allyTax') > 0) S.id.power = true;
    S.stat.cards++;
    if (c.ty === 'event') { effect(S, c, a.target, c.nm); S.discard.push(me); return { ok: true }; }
    var o = { u: S.uid++, c: me, ex: false };
    if (c.ty === 'ally') o.hp = c.hp;
    S.play.push(o); log(S, c.nm + ' comes in.');
    return { ok: true };
  }

  // Event and Use effects. src names the card in the log.
  function effect(S, c, target, src) {
    var n = c.n || 0, t;
    switch (c.fx) {
      case 'dmg':
        t = target || 'v'; if (!foe(S, t)) return no('Pick a foe.');
        if (c.toughPlus && S.id.tough) n += c.toughPlus;
        hitFoe(S, t, n); log(S, src + ': deal ' + n + '.'); return { ok: true };
      case 'starfold':
        t = target || 'v'; if (!foe(S, t)) return no('Pick a foe.');
        var rest = foes(S).filter(function (x) { return x !== t; });
        hitFoe(S, t, n); rest.forEach(function (x) { hitFoe(S, x, 1); }); log(S, src + ': 2, and 1 to each other foe.'); return { ok: true };
      case 'tidy':
        t = target || 'main'; if (!scheme(S, t)) return no('Pick a scheme.');
        tidy(S, t, n); log(S, src + ': take ' + n + ' mess off.'); return { ok: true };
      case 'sweep': schemes(S).forEach(function (x) { tidy(S, x, n); }); log(S, src + ': 2 mess off each scheme.'); return { ok: true };
      case 'heal': log(S, src + ': heal ' + heal(S, n) + '.'); return { ok: true };
      case 'healAll': heal(S, n); allies(S).forEach(function (al) { al.hp = Math.min(al.hp + n, P[al.c].hp); }); log(S, src + ': heal 2 all round.'); return { ok: true };
      case 'blockUp': S.id.blockUp += n; log(S, src + ': Block +' + n + ' this round.'); return { ok: true };
      case 'readyId': S.id.ex = false; log(S, src + ': your hero is ready.'); return { ok: true };
      case 'readyAlly': var al = allyBy(S, target); if (!al) return no('Pick an ally.'); al.ex = false; log(S, src + ': ' + P[al.c].nm + ' is ready.'); return { ok: true };
      case 'brew':
        var b = allyBy(S, target) || allies(S)[0];
        if (b) b.hp = Math.min(b.hp + 1, P[b.c].hp);
        draw(S, 1); log(S, src + ': heal an ally 1, draw 1.'); return { ok: true, undo: false };
    }
    return no('Nothing happens.');
  }

  function endTurn(S, a) {
    if (a.discard && a.discard.length) removeIdx(S, a.discard).forEach(function (x) { S.discard.push(x); });
    var n = handSize(S) - S.hand.length; if (n > 0) draw(S, n);
    S.id.ex = false; S.id.flipped = false; S.id.noRest = false;
    S.play.forEach(function (c) { c.ex = false; });
    S.hist = [];
    S.phase = 'villain';
    log(S, 'Villain phase.');
    S.vq = [{ k: 'accel' }, { k: 'vact' }].concat(S.minions.map(function (m) { return { k: 'mact', u: m.u }; }), [{ k: 'deal' }, { k: 'endround' }]);
    if (!MANUAL) run(S);
    return { ok: true };
  }

  // ---- the villain phase ----------------------------------------------------------------------
  var MANUAL = false;
  function advance(S) { if (S.over || S.pend || !S.vq.length) return false; step(S, S.vq.shift()); return true; }
  function run(S) {
    while (!S.over && !S.pend && S.vq.length) step(S, S.vq.shift());
  }
  function boost(S) {
    var c = edraw(S); if (!c) return 0;
    S.edisc.push(c); var n = E[c].boost || 0;
    S.lastBoost = { c: c, n: n }; log(S, 'Boost: ' + E[c].nm + ' +' + n + '.');
    return n;
  }
  function step(S, s) {
    switch (s.k) {
      case 'accel':
        if (pass(S, 'spread')) S.sides.forEach(function (x) { x.mess += 1; });
        addMess(S, S.main.accel + S.main.extra + pass(S, 'accel'), 'the main scheme');
        return;
      case 'vact':
        if (S.id.side === 'ae') { addMess(S, vsch(S) + boost(S), V[S.villain].nm + ' schemes'); return; }
        attack(S, V[S.villain].nm, vatk(S) + boost(S), 'v');
        return;
      case 'mact':
        var m = null; S.minions.forEach(function (x) { if (x.u === s.u) m = x; }); if (!m) return;
        if (S.id.side === 'ae') { addMess(S, E[m.c].sch, E[m.c].nm + ' schemes'); return; }
        attack(S, E[m.c].nm, E[m.c].atk, 'm:' + m.u);
        return;
      case 'deal':
        var n = 1 + S.extraDeal; S.extraDeal = 0;
        for (var i = 0; i < n; i++) S.vq.unshift({ k: 'reveal' });
        return;
      case 'reveal': var c = edraw(S); if (c) { S.hist = []; reveal(S, c); } return;
      case 'endround':
        S.round++; S.phase = 'player';
        S.id.power = false; S.id.dent = false; S.id.ret = false; S.id.stir = false; S.id.blockUp = 0;
        if (S.id.stun) { S.id.stun = false; S.id.ex = true; log(S, 'Ironed Flat: your hero starts this turn used.'); }
        S.lastBoost = null;
        log(S, 'Round ' + S.round + '.');
        return;
    }
  }
  function attack(S, who, dmg, src) {
    if (dmg <= 0) { log(S, who + ' swings for 0.'); return; }
    if (!blockers(S).length) { hurtId(S, dmg, who); return; }
    S.pend = { k: 'block', who: who, dmg: dmg, src: src };
  }
  function reveal(S, c) {
    var e = E[c]; log(S, 'Encounter: ' + e.nm + '.');
    S.lastReveal = c;
    switch (e.ty) {
      case 'minion':
        S.minions.push({ u: S.uid++, c: c, hp: e.hp + pass(S, 'minionHp') });
        break;
      case 'side': S.sides.push({ u: S.uid++, c: c, mess: e.mess }); break;
      case 'attach':
        S.vil.att.push({ u: S.uid++, c: c });
        if (e.fx === 'fuzz') { S.vil.hp = Math.min(S.vil.max + 3, S.vil.hp + 3); S.vil.max = Math.max(S.vil.max, S.vil.hp); S.vil.tough = 1; }
        break;
      case 'chore': S.pend = { k: 'chore', c: c }; return;
      case 'treachery': treachery(S, c); S.edisc.push(c); break;
    }
    if (e.surge && !S.over) S.vq.unshift({ k: 'reveal' });
  }
  function treachery(S, c) {
    var e = E[c], n = e.n || 0;
    switch (e.fx) {
      case 'sneeze': if (S.id.side === 'hero') hurtId(S, n, e.nm); else addMess(S, n, e.nm); return;
      case 'mainMess': addMess(S, n, e.nm); return;
      case 'creak': addMess(S, 1, e.nm); if (S.id.side === 'hero') hurtId(S, 1, e.nm); return;
      case 'hitId': hurtId(S, n, e.nm); return;
      case 'allyHit': var al = allies(S); if (!al.length) hurtId(S, n, e.nm); else al.forEach(function (a) { hurtAlly(S, a, n); }); return;
      case 'discardRandom': if (S.hand.length) { var k = Math.floor(rnd(S) * S.hand.length); S.discard.push(S.hand.splice(k, 1)[0]); log(S, 'You drop a card.'); } if (S.id.side === 'hero') hurtId(S, 1, e.nm); return;
      case 'soggy': if (S.id.ex) hurtId(S, n, e.nm); else { S.id.ex = true; S.id.stun = true; } return;
      case 'rival':
        if (S.rivalIn) { S.vq.unshift({ k: 'reveal' }); log(S, 'Your rival is already here: surge.'); return; }
        var r = hero(S).rival; S.rivalIn = true;
        S.minions.push({ u: S.uid++, c: r.minion, hp: E[r.minion].hp + pass(S, 'minionHp') });
        S.sides.push({ u: S.uid++, c: r.side, mess: E[r.side].mess });
        r.treach.forEach(function (x) { S.edeck.splice(Math.floor(rnd(S) * (S.edeck.length + 1)), 0, x); });
        log(S, 'Your rival ' + E[r.minion].nm + ' comes in.');
        return;
    }
  }
  // The player's answer in the villain phase.
  function answer(S, a) {
    var p = S.pend;
    if (p.k === 'block') {
      if (a.t !== 'block') return no('Block or take it.');
      var w = a.who, dmg = p.dmg;
      if (w === 'id') {
        if (S.id.side !== 'hero' || S.id.ex) return no('Your hero can\u2019t Block now.');
        S.id.ex = true; var left = Math.max(0, dmg - blockOf(S));
        log(S, 'You Block ' + blockOf(S) + '.'); S.pend = null; hurtId(S, left, p.who);
        if (S.hero === 'tin' && !S.over) { if (!pass(S, 'noTough')) S.id.tough = 1; var back = !S.id.ret; if (back) { S.id.ret = true; hitFoe(S, p.src, 1); } log(S, 'Shield Up: Tough' + (back ? ', and 1 back at ' + p.who : '') + '.'); }
      } else if (w) {
        var al = allyBy(S, w); if (!al || al.ex) return no('Pick a ready ally.');
        al.ex = true; S.pend = null; var hit = Math.max(0, dmg - (P[al.c].soak || 0));
        log(S, P[al.c].nm + ' Blocks ' + p.who + '.'); if (hit) hurtAlly(S, al, hit);
      } else { S.pend = null; hurtId(S, dmg, p.who); }
      if (!MANUAL) run(S); return { ok: true };
    }
    if (p.k === 'chore') {
      if (a.t !== 'chore') return no('Pay 2, or take the chore.');
      var e = E[p.c], pay = a.pay || [];
      if (pay.length) {
        if (!payOk(S, pay, 2, null, -1)) return no('Pay 2.');
        removeIdx(S, pay).forEach(function (x) { S.discard.push(x); });
        S.removed.push(p.c); log(S, 'You pay for ' + e.nm + '. It is gone for good.');
      } else {
        S.edisc.push(p.c);
        if (e.fx === 'noRest') { S.id.noRest = true; log(S, e.nm + ': no Rest next turn.'); }
        if (e.fx === 'stun') S.id.stun = true;
        if (e.fx === 'loseAlly') {
          var als = allies(S).sort(function (x, y) { return P[x.c].cost - P[y.c].cost; });
          if (als.length) { S.play.splice(S.play.indexOf(als[0]), 1); S.discard.push(als[0].c); log(S, e.nm + ': ' + P[als[0].c].nm + ' goes.'); } else hurtId(S, 2, e.nm);
        }
      }
      S.pend = null; if (!MANUAL) run(S); return { ok: true };
    }
    return no('?');
  }

  // ---- save -----------------------------------------------------------------------------------
  var KEY = 'og.pipdefenders.v1';
  function valid(S) {
    return !!(S && S.v === 1 && H[S.hero] && V[S.villain] && S.id && Array.isArray(S.hand) && Array.isArray(S.deck) && Array.isArray(S.vq) &&
      S.hand.every(function (c) { return !!P[c]; }) && S.edeck.every(function (c) { return !!E[c]; }));
  }

  var API = { Cards: C, newGame: newGame, act: act, advance: advance, run: run, moves: moves, canPlay: canPlay, costOf: costOf, payOk: payOk, payValue: payValue,
    targets: targets, targetKind: targetKind, needsTarget: needsTarget, blockers: blockers, stageDef: stageDef, swingOf: swingOf, tidyOf: tidyOf,
    blockOf: blockOf, restOf: restOf, vatk: vatk, vsch: vsch, handSize: handSize, allies: allies, find: find, pass: pass, clone: clone,
    valid: valid, KEY: KEY, side: side, hero: hero };
  if (typeof module === 'object' && module.exports) module.exports = API;
  else root.PipDefenders = API;
})(this);
