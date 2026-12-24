// Pip Climb rules, part 15: the end of your turn, the foe's move, a run lost or over. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var P = priv.P, T = priv.T, W = priv.W, addAura = priv.addAura, addChill = priv.addChill, addFd = priv.addFd,
      addGrudge = priv.addGrudge, arrowBurn = priv.arrowBurn, dmgFoe = priv.dmgFoe, fdCurseTick = priv.fdCurseTick,
      fdFester = priv.fdFester, fdRevive = priv.fdRevive, fdSummonTick = priv.fdSummonTick, foeTake = priv.foeTake,
      gain = priv.gain, halfway = priv.halfway, has = priv.has, ouch = priv.ouch, startTurn = priv.startTurn,
      thornsEv = priv.thornsEv, tr = priv.tr, ward = priv.ward, winFight = priv.winFight, youWeak = priv.youWeak;
  D.POINTS = { fight: 100, elite: 250, boss: 300, room: 20, fast: 20, hp: 10, deep: 500 };

  // End your turn: burn, then the foe's move, then your next roll. Returns events.
  D.endTurn = function (s) {
    var f = s.fight, ev = [];
    if (!f || s.phase !== 'fight') return ev;
    if (f.burn) {
      var b = Math.min(Math.floor(f.burn * (1 + W(s, 'burnX'))), f.hp);   // v1.32.0 Deep Burn: burn deals more (burnX 0.5: half again, round down)
      foeTake(f, b);
      if (f.hp <= 0) { ev.push({ k: 'burned', n: b }); winFight(s, ev); if (s.phase !== 'fight') return ev; }
      // v1.26.0 tuning (rules 2+): burn drops by 1 after it ticks. The Torch's share never tops the burn left.
      else if ((s.rules || 1) >= 2) { if (!W(s, 'noFade')) f.burn = Math.max(0, f.burn - D.BURN_FADE); f.torchB = Math.min(f.torchB || 0, f.burn); ev.push({ k: 'burned', n: b, left: f.burn }); }   // v1.32.0 Undying Flame
      else ev.push({ k: 'burned', n: b });
    }
    // v1.32.0 weapon trees, at the end of your turn: Cold Bite (1 a Chill), Acid Pool (half the Corrode). Past guard.
    var zap = (W(s, 'bite') ? Math.floor((f.chill || 0) * W(s, 'bite') / 2) : 0) + (W(s, 'pool') ? Math.floor((f.corrode || 0) / 2) : 0);   // bite 1: 1 for each 2 Chill
    if (zap > 0) {
      zap = Math.min(zap, f.hp); foeTake(f, zap); ev.push({ k: 'zap', n: zap, name: W(s, 'bite') ? 'Cold Bite' : 'Acid Pool' });
      if (f.hp <= 0) { winFight(s, ev); if (s.phase !== 'fight') return ev; }
    }
    // Foe dice round 2, Drink: the damage this turn splits (back at you past block, the boss heals, its block next move).
    if (f.drk) {
      var dk = D.drinkSplit(f.drk.x); f.drk = null;
      if (dk.through) f.hp = Math.max(0, f.hp - dk.through);
      ev.push({ k: 'drink', x: dk.through + 3 * dk.back, back: dk.back, heal: dk.heal, guard: dk.guard, through: dk.through });
      if (f.hp <= 0) { winFight(s, ev); if (s.phase !== 'fight') return ev; }
      else {
        var dh = Math.min(dk.heal, f.max - f.hp); f.hp += dh; f.drinkG = (f.drinkG || 0) + dk.guard;
        var db = Math.min(s.hp, dk.back); s.hp -= db; ouch(s, db);
      }
    }
    // Waste Not: each die you could have used and left becomes a Mote after the foe's move.
    var wasteN = tr(f, 'waste') ? D.wasted(s) : 0;
    // Dice left unused (a stuck die does not count): Brace and Sting (v1.31.0).
    var un = f.hands ? 0 : f.dice.filter(function (x) { return x.on < 0 && !x.stuck; }).length;   // v1.82.0 the Magician places all 10
    // v1.26.0 Brace: each unused die is 1 block for this move (the Mage: 1 Aura for every 2, kept as Aura).
    if (has(s, 'brace')) {
      var bn = f.aura != null ? addAura(s, f, Math.floor(un / 2)) : gain(s, un);
      if (f.aura == null) f.pBlock += bn;
      if (bn) ev.push({ k: 'brace', n: bn, dice: un, aura: f.aura != null });
    }
    if (un && tr(f, 'sting')) { ouch(s, Math.min(un, s.hp)); s.hp = Math.max(0, s.hp - un); ev.push({ k: 'trait', id: 'sting', n: un }); }
    // Weak and Clumsy count your turns: the turn that just ended is one of them.
    if (f.weak > 0) f.weak--;
    if (f.clumsy > 0) f.clumsy--;
    if (f.mute > 0) f.mute--;   // v1.26.0
    // v1.56.0 Rune Hoard: mana kept at the end of your turn gives Aura (1 for each `store`); the mana stays.
    if (W(s, 'store') && f.mana != null && f.mana >= W(s, 'store')) { var sa = addAura(s, f, Math.floor(f.mana / W(s, 'store'))); if (sa) ev.push({ k: 'aura', n: sa, total: f.aura, store: true }); }
    if (f.fd && f.fd.length && s.hp > 0) fdCurseTick(s, f, ev);   // foe dice: Vesicle, Ooze
    if (s.hp > 0) {
      foeMove(s, f, ev);
      if (s.phase !== 'fight') return ev;
      if (wasteN && s.hp > 0) { ev.push({ k: 'waste', n: wasteN }); for (var wq = 0; wq < wasteN; wq++) addFd(s, f, 'mote', ev); }
    }
    // v1.56.0 Wall Back: block left after the foe's move hits it (1 for each `wallBack`, through guard); that block is used up.
    if (W(s, 'wallBack') && f.thorns != null && f.pBlock > 0) {
      var wbk = Math.min(f.hp, Math.floor(f.pBlock / W(s, 'wallBack')));
      if (wbk > 0) { f.pBlock -= wbk * W(s, 'wallBack'); f.hp -= wbk; ev.push({ k: 'zap', n: wbk, name: 'Wall Back' }); if (f.hp <= 0) { winFight(s, ev); return ev; } }
    }
    // v1.132.0 Corrode fades (every class, every source): D.CORRODE_FADE a turn; the Trap's timed share (f.tcor) goes first.
    if (f.corrode > 0 && D.CORRODE_FADE) { var cfd = Math.min(f.corrode, D.CORRODE_FADE); f.corrode -= cfd; if (f.tcor) f.tcor.n = Math.max(0, f.tcor.n - cfd); ev.push({ k: 'corrodefade', total: f.corrode }); }
    // v1.28.0 Guardian, after the foe's move: Hold Fast keeps the block left, Taunt and Unbreakable are used, Thorns drop.
    if (f.thorns != null) {
      if (f.hold) { f.keep = Math.min(f.pBlock, f.holdCap || D.GTUNE.holdMax); f.hold = false; f.holdCap = 0; if (f.keep) ev.push({ k: 'kept', n: f.keep }); }   // v1.33.0 Hold Fast: a 6 keeps 3
      f.taunt = false; f.unb = false;
      // v1.29.0 tree (Slow Thorns): they drop only at the end of every 2nd turn.
      if (f.thorns > 0 && !W(s, 'noFadeT') && !f.tkeep && (!T(s, 'thornsSlow') || f.turn % 2 === 0)) { f.thorns = Math.max(0, f.thorns - D.cls('guardian').thornsFade); ev.push({ k: 'thornsfade', total: f.thorns }); }
      if (f.gth) { thornsEv(f, f.gth, ev); ev[ev.length - 1].root = true; f.gth = 0; }   // v1.56.0 Root Thorns: for the next move
    }
    if (f.burl) { f.keep = Math.min(D.BURL_KEEP, f.pBlock); f.burl = false; if (f.keep) ev.push({ k: 'kept', n: f.keep }); }   // v1.58.0 Burl Guard
    // v1.41.0 Snail Shell: block left after the foe's move (past what Hold Fast keeps), up to D.SHELL, stays a turn.
    if (has(s, 'shell') && f.aura == null) { f.shell = Math.min(D.SHELL, Math.max(0, f.pBlock - (f.keep || 0))); if (f.shell) ev.push({ k: 'shell', n: f.shell }); }
    if (!D.DODGE_KEEP) f.evade = false;
    f.halfE = false;
    if (lost(s, f, ev)) return ev;
    startTurn(s);
    return ev;
  };
  // Waste Not: dice left now that something could still take (a card, Aim, a foe die; the Grove and wells are cards);
  // not used, not stuck. The Sentry Die only while a foe die is on you. v1.82.0 the Magician places all 10: none of its
  // dice count (the design's 11th die does not exist yet); the Sentry Die does.
  D.wasted = function (s) {
    var f = s.fight, n = 0;
    if (!f || s.phase !== 'fight') return 0;
    for (var d = 0; d < (f.hands ? 0 : f.dice.length); d++) {
      var x = f.dice[d];
      if (x.on >= 0 || x.stuck) continue;
      var ok = false;
      for (var c = 0; c < s.gear.length && !ok; c++) if (!D.why(s, d, c)) ok = true;
      if (!ok && D.cls(s.cls).aim && !D.cantAim(s, d)) ok = true;
      if (!ok && f.fd) for (var j = 0; j < f.fd.length && !ok; j++) if (!D.cantFd(s, d, j)) ok = true;
      if (ok) n++;
    }
    if (f.sd && f.sd.on < 0 && f.fd && f.fd.some(function (o, j) { return !D.cantFd(s, D.SD, j); })) n++;
    return n;
  };
  // The foe's move (the end of your turn). It may end the fight (a kill from
  // Thorns or Mirror). v1.31.0: its block is its guard again first (Rising Tide: guard +1), then the move.
  function foeMove(s, f, ev) {
    // v1.93.0 bosses-3, before the move: the Fuse grows; Wane drains your max health 1 (health over it goes too), and
    // Fury and Grudge get 1 as from a hit (The Pale Hour never hits).
    if (tr(f, 'fuse')) { f.fuse = (f.fuse || 0) + f.fuseN; ev.push({ k: 'trait', id: 'fuse', up: f.fuseN, n: f.fuse }); }
    if (tr(f, 'wane') && !f.fixed) {
      var wn = Math.min(D.B3.wane, s.maxHp - 1);
      s.maxHp -= wn; if (s.hp > s.maxHp) s.hp = s.maxHp;
      ev.push({ k: 'trait', id: 'wane', n: wn, max: s.maxHp });
      if (f.furyOk && !(f.mute > 0)) f.fury = Math.min(D.furyMax(s), (f.fury || 0) + 1);
      if (f.grudge != null && !(f.mute > 0)) addGrudge(s, f, 1);
    }
    var mv = D.intent(f), wasHit = f.hp < f.turnHp;
    var wu = mv.blow;   // v1.93.0 the Blow: the step does not move on
    if (mv.blow) { f.wind = false; if (mv.broke && !f.stun) ev.push({ k: 'trait', id: 'windup', broke: true, n: mv.n }); }
    if (mv.wind && !mv.stun) { f.wind = true; ev.push({ k: 'trait', id: 'windup', n: D.B3.windNeed }); }
    if (tr(f, 'windup') && !mv.blow) f.wuN = (f.wuN || 0) + 1;
    f.warded = null;   // v1.41.0: what your charms stop on this move
    if (tr(f, 'tide') && f.turn > 0 && (f.tide || 0) < D.TIDE_MAX) { f.guard++; f.tide = (f.tide || 0) + 1; }
    f.block = f.guard || 0;
    if (f.drinkG) { f.block += f.drinkG; f.drinkG = 0; }   // Drink: a third of your damage is its block now
    if (f.fd && f.fd.length) { fdSummonTick(s, f, ev); if (s.hp <= 0) return; }   // foe dice: the summons act first
    var held = f.held && !f.stun;   // v1.56.0 Stall Shot: this move waits a turn (the step does not move on)
    // v1.56.0 Nick Bolt: an attack (not stuck) first costs the foe its Bleed; a kill ends the move.
    if (mv.k === 'hit' && !mv.stun && f.bleed > 0) {
      var bd = Math.min(f.hp, f.bleed); f.hp -= bd; ev.push({ k: 'bled', n: bd, name: mv.name });
      if (f.hp <= 0) { winFight(s, ev); if (s.phase !== 'fight') return; }
    }
    if (f.stun) { f.stun = false; ev.push({ k: 'stunned' }); }
    else if (mv.broke) { /* v1.93.0 Wind-Up broken: no Blow */ }
    else if (held) { f.held = false; ev.push({ k: 'heldup', name: mv.name }); }
    else if (mv.k === 'hit' && f.dodge) ev.push({ k: 'dodged', name: mv.name });
    else if (mv.k === 'hit') {
      var total = 0, blocked = 0, missed = 0, got = 0, aur = 0, back = 0, thorn = 0, capped = 0, took = 0, full = 0, par = 0, big = 0;
      // v1.47.0 Bone Dice Game: block -3. The first block (or Aura) you gained fills the hole; what is left lands on the first hit.
      var hole = f.hole || 0;
      if (hole) { var fl = Math.min(hole, Math.max(0, f.pBlock)); f.pBlock -= fl; hole -= fl; if (f.aura > 0) { fl = Math.min(hole, f.aura); f.aura -= fl; hole -= fl; } }
      for (var i = 0; i < mv.x; i++) {
        // v1.23.0 Dodge: the next single hit misses (the others of the move still land).
        if (f.evade) { f.evade = false; missed++; continue; }
        if (f.utrap && mv.n - Math.min(f.pBlock, mv.n) >= D.ARMS.trapAt) { f.utrap = 0; missed++; continue; }   // v1.94.0 Trapdoor (Armsmaster tree): once a fight
        var mn = mv.n;   // v1.58.0 Wyvern boost: the next hit deals half (round up)
        if (f.halfE) { f.halfE = false; mn = Math.ceil(mv.n / 2); }
        // v1.26.0 Mirror: the next hit goes back at the foe instead (a kill stops the move).
        if (f.mirror) { f.mirror = false; f.mirT = f.turn; back += Math.min(f.hp, mn); f.hp = Math.max(0, f.hp - mn); if (f.hp <= 0) break; continue; }
        // v1.32.1 Quick Return leap: a quarter of the hit (round up) gets you, past block and Aura.
        var lp = f.leap ? D.leapHit(mn) : 0;
        var bl = f.leap ? 0 : Math.min(f.pBlock, mn);
        f.pBlock -= bl;
        blocked += bl;
        var au = f.aura && !f.leap ? Math.min(f.aura, mn - bl) : 0;   // v1.26.0 Aura: after block (the Mage has none)
        f.aura = f.aura != null ? f.aura - au : f.aura;
        aur += au;
        var past = f.leap ? lp : mn - bl - au;
        if (hole) { past += hole; hole = 0; }
        if (f.unb && past > 1) { capped += past - 1; past = 1; }   // v1.28.0 Unbreakable: 1 at most a hit
        total += past;
        if (past > 0) got++;
        took++; f.tookN = (f.tookN || 0) + 1;   // v1.30.1: a hit that reached you (blocked or not); v1.87.0 the fight's count (Thorn Oath task)
        if (mv.n >= D.GBIG_AT) big++;   // v1.48.0 Old Wounds: a big hit (blocked or not)
        // v1.32.0 trees: Parry (Dual Swords) on a hit you block; a hit blocked in full counts for Cold Spite.
        if (bl > 0 && W(s, 'parry')) { var pr = Math.min(f.hp, W(s, 'parry')); f.hp -= pr; par += pr; if (f.hp <= 0) break; }   // Parry: a hit you block, even in part
        if (past === 0 && bl > 0) full++;   // a hit blocked in full: Cold Spite
        // v1.28.0 Thorns: each hit that reaches you (blocked or not) costs the foe your Thorns. A kill stops the move.
        // v1.32.0 Sting Back (Spiked Shield tree): the 1st hit of the move meets more Thorns.
        if (f.thorns > 0) { var th = Math.min(f.hp, (f.thorns + (i === 0 ? W(s, 'thornsX') : 0)) * (1 + P(s, 'thornsX'))); f.hp -= th; thorn += th; if (s.weapon === 'spiked') f.thorns = Math.max(0, f.thorns - D.GTUNE.spikedUse); if (f.hp <= 0) break; }   // it_e5eda82b: a Spiked Shield run's Thorns are used up D.GTUNE.spikedUse a foe hit (Armsmaster: weapon 'arms', untouched; full L3 100 -> 88.5, 200 codes)
      }
      if (mv.chill) f.chill--;   // Chill: 1 used on this attack
      if (mv.chill && W(s, 'frost') && f.hp > 0) { var fb = Math.min(f.hp, W(s, 'frost')); f.hp -= fb; ev.push({ k: 'zap', n: fb, name: 'Rime Bite' }); }   // v1.56.0 Rime Bite
      if (aur > 0 && W(s, 'heat') && f.hp > 0) { var hb2 = Math.floor(aur / W(s, 'heat')); if (hb2) arrowBurn(f, hb2, ev); }   // v1.56.0 Scald Skin: Aura it took burns it
      if (back) ev.push({ k: 'mirrored', n: back, name: mv.name });
      if (thorn) ev.push({ k: 'thorned', n: thorn, name: mv.name });
      if (par) ev.push({ k: 'parried', n: par, name: mv.name });   // v1.32.0 Parry
      if (f.hp <= 0) { winFight(s, ev); if (s.phase !== 'fight') return; }
      ouch(s, Math.min(total, s.hp)); s.hp = Math.max(0, s.hp - total);
      ev.push({ k: 'hurt', n: total, blocked: blocked, name: mv.name, dodged: missed, x: mv.x, aura: aur, back: back });
      if (capped) ev[ev.length - 1].capped = capped;
      if (f.leap) ev[ev.length - 1].leap = true;   // v1.32.1 'Leap: took N'
      // v1.28.0 Grudge; v1.30.1: +1 for each hit you took, +2 for one past your block, at most the max; none from a Mute move.
      var gw = (took - got) * D.GTUNE.grudgeHit + got * D.GTUNE.grudgePast + big * T(s, 'gbig');
      if (gw && f.grudge != null && !(mv.fx && mv.fx.mute)) { var gg = addGrudge(s, f, gw); if (gg) ev.push({ k: 'grudgeup', n: gg, total: f.grudge }); if (gg && W(s, 'gthorn')) f.gth = W(s, 'gthorn'); }   // v1.56.0 Root Thorns (after the Thorns fade: endTurn)
      // Fury: +1 for each hit that reaches you, at most D.FURY_MAX. v1.26.0: none from a Mute move.
      // v1.37.0 (issue #5): blocked or not (was: only a hit past your block). A Duck, Mirror or a stunned foe gives none.
      if (took && f.furyOk && !(mv.fx && mv.fx.mute)) { var fw = f.fury || 0; f.fury = Math.min(D.furyMax(s), fw + took); if (f.fury > fw) ev.push({ k: 'furyup', n: f.fury - fw, total: D.furyDmg(s) }); }
      if (full && f.grudge != null && T(s, 'gblock') && !(mv.fx && mv.fx.mute)) { var gb = addGrudge(s, f, full * T(s, 'gblock')); if (gb) ev.push({ k: 'grudgeup', n: gb, total: f.grudge }); }   // v1.32.0 Cold Spite
      if (aur > 0 && W(s, 'auraChill')) ev.push({ k: 'chill', n: addChill(s, f, W(s, 'auraChill')), total: f.chill });   // v1.32.0 Cold Aura
      // v1.31.0 traits: Greedy steals gold, Hex Touch's first hit past your block leaves you Weak 1.
      if (got && tr(f, 'greedy') && s.gold > 0) { var gs = Math.min(s.gold, D.GREEDY * got); s.gold -= gs; ev.push({ k: 'trait', id: 'greedy', n: gs }); }
      if (got && tr(f, 'hextouch') && !f.hexed) {
        f.hexed = true;
        var hw = ward(s, f, 'weak');   // v1.41.0: Hex Touch's Weak is Weak (Steady Charm, Catch Knot)
        if (hw) ev.push({ k: 'blocked', s: 'weak', by: hw, trait: 'hextouch' });
        else { youWeak(f, 1); ev.push({ k: 'trait', id: 'hextouch', n: 1 }); }
      }
    } else if (mv.k === 'guard') { f.block += mv.n; ev.push({ k: 'guard', n: mv.n }); }
    else if (mv.k === 'rage') { f.rage += mv.n; ev.push({ k: 'rage', n: mv.n }); }
    else if (mv.k === 'heal') { var h = Math.min(mv.n, f.max - f.hp); f.hp += h; ev.push({ k: 'fheal', n: h }); }
    else if (mv.k === 'hex') { var xw = ward(s, f, 'hex'); if (xw) ev.push({ k: 'blocked', s: 'hex', by: xw }); else { f.hex = 1; ev.push({ k: 'hex' }); } }   // v1.41.0 Clang Bell, Catch Knot
    // v1.30.0 Fire Coat: the foe attacked (not stuck in the net): burn +1 for each cast this turn (Fire Well: +2).
    if (mv.g && !mv.stun) { f.block += mv.g; ev.push({ k: 'guard', n: mv.g }); }   // v1.93.0 The Pale Hour: block with the move
    if (mv.k === 'hit' && !mv.stun && f.flame > 0) { arrowBurn(f, f.flame * D.flameBurn(s), ev); if (has(s, 'mastery') && f.hp > 0) ev.push({ k: 'dmg', n: dmgFoe(f, f.flame * D.MASTERY), mastery: true }); }   // v1.39.0 Bellows Mastery: 1 a Fire Coat cast
    // v1.21.0 rules 2: the move's status (not when the foe was stuck in the net).
    if (mv.fx && !mv.stun) for (var sk in mv.fx) {
      var wd = ward(s, f, sk);   // v1.41.0 status charms
      if (wd) { ev.push({ k: 'blocked', s: sk, by: wd }); continue; }
      if (sk === 'weak') youWeak(f, mv.fx[sk]); else f[sk] = Math.max(f[sk] || 0, mv.fx[sk]);   // Weak bands: your Weak adds up
      ev.push({ k: 'status', s: sk, n: mv.fx[sk] });
    }
    if (mv.fd && !mv.stun) addFd(s, f, mv.fd, ev);   // foe dice: the move's die
    if (mv.k === 'fester' && !mv.stun) fdFester(s, f, mv.n, ev);
    if (mv.rev != null && !mv.stun) fdRevive(s, f, ev);
    if (mv.k === 'hit' && !mv.stun) { f.pin = 0; f.numb = 0; }   // v1.37.0 Burr Arrow: used by the next attack (a net stun keeps it); v1.56.0 Dull Sting
    if (f.fweak > 0) f.fweak--;   // Trap: counts the foe's moves
    // v1.31.0 traits after the move: Hungry heals when you did not hurt it this turn; Grows every 2nd turn.
    if (f.turn > 0 && tr(f, 'hungry') && !wasHit && f.hp < f.max) { var hh = Math.min(D.HUNGRY, f.max - f.hp); f.hp += hh; ev.push({ k: 'trait', id: 'hungry', n: hh }); }
    if (f.turn > 0 && f.turn % 2 === 0 && tr(f, 'grows')) { f.rage++; ev.push({ k: 'trait', id: 'grows', n: 1 }); }
    halfway(s, f, ev);
    if (!held && !wu && !mv.end) f.step++;
    if (tr(f, 'wane') && s.hp > 0 && s.hp <= 1 && !f.doomEnd) { f.doomEnd = true; ev.push({ k: 'trait', id: 'wane', end: true }); }   // v1.93.0: from now on, End 99
    f.hole = 0;   // v1.47.0: the hole lasts one foe move
  }
  // Out of health after the foe's move: the Bone Charm, Up Again, Zen, or the run is lost (true).
  function lost(s, f, ev) {
    if (s.hp <= 0 && !f.fixed && has(s, 'bone') && !s.boneUsed) { s.boneUsed = true; s.hp = 1; ev.push({ k: 'saved' }); }
    // v1.29.0 Up Again (tree): once a run, after the Bone Charm.
    if (s.hp <= 0 && !f.fixed && T(s, 'wind') && !s.windUsed) { s.windUsed = true; s.hp = Math.max(1, Math.ceil(s.maxHp * T(s, 'wind') - 1e-9)); ev.push({ k: 'upagain', n: s.hp }); }
    if (s.hp <= 0 && s.level === D.ZEN) { s.hp = 1; ev.push({ k: 'zen' }); }
    if (s.hp <= 0) {
      ev.push({ k: 'dead' });
      // v1.33.0: the fight's start is kept (s.lostSnap) for Retry fight on the run-over screen.
      if (f.fixed) { s.hp = 1; } else { s.cleared[s.floor - 1].push(-1 - s.at); s.lostSnap = s.snapFight || null; s.snapTurn = s.snapFight = null; endRun(s, s.floor === D.DEEP); return true; }   // floor 4: the run is won already
    }
    return false;
  }

  function endRun(s, won) {
    s.phase = 'over';
    s.over = { won: won, floor: s.floor, score: D.score(s).total };
    if (s.floor === D.DEEP) s.over.deep = s.deepWon ? 'won' : 'lost';
  }


  priv.endRun = endRun; priv.lost = lost;
})(typeof window !== 'undefined' ? window : globalThis);
