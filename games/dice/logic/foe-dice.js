// Pip Climb rules, part 5: stuck dice and foe dice (curse and summon dice). Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var T = priv.T, X = priv.X, has = priv.has, mix = priv.mix, ouch = priv.ouch, tr = priv.tr;
  function passiveBlock() { return priv.passiveBlock.apply(this, arguments); }   // in a later part
  // Dice you cannot use this turn (die.stuck): Dice Thief takes the highest, Sticky one at random, Doubles one of a pair.
  D.STUCK = { thief: 'taken by the Dice Thief', sticky: 'stuck (Sticky)', pair: 'lost (Doubles: a pair)' };
  // v1.82.0 the Magician: the die is locked instead (rolled, never re-rolled, still placed).
  function stuckDice(s, f) {
    var key = f.hands ? 'lock' : 'stuck';
    var free = function () { return f.dice.map(function (x, i) { return x[key] ? -1 : i; }).filter(function (i) { return i >= 0; }); };
    if (tr(f, 'thief') && f.turn % D.THIEF_EVERY === 0 && free().length > 1) { var top = free().sort(function (a, b) { return f.dice[b].v - f.dice[a].v || a - b; })[0]; f.dice[top][key] = 'thief'; }
    var fr = free();
    if (tr(f, 'sticky') && fr.length > 1) f.dice[fr[mix(s.seed, 14, s.floor, s.at, f.turn) % fr.length]][key] = 'sticky';
    if (tr(f, 'doubles')) {
      fr = free();
      for (var j = 1; j < fr.length; j++) {
        var hit = fr.slice(0, j).some(function (i) { return f.dice[i].v === f.dice[fr[j]].v; });
        if (hit && fr.length > 1) { f.dice[fr[j]][key] = 'pair'; break; }
      }
    }
  }

  // ---- foe dice (design offline-apps-design/curse-dice): curse dice and summon dice ----
  // Some foe moves put a foe die on you. A curse die hurts you while it stays; a summon die is a small foe that acts
  // for the foe. They sit in their own row (f.fd: [{ id, v, c }], c: its top number; the page's "On you" strip),
  // never among your dice, so dice indexes and rolls stay the same. Drop one of your dice on one (D.fdHit): your die
  // >= its number clears it; a lower die takes its number down by the die. The die is used up. They never re-roll.
  // FD_MAX at once: one more puts +1 on the lowest (never past its top). All go when the fight ends; summons also go
  // when the foe falls (the level 3 boss gets up without them). Levels (D.FD_MOVES lv): none at 0-1.
  // Rolled on their own stream (20: 19 is Bold Detour's), scaled to your dice like D.roll: a d4 foe die is 1-3 for the
  // Mage (d4) and 1-7 for the Magician (d10). Health is precious: Vesicle is the only curse that costs health.
  D.FDICE = {
    ves:    { k: 'curse', sz: 4, name: 'Vesicle', text: 'End of turn: \u22121 health while it stays.' },
    frost:  { k: 'curse', sz: 6, name: 'Hoarfrost', text: 'While it stays: your highest die is \u22121.' },
    rust:   { k: 'curse', sz: 6, name: 'Rust Flake', text: 'While it stays: your block is \u22122 a turn, from all cards together.' },
    web:    { k: 'curse', sz: 6, name: 'Cobweb', text: 'While it stays: you roll 1 die fewer.' },
    // Ooze, Stone Weight and Bone Splinter carry the status of the move they replace (Clumsy, Weak, Frozen).
    ooze:   { k: 'curse', sz: 4, name: 'Ooze', text: 'While it stays: your cards block 1 less. End of turn: it splits in two halves (round up) if there is room.' },
    weight: { k: 'curse', sz: 8, name: 'Stone Weight', text: 'While it stays: your hits deal 1 less. It clears only with 2 dice or more: the first die only chips it.' },
    splint: { k: 'curse', sz: 6, name: 'Bone Splinter', text: 'While it stays: one card is frozen each turn. Any one die clears it, but you roll 1 die fewer next turn.' },
    leech:  { k: 'summon', sz: 4, name: 'Leech', text: 'End of turn: it heals the foe its number.' },
    pup:    { k: 'summon', sz: 4, name: 'Skull Pup', text: 'End of turn: it grows +1. At your top face it bites for 3 (block soaks it) and goes back to 1.' },
    hatch:  { k: 'summon', sz: 4, name: 'Hatchling', text: 'End of turn: it hits you 1 (block soaks it).' },
    imp:    { k: 'summon', sz: 6, name: 'Gravel Imp', text: 'At the foe\u2019s move: the foe gets Guard +2.' },
    bugler: { k: 'summon', sz: 4, name: 'Goblin Bugler', text: 'End of turn: it calls one more summon (3 foe dice at most).' },
    // Foe dice round 2 (design offline-apps-design/foe-dice-2). Time Bomb: a d4 for every class (no scaling), clears only
    // with a die of exactly its number; counts down 3 of your turns, then blows for 3 x its number (unblockable). A 1 is a
    // Damp Bomb: it never counts down. Mote (Waste Not): a summon die at 2.
    bomb:   { k: 'bomb', sz: 4, name: 'Time Bomb', text: 'Clears only with a die of exactly its number. Counts down at the end of each of your turns; at 0 it blows: 3 \u00d7 its number, past your block. A 1 is a Damp Bomb: it never blows.' },
    mote:   { k: 'summon', sz: 4, name: 'Mote', text: 'At the foe\u2019s move: the foe gets Guard +1 and heals 1. Waste Not makes one for each die you could have used and left.' }
  };
  D.FD_IDS = Object.keys(D.FDICE);
  D.FD_MAX = 3;
  // Numbers (tuned with tools/dice-sim.js): Vesicle's health, Rust Flake's block, Ooze's block a card, Stone Weight's
  // hit, the Pup's bite, the Hatchling's hit, the Gravel Imp's guard, the Lancet's +, the threat's summon +.
  D.FDT = { ves: 1, rust: 2, ooze: 1, weight: 1, pup: 3, hatch: 1, imp: 2, lancet: 2, thrUp: 1, bombT: 3, bombX: 3, bombMax: 2, bombGuard: 3, mote: 2, moteG: 1, moteH: 1, drinkCap: 6 };   // Clean Hands' numbers are its tree fx (fdLow, fdStop, fdBlk)
  // Which move brings which foe die (move index: { id, lv: from this level, elite: elites only }). A move that also
  // leaves a status gives its foe die instead (D.fxOf); the Witch's Brew calls the Leech in place of its heal.
  D.FD_MOVES = {
    blob: { 0: { id: 'ooze', lv: 2 } }, wisp: { 0: { id: 'frost', lv: 2 } }, beetle: { 0: { id: 'rust', lv: 2 } }, weaver: { 0: { id: 'web', lv: 2 } },
    moth: { 0: { id: 'ves', lv: 2 } }, picker: { 1: { id: 'splint', lv: 2 } }, hag: { 1: { id: 'leech', lv: 2 } },
    herald: { 0: { id: 'bugler', lv: 2 }, 2: { id: 'hatch', lv: 2 } }, fweaver: { 0: { id: 'web', lv: 2 }, 1: { id: 'frost', lv: 2 } },
    warden: { 0: { id: 'rust', lv: 2 }, 1: { id: 'weight', lv: 2 } }, matron: { 0: { id: 'ves', lv: 2 }, 1: { id: 'leech', lv: 2 } },
    queen: { 0: { id: 'hatch', lv: 2 }, 3: { id: 'hatch', lv: 2 } }, cairn: { 0: { id: 'imp', lv: 2 }, 2: { id: 'weight', lv: 2 } },
    caller: { 0: { id: 'pup', lv: 2 }, 3: { id: 'splint', lv: 2 } }
  };
  // Foe dice round 2: Cairn Mother at level 3 (was 4+): Punch 5 x 2 becomes Plant: a Time Bomb + Punch 5 (as: the move's new shape).
  D.FD_MOVES.doom = { 0: { id: 'ves', lv: 2 }, 2: { id: 'ves', lv: 2 } };   // v1.93.0 The Pale Hour's Veil and Gloom: a Vesicle each (1 health a turn while it stays)
  D.FD_MOVES.cairn[3] = { id: 'bomb', lv: 3, as: { x: 1, name: 'Plant' } };
  // Where the new foes come in (D.floorMap, level 2+, after all of the map's own draws): fights by floor and the level they
  // start (curse dice 2, summons 3, the floor 1 Ooze 4), elites the same, the floor's other boss from level 3.
  D.NEW_FOES = { fight: { 1: ['blob'], 2: ['wisp', 'beetle', 'weaver'], 3: ['moth', 'picker', 'hag'] }, elite: { 1: ['herald'], 2: ['fweaver', 'warden'], 3: ['matron'] }, boss: { 1: ['queen'], 2: ['cairn'], 3: ['caller'] } };
  D.NEW_LV = { blob: 3, wisp: 2, beetle: 2, weaver: 2, moth: 2, picker: 3, hag: 3, herald: 3, fweaver: 2, warden: 3, matron: 3, queen: 3, cairn: 3, caller: 3 };
  D.NEW_ODDS = { fight: 0.35, elite: 0.5, boss: 0.5 };
  // The Foe Dice threat (level 3): each fight starts with one curse die of its floor (seeded); summons come in 1 higher.
  D.FD_FLOOR = { 1: ['ooze'], 2: ['frost', 'rust', 'web'], 3: ['ves', 'rust', 'splint'], 4: ['ves', 'rust', 'splint'] };
  // The Goblin Bugler's call: a summon of its floor.
  D.FD_CALL = { 1: 'hatch', 2: 'hatch', 3: 'pup', 4: 'pup' };
  D.FDON = 101;   // die.on for a die dropped on a foe die (>= 0 reads as "not free", like D.AIM)
  D.STUCK.foe = 'on a foe die';
  // The foe die move i of this fight's foe brings (or null).
  function fdOf(f, i) { var m = f.fdLv && D.FD_MOVES[f.foe] && D.FD_MOVES[f.foe][i]; return m && f.fdLv >= m.lv && (!m.elite || f.elite) ? m.id : null; }
  D.fdOf = fdOf;
  function fdN(f, id) { var n = 0; if (f && f.fd) for (var i = 0; i < f.fd.length; i++) if (f.fd[i].id === id) n++; return n; }
  D.fdN = fdN;
  // A foe die's top number for this run's dice (its size scaled to your sides; d8 -> 8 on a d6).
  function fdCap(s, id) { return id === 'bomb' ? 4 : Math.ceil(D.FDICE[id].sz * D.sides(s) / 6 - 1e-9); }   // a Time Bomb is a d4 for every class (exact match)
  D.fdCap = fdCap;
  // The Skull Pup bites at your top face (6; the Mage 4, the Magician 10).
  D.pupAt = function (s) { return D.sides(s); };
  // A foe die comes in. Catch Knot stops the first curse die of a fight (not a boss's with Bitter Crown, not summons).
  function addFd(s, f, id, ev) {
    var x = D.FDICE[id], c = fdCap(s, id);
    if (x.k === 'curse' && has(s, 'knot') && !f.knotUsed && !f.crown) { f.knotUsed = true; ev.push({ k: 'fdstop', id: id, by: 'knot' }); return; }
    if (x.k === 'curse' && (f.cleanN || 0) < T(s, 'fdStop')) { f.cleanN = (f.cleanN || 0) + 1; ev.push({ k: 'fdstop', id: id, by: 'clean' }); return; }   // Clean Hands: the first curse die of a fight
    if (id === 'bomb' && fdN(f, 'bomb') >= D.FDT.bombMax) { f.block += D.FDT.bombGuard; ev.push({ k: 'fdbombfull', n: D.FDT.bombGuard }); return; }   // 2 bombs at most: Guard 3
    f.fdN = (f.fdN || 0) + 1;
    var v = id === 'mote' ? D.FDT.mote : 1 + Math.floor(mix(s.seed, id === 'bomb' ? 19 : 20, s.floor, s.at, f.turn, f.fdN) / 4294967296 * c);   // the Time Bomb: stream 19
    if (T(s, 'fdLow')) v = Math.max(1, v - T(s, 'fdLow'));   // Clean Hands (Common tree)
    if (x.k === 'summon' && X(s, 'fdice')) v = Math.min(c, v + D.FDT.thrUp);   // the Foe Dice threat
    f.fd = f.fd || [];
    if (f.fd.length >= D.FD_MAX) {
      var lo = -1;
      if (id === 'mote') { ev.push({ k: 'fdfull', id: id }); return; }   // Motes past the cap are lost
      f.fd.forEach(function (o, j) { if (o.v < o.c && o.id !== 'bomb' && (lo < 0 || o.v < f.fd[lo].v)) lo = j; });   // never +1 on a bomb
      if (lo >= 0) { f.fd[lo].v++; ev.push({ k: 'fdup', id: f.fd[lo].id, j: lo, n: f.fd[lo].v, from: id }); }
      else ev.push({ k: 'fdfull', id: id });
      return;
    }
    var nd = { id: id, v: v, c: c, v0: v };
    if (id === 'bomb') { if (v <= 1) nd.damp = 1; else nd.t = D.FDT.bombT; }   // a Damp Bomb never counts down
    f.fd.push(nd);
    ev.push({ k: 'fdnew', id: id, j: f.fd.length - 1, n: v, t: nd.t, damp: nd.damp });
  }
  D.addFd = addFd;
  // Hoarfrost: each one takes 1 off your highest free die (1 at least), at the roll (the Magician: the turn's roll of 10).
  function fdFrost(s, f) {
    for (var k = fdN(f, 'frost'); k > 0; k--) {
      var top = -1;
      f.dice.forEach(function (x, i) { if (x.on < 0 && !x.stuck && x.v > 1 && (top < 0 || x.v > f.dice[top].v)) top = i; });
      if (top < 0) return;
      f.dice[top].v--; f.dice[top].frost = (f.dice[top].frost || 0) + 1;
    }
  }
  // A hit from a summon (the Pup, the Hatchling): your block soaks it, then the Mage's Aura. Never Thorns.
  function fdBite(s, f, id, n, ev) {
    if (f.dodge) { ev.push({ k: 'fdbite', id: id, n: 0, blocked: 0, dodged: true }); return; }
    var bl = Math.min(Math.max(0, f.pBlock), n); f.pBlock -= bl;
    var au = f.aura > 0 ? Math.min(f.aura, n - bl) : 0; if (au) f.aura -= au;
    var past = Math.min(s.hp, n - bl - au);
    s.hp -= past; ouch(s, past);
    ev.push({ k: 'fdbite', id: id, n: past, blocked: bl + au });
  }
  // End of your turn, before the foe moves: Vesicle costs health; Ooze splits.
  function fdCurseTick(s, f, ev) {
    var n0 = f.fd.length;
    for (var j = 0; j < n0; j++) {
      var o = f.fd[j];
      if (o.id === 'ves') { var h = Math.min(D.FDT.ves, s.hp); s.hp -= h; ouch(s, h); ev.push({ k: 'fdtick', id: 'ves', j: j, n: h }); }
      else if (o.id === 'ooze' && f.fd.length < D.FD_MAX) {
        var half = Math.ceil(o.v / 2);
        o.v = half; f.fd.push({ id: 'ooze', v: half, c: o.c });
        ev.push({ k: 'fdsplit', id: 'ooze', j: j, n: half });
      }
    }
    // Time Bombs count down; at 0 one blows (3 x its number, past block and Aura) and is gone.
    for (var b = 0; b < f.fd.length && s.hp > 0; b++) {
      var x = f.fd[b];
      if (x.id !== 'bomb' || x.damp) continue;
      x.t--;
      if (x.t > 0) { ev.push({ k: 'fdcount', id: 'bomb', j: b, t: x.t }); continue; }
      var bn = Math.min(s.hp, D.FDT.bombX * x.v);
      s.hp -= bn; ouch(s, bn);
      f.fd.splice(b, 1); b--;
      ev.push({ k: 'fdboom', id: 'bomb', j: b + 1, n: bn, v: x.v });
    }
  }
  // At the foe's move (they act even when the foe is stuck): the summons.
  function fdSummonTick(s, f, ev) {
    var n0 = f.fd.length;
    for (var j = 0; j < n0 && j < f.fd.length; j++) {
      var o = f.fd[j];
      if (o.id === 'leech') { var h = Math.min(o.v, f.max - f.hp); f.hp += h; ev.push({ k: 'fdtick', id: 'leech', j: j, n: h }); }
      else if (o.id === 'pup') {
        o.v++;
        if (o.v >= D.pupAt(s)) { o.v = 1; fdBite(s, f, 'pup', D.FDT.pup, ev); }
        else ev.push({ k: 'fdgrow', id: 'pup', j: j, n: o.v });
      }
      else if (o.id === 'hatch') fdBite(s, f, 'hatch', D.FDT.hatch, ev);
      else if (o.id === 'imp') { f.block += D.FDT.imp; ev.push({ k: 'fdtick', id: 'imp', j: j, n: D.FDT.imp }); }
      else if (o.id === 'mote') { var mh = Math.min(D.FDT.moteH, f.max - f.hp); f.block += D.FDT.moteG; f.hp += mh; ev.push({ k: 'fdtick', id: 'mote', j: j, n: D.FDT.moteG, heal: mh }); }   // Waste Not
      else if (o.id === 'bugler' && f.fd.length < D.FD_MAX) { var cid = D.FD_CALL[s.floor] || 'hatch'; ev.push({ k: 'fdcall', id: 'bugler', j: j, call: cid }); addFd(s, f, cid, ev); }
      if (s.hp <= 0) return;
    }
  }
  // Fester (the Pox Matron): each curse die on you +n (never past its top).
  function fdFester(s, f, n, ev) {
    var k = 0;
    (f.fd || []).forEach(function (o) { if (D.FDICE[o.id].k === 'curse' && o.v < o.c) { o.v = Math.min(o.c, o.v + n); k++; } });
    ev.push({ k: 'fdfester', n: n, dice: k });
  }
  // Revive: the last summon die you cleared comes back at its starting number, once (a revived one stays gone). Room: 3 at most.
  function fdRevive(s, f, ev) {
    var g = f.fdGone && f.fdGone.length ? f.fdGone[f.fdGone.length - 1] : null;
    if (!g) { ev.push({ k: 'fdnorev' }); return; }
    f.fd = f.fd || [];
    if (f.fd.length >= D.FD_MAX) { ev.push({ k: 'fdfull', id: g.id }); return; }
    f.fdGone.pop();
    f.fd.push({ id: g.id, v: g.v, c: fdCap(s, g.id), v0: g.v, rev: 1 });
    ev.push({ k: 'fdrevive', id: g.id, j: f.fd.length - 1, n: g.v });
  }
  D.fdRevive = fdRevive;
  // '' or why die d cannot go on foe die j now (never for the Magician: a zone clears one, D.kTrade).
  // The Sentry Die (D.SD as die d): a d4 of its own (f.sd), foe dice only (the Guardian's tree box, the Sentry Oath pact).
  D.SD = -1;
  D.cantFd = function (s, d, j) {
    var f = s.fight, die = f && f.dice && (d === D.SD ? f.sd : f.dice[d]), x = f && f.fd && f.fd[j];
    if (!f || s.phase !== 'fight' || !x) return 'No foe die there.';
    if (d === D.SD) {
      if (!die) return 'No Sentry Die.';
      if (die.on >= 0) return 'That die is used.';
      if (x.id === 'bomb' && !bombOk(s, d, x)) return 'Needs a ' + x.v + '.';
      return '';
    }
    if (!die) return 'No such die.';
    if (f.hands) return 'The Magician clears a foe die with a zone: mark one before Play.';   // v1.82.0 (D.kTrade)
    if (die.on >= 0) return 'That die is used.';
    if (die.stuck) return 'That die is ' + D.STUCK[die.stuck] + ' this turn.';
    if (x.id === 'bomb' && !bombOk(s, d, x)) return 'Needs a ' + x.v + '.';   // a Time Bomb: an exact match only
    return '';
  };
  // A die that clears Time Bomb x: its number, or with the Lancet's +2 (when that is still free this turn).
  function bombOk(s, d, x) { var v = dieOf(s, d).v; return v === x.v || D.fdVal(s, d) === x.v; }
  function dieOf(s, d) { var f = s.fight; return d === D.SD ? f.sd : f.dice[d]; }
  // What die d counts on a foe die now: Lancet +2 once a turn.
  D.fdVal = function (s, d) { var f = s.fight, v = dieOf(s, d).v; return v + (has(s, 'lancet') && f.lanT !== f.turn ? D.FDT.lancet : 0); };
  // Drop die d on foe die j: { ok, ev: [lancet?, fdclear | fdchip], v: what it counted }.
  D.fdHit = function (s, d, j) {
    var why = D.cantFd(s, d, j);
    if (why) return { ok: false, msg: why };
    var f = s.fight, die = dieOf(s, d), x = f.fd[j], dv = D.fdVal(s, d), ev = [];
    if (x.id === 'bomb' && die.v === x.v) dv = die.v;   // an exact die: the Lancet stays for later
    if (dv > die.v) { f.lanT = f.turn; ev.push({ k: 'lancet', n: dv - die.v }); }
    die.on = D.FDON;
    if (x.id === 'splint') f.splint = (f.splint || 0) + 1;
    var gone = x.id === 'bomb' || x.id === 'splint' || (dv >= x.v && !(x.id === 'weight' && !x.hit));   // a bomb: cantFd checked the number
    if (x.id === 'weight' && !x.hit && !gone) x.hit = 1;
    fdApply(s, f, j, dv, gone, ev, d === D.SD);
    return { ok: true, ev: ev, v: dv };
  };
  // Foe die j takes dv: gone (cleared), or it drops by dv (1 at least). The Magician's zone clear uses it too (D.playHand).
  function fdApply(s, f, j, dv, gone, ev, sd) {
    var x = f.fd[j], from = x.v;
    if (!gone) x.v = Math.max(1, x.v - dv);
    if (gone) {
      f.fd.splice(j, 1);
      // Hoarfrost gone: a die it took 1 off (not used yet) gets it back.
      if (x.id === 'frost') for (var i = 0; i < f.dice.length; i++) { var y = f.dice[i]; if (y.frost > 0 && y.on < 0 && !y.stuck) { y.v++; y.frost--; break; } }
      ev.push({ k: 'fdclear', id: x.id, j: j, n: dv, from: from, sd: !!sd });
      if (D.FDICE[x.id].k === 'summon' && !x.rev) (f.fdGone = f.fdGone || []).push({ id: x.id, v: x.v0 || from });   // Revive can bring it back once
      if (T(s, 'fdBlk')) { passiveBlock(s, f, T(s, 'fdBlk')); ev.push({ k: 'fdblock', n: T(s, 'fdBlk') }); }   // Clean Hands: a clear blocks
    } else ev.push({ k: 'fdchip', id: x.id, j: j, n: dv, from: from, to: x.v });
  }


  priv.addFd = addFd; priv.fdApply = fdApply; priv.fdCurseTick = fdCurseTick; priv.fdFester = fdFester;
  priv.fdFrost = fdFrost; priv.fdN = fdN; priv.fdOf = fdOf; priv.fdRevive = fdRevive;
  priv.fdSummonTick = fdSummonTick; priv.stuckDice = stuckDice;
})(typeof window !== 'undefined' ? window : globalThis);
