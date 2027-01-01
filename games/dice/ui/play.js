// Pip Climb screens, part 8: a turn: tapping dice and cards, placing, casting, re-rolls, the foe's move, a win.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, DS = priv.DS, REC = priv.REC, armsAuto = priv.armsAuto, blockMe = priv.blockMe,
      cur = priv.cur, dodgeMe = priv.dodgeMe, esc = priv.esc, fdList = priv.fdList, fdWords = priv.fdWords,
      floatText = priv.floatText, flyIn = priv.flyIn, foeLean = priv.foeLean, foeName = priv.foeName,
      freeWords = priv.freeWords, healMe = priv.healMe, hitFoe = priv.hitFoe, hitMe = priv.hitMe, ic = priv.ic,
      minusSeen = priv.minusSeen, move = priv.move, muteText = priv.muteText, play = priv.play,
      recHook = priv.recHook, render = priv.render, renderFd = priv.renderFd, renderFight = priv.renderFight,
      renderGear = priv.renderGear, renderTray = priv.renderTray, save = priv.save, say = priv.say,
      setMinusSeen = priv.setMinusSeen, setTipGSeen = priv.setTipGSeen, setTipMSeen = priv.setTipMSeen,
      setTipSeen = priv.setTipSeen, setTutDone = priv.setTutDone, shake = priv.shake, tipGSeen = priv.tipGSeen,
      tipMSeen = priv.tipMSeen, tipSeen = priv.tipSeen, traitWords = priv.traitWords, wardBy = priv.wardBy;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  function tutHint() { return priv.tutHint.apply(this, arguments); }   // in a later part
  priv.endTurn = endTurn; priv.formWords = formWords; priv.place = place; priv.post = post; priv.pre = pre;
  priv.prismPick = prismPick; priv.rerollTap = rerollTap; priv.tapCard = tapCard; priv.tapDie = tapDie;
  priv.trackFoe = trackFoe; priv.turnHello = turnHello; priv.won = won;
  function turnHello(first) {
    var s = cur(), f = s.fight;
    if (ui.T) return;
    var n = f.dice.length;
    if (first && D.hasTrait(f, 'swift')) {
      // v1.91.1 Swift (issue #16): half your dice this turn (was: the foe moved first).
      if (window.PF) PF.banner('Swift: half dice this turn', 40);
      say('Swift: half dice this turn. ' + foeName(f.foe) + ' is fast: ' + (f.hands ? 'half of your 10 dice are locked (no re-roll).' : 'you roll ' + n + ' di' + (n === 1 ? 'e' : 'ce') + ' now, all of them next turn.'));
    } else if (first && s.cls === 'archer' && !tipSeen()) {
      setTipSeen();
      say('Archer tip: lift a die and tap Aim to keep it for next turn. Duck (a 6) makes one hit of the next move miss; Trap (1\u20132) makes the foe Dazed. Both rest ' + D.COOL.dodge + ' turns after use. Nock adds to your next shot.');
    } else if (first && s.cls === 'guardian' && !tipGSeen()) {
      setTipGSeen();
      say('Guardian tip: each foe hit gives 1 Grudge, 2 if it gets past your block. Thorns hurt the foe each time it hits you, then drop by 1 a turn. Taunt makes the foe attack. Spite Strike spends your Grudge.');
    } else if (D.isArms(s)) {   // v1.108.0: the Armsmaster had the Cardician's words ('5 in Zone A ... (undefined this turn)')
      say((first ? (D.FOES[f.foe].boss ? 'The boss! ' : f.elite ? 'An elite: tougher, better loot. ' : '') + foeName(f.foe) + ' waits. ' : 'Your turn: ') + 'Your values: 1, 2, 3 and 4, one a box. Left, Right or a tab changes the page. Then End turn.');
    } else if (first && s.cls === 'magician') {
      say((D.FOES[f.foe].boss ? 'The boss! ' : f.elite ? 'An elite: tougher, better loot. ' : '') + foeName(f.foe) + ' waits. Tap dice to put 5 in Zone A and 5 in Zone B. Re-roll the ones not placed (' + f.hrr + ' this turn). Then Play both.');
    } else if (!first && s.cls === 'magician') {
      say('Your turn: 10 dice, ' + f.hrr + ' re-roll' + (f.hrr === 1 ? '' : 's') + '.' + (f.dice.some(function (x) { return x.lock; }) ? ' A locked die never re-rolls.' : '') + (f.chainHurt ? ' Chain Roll: \u2212' + f.chainHurt + ' health for the 1s.' : ''));
    } else if (first && s.cls === 'mage' && !tipMSeen()) {
      setTipMSeen();
      say('Mage tip: your dice are 1\u20134. Put them in your well (card 1) for mana. Tap a spell to cast it (it takes no die). Mana and Aura stay between turns, and go back to 0 each fight.');
    } else if (first) say((D.FOES[f.foe].boss ? 'The boss! ' : f.elite ? 'An elite: tougher, better loot. ' : '') + foeName(f.foe) + (f.traits && f.traits.length ? ' (tap its marks to see what they do)' : '') + ' waits. Put dice on your gear, then End turn.');
    else say('Your turn: ' + n + (n === 1 ? ' die.' : ' dice.') + (f.chainHurt ? ' Chain Roll: \u2212' + f.chainHurt + ' health for the 1s.' : ''));
    // v1.153.0 the first real fight: say why the start weapon has a − and that XP lifts it (once a phone).
    var g0 = s.gear && s.gear[0];
    if (first && g0 && g0.dn && D.minusText(g0.id) && !minusSeen()) { setMinusSeen(); say($('msg').textContent + ' Your ' + D.card(g0, s).name + ' is a step down (' + D.minusText(g0.id).replace(/\.$/, '') + '). At ' + D.XP_AT[0] + ' XP it is back to plain.'); }
    if (f.looseT === f.turn && f.looseHow && !ui.T) say($('msg').textContent + ' Loose Knot: ' + freeWords(f.looseHow));
    if (first && f.fdStart && f.fdStart.length && !ui.T) { var fw = []; f.fdStart.forEach(function (e) { fdWords(e, foeName(f.foe), fw, []); }); say($('msg').textContent + ' Foe Dice: ' + fw.join(' ')); }
    renderTray(true);
  }

  // Lift / drop a die, or place the lifted die on a card.
  // Prism Quiver: the lifted aimed die becomes the number tapped; it stays lifted, ready to place.
  function prismPick(v) {
    var s = cur();
    if (ui.sel < 0 || !D.prismSet(s, ui.sel, v)) return;
    save();
    renderGear();
    renderTray();
    var fit = s.gear.filter(function (g, c) { return !D.why(s, ui.sel, c); }).length;
    say('Prism Quiver: now a ' + v + '. ' + (fit ? 'Tap a card that fits, or drag it.' : 'No card takes a ' + v + ' now.'));
  }
  function tapDie(d) {
    if (ui.T && !ui.tutRolled) return;
    var sd = cur().fight.dice[d];
    if (sd && sd.stuck) { say('That ' + sd.v + ' is ' + D.STUCK[sd.stuck] + ' this turn.', 'spot'); return; }   // v1.31.0 traits
    if (ui.rr) {
      if (ui.T && cur().fight.dice[d].v !== 1) { say('Follow the hint: tap the two 1s, then Roll.', 'tut'); return; }
      var k = ui.rr.indexOf(d);
      if (k >= 0) ui.rr.splice(k, 1); else ui.rr.push(d);
      if (!ui.T) say(ui.rr.length ? ui.rr.length + (ui.rr.length === 1 ? ' die' : ' dice') + ' to roll again. Tap Roll ' + ui.rr.length + '.' : 'Tap the dice to roll again. The rest stay.');
      renderTray();
      return;
    }
    ui.sel = ui.sel === d ? -1 : d;
    ui.sdSel = false;
    ui.fdTipJ = -1;
    if (ui.sel >= 0 && !ui.T) {
      var v = cur().fight.dice[d].v, fit = cur().gear.filter(function (g, c) { return !D.why(cur(), d, c); }).length, fdl = fdList(cur()).length;
      say((fit ? 'A ' + v + ': tap a card that fits.' : 'No card takes this ' + v + ' now.') + (fdl ? ' Or tap a foe die to clear it.' : ''));
    }
    renderGear();
    renderTray();
    renderFd();
  }
  function tapCard(c) {
    var s = cur();
    if (ui.rr) { say('Pick dice to roll again, then Roll. Or Cancel.'); return; }
    var tc = D.card(s.gear[c]);
    if (tc.spell) {
      // v1.26.0: a spell takes no die. With a die lifted, the first tap only drops the die.
      if (ui.sel >= 0) { ui.sel = -1; renderGear(); renderTray(); say(tc.name + ' is a spell: it takes no die. Tap it again to cast.'); return; }
      cast(c);
      return;
    }
    if (ui.sel < 0 && D.waiting(s.fight, c) >= 0) {
      // v1.33.0: take back the die waiting on a two-dice card.
      var wv = s.fight.dice[D.waiting(s.fight, c)].v;
      D.unwait(s, c);
      save(); renderGear(); renderTray();
      say('Took back the ' + wv + '.');
      return;
    }
    if (ui.sel < 0) {
      var cd = D.card(s.gear[c], s);
      if (cd.duo) { say(cd.name + ' takes 2 dice: ' + D.duoWords(cd.duo) + '. ' + cd.text + '. Lift a die first.'); return; }
      say(cd.name + ' takes ' + D.needText(D.needOf(s, c)) + ': ' + cd.text.replace(/\{v\}/g, 'X') + '. Lift a die first.');
      return;
    }
    place(ui.sel, c);
  }
  function place(d, c) {
    var s = cur(), cardEl = document.querySelector('.eq[data-c="' + c + '"]');
    if (ui.T) {
      var st = ui.TUT[ui.tutStep];
      if (!st || st.need || s.gear[c].id !== st.card || s.fight.dice[d].v !== st.die) {
        say('Follow the hint: ' + (st ? st.msg : ''), 'tut');
        shake(cardEl);
        return;
      }
    }
    var dieEl = document.querySelector('#tray .die[data-d="' + d + '"]');
    var from = ui.drag0 || (dieEl && dieEl.getBoundingClientRect());
    ui.drag0 = null;
    var dv = s.fight.dice[d] && s.fight.dice[d].v;
    var b0 = pre(s);
    // v1.69.0: the card as it was. A win that finishes a quest uses its item up (questReward splices s.gear), so
    // s.gear[c] can be another card or gone after D.place; reading it threw and the reward never showed.
    var pg = s.gear[c], pname = pg && D.card(pg).name;
    var bpp = s.fight && dv != null && !ui.T ? D.bowParts(s, c, dv) : null;   // v1.166.0 (F8) the shot's parts, read before it is made
    if (bpp && !bpp.parts.length) bpp = null;
    var r = D.place(s, d, c);
    if (!r.ok) { say(r.msg, 'spot'); shake(cardEl); return; }
    // v1.75.0: a die that fills the Grove: its count reads full (12/12, Ripe Grove's double too) for a moment, then the rest.
    r.ev.forEach(function (e) { if (e.k === 'grove' && e.n > 0 && !e.rest && e.total >= e.need) {
      var gf = ui.groveFull = { c: c, n: e.total, need: e.need };
      setTimeout(function () { if (ui.groveFull === gf) { ui.groveFull = null; if (ui.S && ui.S.fight && ui.S.phase === 'fight') renderGear(); } }, 900 * Math.max(PF.k(), 0.5));
    } });
    if (r.wait) {
      // v1.33.0 two-dice card: the 1st die waits.
      ui.sel = -1;
      save(); renderFight(); flyIn(c, from);
      var wc = D.card(s.gear[c], s);
      say('The ' + dv + ' waits on ' + wc.name + '. Add a 2nd die: ' + D.duoWords(wc.duo) + '. Or tap the card to take it back.');
      return;
    }
    if (!ui.T) recHook(function () { return DS.played(REC, ui.S, c); });
    ui.sel = -1;
    var words = [], hits = [], heals = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') {
        var nm = pname;
        if (e.spill) words.push('Burn is full: ' + nm + ' hits for ' + e.n + '.'); else
        words.push(e.lb > 1 ? nm + ': +' + e.plus + ', a shot of ' + e.shot + ' (' + e.lb + ' dice).' : nm + (e.hits === 2 ? ' hits twice: ' : e.hits === 3 ? ' hits three times: ' : ' hits for ') + e.n + (e.pierce ? ', through Guard.' : e.lb === 1 ? '. Each more die adds ' + D.lbMoreText(s, c) + '.' : '.'));
        hits.push(e.n);
        if (bpp && !(e.lb > 1)) { words[words.length - 1] = words[words.length - 1].replace(' hits for ' + e.n, ' hits for ' + e.n + ' (' + D.bowSum(bpp) + ')'); bpp = null; }
      }
      else if (e.k === 'nock') words.push('Nocked: your next bow shot this turn deals ' + e.n + ' more.');
      else if (e.k === 'nocked') words.push('Nock +' + e.n + '.');
      else if (e.k === 'evade') words.push((e.side ? 'Sidestep! ' : '') + (e.beast ? (e.half ? 'Wyvern: the foe\u2019s next hit deals half.' : 'Wyvern: the foe\u2019s next hit misses.') : 'Duck ready: one hit of the foe\u2019s next move misses.'));
      // v1.58.0 Druid
      else if (e.k === 'grove') words.push(e.n < 0 ? 'The Grove gives ' + (-e.n) + ' pips: ' + e.total + ' left.' : 'Grove +' + e.n + ': ' + e.total + ' of ' + e.need + (e.rest ? ' (it opens soon).' : '.'));
      else if (e.k === 'transform') words.push(formWords(s, e));
      else if (e.k === 'boosted') words.push(D.weapon(s.weapon).name + ' boost on ' + e.name + '!');
      else if (e.k === 'groveopen') words.push('The Grove is open again.');
      else if (e.k === 'groverest') words.push(e.left ? 'The Grove opens 1 turn sooner: ' + e.left + ' to go.' : 'The Grove opens.');
      else if (e.k === 'ripe') words.push('Ripe: that die counts double (+' + e.n + ').');
      else if (e.k === 'immune') words.push('No Weak or Clumsy on you ' + (e.until >= 999 ? 'this fight.' : 'until the Grove opens.'));
      else if (e.k === 'trap') words.push(e.n <= 0 ? 'The foe is not Dazed now.' : (pg.id === 'trap' ? 'Trap! ' : e.knotted ? 'Knotted Arrow! ' : '') + 'The foe is Dazed for ' + e.n + (e.n === 1 ? ' move' : ' moves') + ': its hits deal ' + D.FOE_WEAK + '% less.');   // v1.37.0: e.n is the stack (6 at most)
      else if (e.k === 'pin') words.push('Burr Arrow: its next attack hits once fewer.');   // v1.32.0: weapon trees make foes Weak too
      else if (e.k === 'corrode') words.push((e.barbs ? 'Barbs: ' : '') + 'Corrode ' + e.total + ': every hit it takes deals ' + e.total + ' more.');
      else if (e.k === 'block') words.push('Block ' + e.total + '.');
      else if (e.k === 'nhurt') words.push(e.name + ': \u2212' + e.n + ' health.');   // v1.62.0 notches
      else if (e.k === 'again') words.push('Again: the ' + e.n + ' comes back.');
      else if (e.k === 'grip') words.push('Lead Hilt: 1 fewer die next turn.');
      else if (e.k === 'broke') words.push(e.name + ': it breaks for this fight.');
      else if (e.k === 'lit') words.push('Lit: ' + e.n + ' guard broken' + (e.left ? ', ' + e.left + ' left.' : '.'));   // v1.42.0 Kindle Steel (the foe's block: its Guard chip)
      else if (e.k === 'split') words.push('Cut into a ' + e.a + ' and a ' + e.b + '.');
      else if (e.k === 'copy') words.push('Split! You have a ' + e.a + ' and a ' + e.b + '.');
      else if (e.k === 'sling') words.push('One more die next turn.');
      else if (e.k === 'mark' && e.x) words.push('Marked: your next hit deals double.');   // v1.36.0
      else if (e.k === 'mark') words.push(e.two ? 'Marked: your next 2 hits deal ' + e.n + ' more each.' : 'Marked: your next hit deals ' + e.n + ' more.');
      else if (e.k === 'smoke') words.push('Smoke! Every hit of the foe\u2019s next move misses.');
      else if (e.k === 'keep') words.push('In the Big Quiver: a ' + e.n + ' comes back next turn.');
      else if (e.k === 'arrow') words.push(e.name + '!');
      else if (e.k === 'fury') words.push('Fury +' + e.n + '!');
      else if (e.k === 'furyup') words.push('Fury ' + e.total + ': your next attack deals ' + e.total + ' more.');
      else if (e.k === 'thorns') words.push('Thorns ' + e.total + '.');
      else if (e.k === 'taunt') words.push('Taunt! The foe must attack next.');
      else if (e.k === 'grudge') words.push(e.n >= 0 ? 'Grudge +' + e.n + ': ' + e.total + '.' : 'Grudge spent: ' + (-e.n) + '.');
      else if (e.k === 'tkeep') words.push('Your Thorns stop fading this fight.');   // v1.36.0 Bramble Wall
      else if (e.k === 'hold') words.push('The block you keep stays for next turn (' + (e.n || 6) + ' at most).');
      else if (e.k === 'unbreak') words.push('Unbreakable: each hit of the next move deals 1 at most.');
      else if (e.k === 'mana') words.push('Mana +' + e.n + (e.mute ? ' (Mute: half)' : '') + ': you have ' + e.total + '.' + (e.n < e.got ? ' 15 is the most.' : ''));
      else if (e.k === 'aura') words.push('Aura ' + e.total + '.');
      else if (e.k === 'burn') words.push('Burn +' + e.n + ': the foe burns ' + e.total + ' each turn.');
      else if (e.k === 'throw') words.push('Thrown! ' + (e.leap ? 'Leap: each hit this turn deals a quarter (round up), and block does not help.' : 'You dodge every hit this turn.') + ' The Long Sword is back in ' + (e.back || D.THROW_BACK) + ' turns.');
      else if (e.k === 'heal') { words.push('You heal ' + e.n + '.'); heals += e.n; }
      else if (e.k === 'reroll') words.push('Rolled again: a ' + e.n + '.');
      else if (e.k === 'freed') words.push(freeWords(e.how));   // v1.95.0 Slip Free
      else if (e.k === 'slate') words.push(e.n ? 'Your statuses are gone.' : 'No statuses to clear.');   // v1.95.0 Shake Off
      else if (e.k === 'grow') words.push('Now it is a ' + e.n + '.');
      else if (e.k === 'stun') words.push('Caught in the net: the foe skips its next move.');
      // v1.56.0 weapon paths
      else if (e.k === 'held') words.push('Stall Shot! The foe\u2019s next move waits a turn.');
      else if (e.k === 'reload') words.push('Spare Bolt: a ' + e.n + ' comes back as a new die.');
      else if (e.k === 'stepback') words.push('Fresh Pull: the die comes back as a ' + e.n + '.');
      else if (e.k === 'bleed') words.push('Bleed ' + e.total + ': the foe takes ' + e.total + ' each time it attacks.');
      else if (e.k === 'numb') words.push('Dull Sting: its next attack deals ' + e.n + ' less a hit.');
      else if (e.k === 'root') words.push('Slow Root: ' + e.n + ' more mana next turn.');
      else if (e.k === 'stack') words.push('Shove Stack: later shoves this fight deal ' + e.n + ' more.');
      else if (e.k === 'chill') words.push('Chill ' + e.total + '.');
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'trait') words.push(traitWords(e, foeName(s.fight ? s.fight.foe : s.won.foe)));
    });
    var wfx = window.WFX ? WFX.play(s, pg, c, r.ev) : 0;   // v1.345.0 the weapon's effect (ui/wfx.js); the stamps land at its hit
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    if (ui.T) ui.tutStep++;
    save();
    renderFight();
    flyIn(c, from);
    post(s, b0, hits, heals, wfx || 120);
    if (!ui.T && D.isArms(s)) armsAuto(s);   // v1.108.0 on to the next page with a move
    if (ui.T) tutHint(); else {
      var left = s.fight.dice.some(function (x, i) { return x.on < 0 && s.gear.some(function (g, k) { return !D.why(s, i, k); }); });
      var canCast = s.gear.some(function (g, k) { return D.card(g).spell && !D.cantCast(s, k); });
      say(words.join(' ') + (left ? '' : canCast ? ' Tap a spell to cast it, or End turn.' : ' Nothing else fits: End turn.'));
    }
  }

  function formWords(s, e) { return e.owl ? 'You are the Owl for this fight! Your used cards are fresh again, and your statuses are gone. Roll 1 more die, and every card takes 1 more die a turn.' : 'You are the ' + D.weapon(s.weapon).name + '! ' + e.boosts + (e.boosts === 1 ? ' card gets' : ' cards get') + ' a boost. The Grove rests ' + D.groveRest(s) + ' turns.'; }
  // Cast spell c (v1.26.0, the Mage).
  function cast(c) {
    var s = cur(), cardEl = document.querySelector('.eq[data-c="' + c + '"]'), b0 = pre(s), r = D.cast(s, c);
    if (!r.ok) { say(r.msg, 'spot'); shake(cardEl); return; }
    if (!ui.T) recHook(function () { return DS.played(REC, ui.S, c); });
    var words = [], hits = [], heals = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'cast') words.push(e.name + (e.cost ? ' (' + e.cost + ' mana)' : '') + '.');
      else if (e.k === 'echo') words.push('Again: ' + e.name + '.');
      else if (e.k === 'dmg') { words.push(e.hits === 2 ? 'Hits twice: ' + e.n + '.' : 'Hits for ' + e.n + '.'); hits.push(e.n); }
      else if (e.k === 'aura') words.push('Aura ' + e.total + '.');
      else if (e.k === 'burn') words.push('Burn +' + e.n + ': the foe burns ' + e.total + ' each turn.');
      else if (e.k === 'heal') { words.push('You heal ' + e.n + '.'); heals += e.n; }
      else if (e.k === 'sap') words.push('Sapped! The foe is Dazed for ' + e.n + ' moves: its hits deal ' + D.FOE_WEAK + '% less.');
      else if (e.k === 'chill') words.push('Chill ' + e.total + (e.n ? '' : ' (the most)') + ': each attack uses 1 and hits once fewer, or 2 less.');
      else if (e.k === 'shock') words.push('Shock ' + e.n + '.');
      else if (e.k === 'shatter') words.push('Cold Crack: ' + e.n + ' Chill broke' + (e.total ? ', 1 stays.' : '.'));
      else if (e.k === 'burned') { words.push('It burns now: \u2212' + e.n + '. Burn ' + e.left + '.'); hits.push(e.n); }
      else if (e.k === 'flame') words.push('If it attacks: burn +' + e.n + '.');
      else if (e.k === 'mirror') words.push('Mirror: its next hit goes back at it.');
      else if (e.k === 'blood') words.push('Blood Price: \u2212' + e.n + ' health.');
      else if (e.k === 'block') words.push('Block ' + e.total + '.');
      else if (e.k === 'nhurt') words.push(e.name + ': \u2212' + e.n + ' health.');   // v1.62.0 notches
      else if (e.k === 'again') words.push('Again: the ' + e.n + ' comes back.');
      else if (e.k === 'grip') words.push('Lead Hilt: 1 fewer die next turn.');
      else if (e.k === 'broke') words.push(e.name + ': it breaks for this fight.');
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'trait') words.push(traitWords(e, foeName(s.fight ? s.fight.foe : s.won.foe)));
    });
    var wfx = window.WFX ? WFX.play(s, s.gear[c], c, r.ev) : 0;
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    save();
    renderFight();
    var el = document.querySelector('.eq[data-c="' + c + '"]');
    play(el, [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 4px var(--cls-mage)', offset: 0.3 }, { boxShadow: '0 0 0 0 transparent' }], 360);
    post(s, b0, hits, heals, wfx || 80);
    if (r.ev.some(function (e) { return e.k === 'blood' || (e.k === 'nhurt' && e.n); })) floatText($('me-hp'), '\u22121', 'hurt', 60);
    say(words.join(' '));
  }

  // Re-roll: the button starts the mode (or cancels it); End turn becomes Roll N.
  function rerollTap() {
    var s = cur();
    if (ui.rr) { ui.rr = null; if (ui.T) tutHint(); else say('No re-roll. Put dice on your gear.'); renderTray(); return; }
    if (!D.canReroll(s)) return;
    if (ui.T && !(ui.TUT[ui.tutStep] && ui.TUT[ui.tutStep].need === 'reroll')) { say('Follow the hint: ' + ui.TUT[ui.tutStep].msg, 'tut'); shake($('reroll')); return; }
    ui.sel = -1;
    ui.rr = [];
    if (ui.T) say('Tap both 1s, then Roll 2.', 'tut'); else say('Tap the dice to roll again. The rest stay. ' + (s.fight.rrLeft + (s.fight.trr || 0)) + ' re-roll left this fight.');
    renderGear();
    renderTray();
  }
  function doReroll() {
    var s = cur(), list = ui.rr;
    if (ui.T && (list.length !== 2 || list.some(function (d) { return s.fight.dice[d].v !== 1; }))) { say('Follow the hint: tap the two 1s, then Roll.', 'tut'); return; }
    var out = D.reroll(s, list);
    ui.rr = null;
    if (!out) { renderTray(); return; }
    if (ui.T) ui.tutStep++;
    save();
    renderFight();
    if (window.SFX) SFX.play('dice');
    // v1.260.0 the dice rolled again tumble as cubes (dice-roll3d.js); a triangle d4 keeps its spin.
    var els = out.map(function (o) { return document.querySelector('#tray .die[data-d="' + o.d + '"]'); }).filter(Boolean);
    if (window.DiceRoll3D) DiceRoll3D.play(els);
    els.forEach(function (el) {
      if (el.classList.contains('d3-done')) return;
      move(el, [{ transform: 'translateY(-18px) rotate(-120deg)', opacity: 0.3 }, { transform: 'translateY(2px) rotate(8deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 320);
    });
    if (ui.T) tutHint();
    else say('Rolled again: ' + out.map(function (o) { return o.from + ' \u2192 ' + o.v; }).join(', ') + '.' + (out.hurt ? ' Paid Rolls: \u2212' + out.hurt + ' health.' : '') + (s.fight.rrLeft || s.fight.trr ? '' : ' No re-roll left this fight.'));
  }

  function endTurn() {
    var s = cur();
    if (ui.rr) { doReroll(); return; }
    if (ui.T && !ui.tutRolled) { ui.tutRolled = true; ui.tutStep++; renderFight(); renderTray(true); tutHint(); return; }
    if (ui.T && !(ui.TUT[ui.tutStep] && ui.TUT[ui.tutStep].need === 'end')) { say('Follow the hint: ' + ui.TUT[ui.tutStep].msg, 'tut'); shake($('end')); return; }
    var hp = { me: [s.hp, s.maxHp], foe: [s.fight.hp, s.fight.max] };
    PF.snap();
    var foe = foeName(s.fight.foe), ev = D.endTurn(s), words = [], fx = [];
    ui.sel = -1;
    foeWords(ev, foe, words, fx);
    if (ev.some(function (e) { return e.k === 'won'; })) { won(words.join(' ')); return; }
    if (s.phase === 'over') { finish(); return; }
    if (ui.T) ui.tutStep++;
    save();
    renderFight();
    // v1.68.0: the foe's move one step at a time (dice-fx.js); the dice roll in at the end.
    if (fx.length && PF.k()) PF.seq(fx, hp, function () { renderFight(); renderTray(true); });
    else { renderTray(true); PF.seq(fx); }
    if (ui.T) tutHint(); else say(words.join(' ') + ' Your turn.' + (s.fight && s.fight.frozen >= 0 ? ' ' + D.card(s.gear[s.fight.frozen]).name + ' is frozen.' : '') + (s.fight && s.fight.looseT === s.fight.turn && s.fight.looseHow ? ' Loose Knot: ' + freeWords(s.fight.looseHow) : '') + (D.canAct(s) ? '' : ' Nothing fits now: tap End turn.'));
  }
  // v1.68.0 your own move: what the effects need from before it (health, the foe's guard, the status marks).
  function pre(s) { PF.snap(); return { hp: s.hp, fhp: s.fight.hp, g: s.fight.block || 0 }; }
  // After it: the foe's guard soaks first (grey, struck through), then the rest hits; heals fill green. No wait.
  function post(s, b0, hits, heals, delay) {
    var f = s.fight, gs = b0.g - (f.block || 0), d = delay;
    if (hits.length && gs > 0) { floatText($('foe-hpbox'), gs + ' guard', 'guard', delay); d += 300; PF.bar('foe', b0.fhp, f.hp, f.max, d); }
    hits.forEach(function (n) { hitFoe(n, d); });
    if (heals > 0) { healMe(heals, delay); PF.bar('me', b0.hp, s.hp, s.maxHp, delay); }
    PF.rings();
  }
  // v1.345.0 a foe-turn step's drawn effect (ui/wfx.js), inside the step's own time (PF.seq).
  var ZAP = { 'Acid Pool': 'poison', 'Cold Bite': 'lance', 'Rime Bite': 'lance', 'Wall Back': 'bash' };
  function wfx(id, delay, at) { if (id && window.WFX) WFX.run(id, { delay: delay, at: at }); }
  // The words and effects for the end of a turn (the foe's move).
  function foeWords(ev, foe, words, fx) {
    ev.forEach(function (e) {
      if (e.k === 'burned') { words.push(foe + ' burns: \u2212' + e.n + '.' + (e.left != null ? ' Burn drops to ' + e.left + '.' : '')); fx.push(function () { wfx('burn'); hitFoe(e.n, 0, true); PF.pop(document.querySelector('#foe-fx .burn')); }); }
      else if (e.k === 'hurt') {
        var soak = e.blocked || e.aura, sw = e.aura ? 'Aura takes ' + e.aura : 'You block ' + e.blocked;
        if (e.leap) words.push(foe + ': ' + e.name + '. ' + (e.dodged ? 'Dodged! One hit misses. ' : '') + 'Leap: took ' + e.n + '.');
        else words.push(foe + ': ' + e.name + '. ' + (e.dodged ? 'Dodged!' + (e.x > 1 ? ' One hit misses.' : '') + ' ' : '') +
          (e.n ? (soak ? sw + ', you lose ' + e.n + '.' : 'You lose ' + e.n + '.') : e.dodged && e.x === 1 ? 'It misses you.' : e.back && !soak ? '' : e.aura ? 'Aura takes it all.' : 'You block it all.'));
        // v1.68.0: block first, then only the rest hits, 300 ms later.
        var hs = function () {
          foeLean();
          // v1.166.0 the tell: its next-move chip flashes red as it winds up, before the hit lands (170 ms).
          move($('intent'), [{ boxShadow: '0 0 0 0 transparent', transform: 'none' }, { boxShadow: '0 0 0 3px var(--spot)', transform: 'scale(1.06)', offset: 0.5 }, { boxShadow: '0 0 0 0 transparent', transform: 'none' }], 240);
          if (e.dodged) dodgeMe();
          if (soak) blockMe(e.blocked + (e.aura || 0), 170);
          if (e.n) { hitMe(e.n, soak ? 470 : 170); if (window.FX) FX.vibrate(15); }
          wfx(e.n ? 'foehit' : soak ? 'block' : '', soak && e.n ? 300 : 0);
        };
        hs.ms = soak && e.n ? 650 : 400;
        fx.push(hs);
      } else if (e.k === 'guard') words.push(foe + ' guards ' + e.n + '.');
      else if (e.k === 'rage') words.push(foe + ' gets angry: hits +' + e.n + '.');
      else if (e.k === 'fheal') { words.push(foe + ' heals ' + e.n + '.'); fx.push(function () { if (e.n) floatText($('foe-art'), '+' + e.n, 'heal', 0); }); }
      else if (e.k === 'hex') words.push('Hex! Next turn you roll one die less.');
      else if (e.k === 'stunned') words.push(foe + ' is stuck in the net.');
      else if (e.k === 'heldup') words.push('Stalled: ' + foe + '\u2019s ' + e.name + ' waits a turn.');   // v1.56.0
      else if (e.k === 'bled') { words.push('Bleed: ' + foe + ' loses ' + e.n + '.'); fx.push(function () { wfx('sword'); hitFoe(e.n, 0); }); }
      else if (e.k === 'phase2') words.push('The boss gets up again! ' + e.n + ' health, and angrier.');
      else if (e.k === 'saved') words.push('Bone Charm: you hang on at 1 health.');
      else if (e.k === 'upagain') { words.push('Up Again: you get back up with ' + e.n + ' health.'); fx.push(function () { healMe(e.n, 100); }); }
      else if (e.k === 'dodged') words.push(foe + ': ' + e.name + '. You dodge it all.');
      else if (e.k === 'status') words.push(e.s === 'freeze' ? 'A card will be frozen next turn.' : e.s === 'mute' ? 'Mute next turn: ' + muteText(cur()) + '.' : (e.s === 'weak' ? 'Weak +' + e.n + (cur().fight ? ' (now ' + cur().fight.weak + ': your hits \u2212' + D.weakCut(cur().fight.weak) + ')' : '') + '.' : 'You are ' + D.STATUS[e.s].name + ' for ' + e.n + ' turns: ' + D.STATUS[e.s].text.toLowerCase()));
      else if (e.k === 'zen') words.push('Zen: you cannot fall. Keep going.');
      else if (e.k === 'brace') words.push('Brace: ' + e.dice + (e.dice === 1 ? ' die' : ' dice') + ' left, ' + (e.aura ? 'Aura +' : 'block ') + e.n + '.');
      else if (e.k === 'mirrored') { words.push('Mirror! Its ' + e.name + ' goes back at it: \u2212' + e.n + '.'); fx.push(function () { wfx('spiked'); hitFoe(e.n, 100); }); }
      else if (e.k === 'burn') words.push('Fire Coat: ' + foe + ' attacked, burn +' + e.n + '.');
      else if (e.k === 'furyup') { words.push('Fury +' + e.total + ': your next attack deals ' + e.total + ' more.'); fx.push(furyPop); }
      else if (e.k === 'thorned') { words.push('Thorns! ' + foe + ' loses ' + e.n + '.'); fx.push(function () { wfx('spiked', 100); hitFoe(e.n, 220); }); }
      else if (e.k === 'parried') { words.push('Parry! ' + foe + ' loses ' + e.n + '.'); fx.push(function () { wfx('spiked', 100); hitFoe(e.n, 220); }); }   // v1.32.0
      else if (e.k === 'zap') { words.push(e.name + ': ' + foe + ' loses ' + e.n + '.'); fx.push(function () { wfx(ZAP[e.name] || 'poison'); hitFoe(e.n, 0); }); }   // v1.32.0 Cold Bite, Acid Pool
      else if (e.k === 'chill') words.push('Cold Aura: Chill ' + e.total + '.');
      else if (e.k === 'aura' && e.store) words.push('Rune Hoard: Aura ' + e.total + '.');   // v1.56.0
      else if (e.k === 'grudgeup') { words.push('Grudge ' + e.total + '.'); fx.push(grudgePop); }
      else if (e.k === 'kept') words.push('Hold Fast: block ' + e.n + ' stays.');
      else if (e.k === 'shell') words.push('Snail Shell: block ' + e.n + ' stays.');   // v1.41.0
      else if (e.k === 'blocked') { words.push(wardBy(cur(), e.by) + ': no ' + (e.s === 'hex' ? 'Hex' : D.STATUS[e.s].name) + (e.trait ? ' from Hex Touch' : '') + '.'); fx.push(function () { floatText($('me-fx'), 'Blocked', 'ward', 0); }); }
      else if (e.k === 'thornsfade' && e.total) words.push('Thorns drop to ' + e.total + '.');
      else if (e.k === 'corrodefade') words.push(e.total ? 'Corrode drops to ' + e.total + '.' : 'Corrode is gone.');   // v1.132.0
      else if (e.k === 'trait') { words.push(traitWords(e, foe)); if (e.id === 'sting' || e.id === 'gasp') fx.push(function () { hitMe(e.n, 120); });
        if (e.id === 'fuse' && !e.up) { var bm = function () { wfx('bomb', 0, 'me'); floatText($('foe-art'), 'BOOM ' + e.n, 'hurt big', 0); hitMe(e.n, 200); if (window.FX) FX.vibrate(30); }; bm.ms = 650; fx.push(bm); }
        if (e.id === 'windup' && e.broke) fx.push(function () { floatText($('foe-art'), 'Stunned!', 'ward', 0); });
        if (e.id === 'wane' && !e.end) fx.push(function () { floatText($('me-fx'), 'Max \u2212' + e.n, 'hurt small', 0); }); }
      else if (e.k === 'drink') { words.push('Drink: ' + e.x + ' damage splits. Back at you ' + e.back + ', ' + foe + ' heals ' + e.heal + ' and blocks ' + e.guard + (e.through ? '; ' + e.through + ' gets through.' : '.')); fx.push(function () { if (e.through) hitFoe(e.through, 0); if (e.back) hitMe(e.back, 200); if (e.heal) floatText($('foe-art'), '+' + e.heal, 'heal', 300); }); }   // foe dice round 2
      else if (e.k === 'waste') words.push('Waste Not: ' + e.n + (e.n === 1 ? ' die' : ' dice') + ' left unused ' + (e.n === 1 ? 'becomes a Mote.' : 'become Motes.'));
      else if (/^fd/.test(e.k)) fdWords(e, foe, words, fx);   // foe dice
    });
  }

  // Grudge rose (v1.28.0): the meter pops once.
  function grudgePop() {
    var el = document.querySelector('#me-fx .grudge');
    if (el) move(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.5 }, { transform: 'none' }], 300);
  }
  // Fury rose: the chip by your health pops once (none with reduced motion).
  function furyPop() {
    var el = document.querySelector('#me-fx .fury');
    if (el) move(el, [{ transform: 'scale(.6)', opacity: 0.2 }, { transform: 'scale(1.18)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 360);
  }

  // A fight is won (s.won holds the foe, turns and points).
  function won(prefix) {
    var s = cur();
    if (ui.T) {
      ui.T.phase = 'tutdone';
      setTutDone();
      if (window.FX) FX.confetti && FX.confetti();
      render();
      return;
    }
    ui.pickSel = -1; ui.dropSel = -1;
    save();
    var go = function (slide) {
      if (s.phase === 'over') finish();
      else { render(); window.scrollTo(0, 0); if (window.FX) FX.pop($('pk-banner'), 0.06); }
      var on = slide && PF.k() && document.querySelector('.screen.on');
      if (on && on.animate) on.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 280 * PF.k(), easing: 'cubic-bezier(.16, 1, .3, 1)' });
    };
    if (!winMoment(s, go)) go(false);
    void prefix;
  }
  // v1.75.0 the win moment (design you-row/mock2.html): the last hit's stamp and the foe's bar to 0; a pencil X and
  // the card goes grey; 'Beaten!' (a boss: 'Boss down!'); one tally line (turns, damage dealt, health left); then
  // the rewards slide up. 1.2 s at Normal, half at Fast; none at Speed Off or with reduced motion. A tap, Space,
  // Enter or Esc skips to the rewards (PF.seq in dice-fx.js). UI only: the win is already in the state and saved.
  ui.groveFull = null; ui.lastMe = null; var wTrack = { key: '', hp: 0, dealt: 0, f: null };
  // The damage you dealt this fight, from the foe's health drops between draws.
  // shortcut: a heal and a hit inside one move net out (counted short by the heal); a counter in the fight state would be exact.
  function trackFoe(s, f) {
    var key = s.code + ':' + s.foes;
    if (wTrack.key !== key) wTrack = { key: key, hp: f.hp, dealt: Math.max(0, f.max - f.hp), f: f };
    else { if (f.hp < wTrack.hp) wTrack.dealt += wTrack.hp - f.hp; wTrack.hp = f.hp; wTrack.f = f; }
  }
  var XMARK = '<svg class="xmark" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 16 C 38 40, 60 62, 88 86"/><path d="M86 12 C 64 38, 40 60, 12 88"/></svg>';
  function winMoment(s, go) {
    var w = s.won, f = wTrack.f, scr = $('fight');
    if (ui.T || !window.PF || !PF.k() || !w || !f || f.foe !== w.foe || !scr.classList.contains('on')) return false;
    var foe = D.FOES[w.foe], boss = !!foe.boss, from = Math.max(0, wTrack.hp), card = scr.querySelector('.foe'), me = ui.lastMe || [s.hp, s.maxHp];
    var dealt = wTrack.dealt + from, word = boss ? 'Boss down!' : 'Beaten!';
    winClear();
    ui.sel = -1;
    scr.querySelectorAll('.lift, .target').forEach(function (e) { e.classList.remove('lift', 'target'); });
    var s1 = function () { if (from > 0) hitFoe(from, 0); };
    var s2 = function () { card.querySelector('.foe-pic').insertAdjacentHTML('beforeend', XMARK); card.classList.add('fallen'); };
    var s3 = function () { card.insertAdjacentHTML('beforeend', '<span class="wstamp' + (boss ? ' boss' : '') + '" aria-hidden="true">' + word + '</span>'); };
    var s4 = function () {
      card.insertAdjacentHTML('afterend', '<p class="tally" id="win-tally"><b>' + w.turns + '</b> ' + (w.turns === 1 ? 'turn' : 'turns') + ' \u00b7 <b>' + dealt + '</b> dealt \u00b7 <b>' + me[0] + ' / ' + me[1] + '</b> health left</p>');
      say(foe.name + ': ' + word + ' ' + w.turns + (w.turns === 1 ? ' turn, ' : ' turns, ') + dealt + ' damage dealt, ' + me[0] + ' of ' + me[1] + ' health left.');
    };
    s1.ms = 300; s2.ms = 400; s3.ms = 300; s4.ms = 200;
    qBump(s, scr);
    scr.classList.add('pf-win');
    PF.seq([s1, s2, s3, s4], { foe: [from, f.max] }, function () { winClear(); go(true); });
    return true;
  }
  // v1.115.2: the win moment keeps the fight's cards, so an item's quest line shows its count after this win at
  // once ('Quest 3/18' + 'Quest +3'; the last one: 'Quest done'), not at the next fight.
  function qBump(s, scr) {
    scr.querySelectorAll('#gear .qline[data-q]').forEach(function (e) {
      var id = e.getAttribute('data-q'), was = +e.getAttribute('data-n'), v = D.questState(s, id), q = D.quest(id), n = v === 'done' ? q.on.count : v;
      if (typeof n !== 'number' || n <= was) return;
      var line = v === 'done' ? 'Quest done' : 'Quest ' + n + '/' + q.on.count, card = e.closest('.eq');
      e.innerHTML = ic('quest') + esc(line) + '<span class="qplus">Quest +' + (n - was) + '</span>';
      if (card && card.hasAttribute('aria-label')) card.setAttribute('aria-label', card.getAttribute('aria-label').replace(/Quest \d+\/\d+/, line));
    });
  }
  function winClear() {
    var scr = $('fight'), card = scr.querySelector('.foe');
    scr.classList.remove('pf-win'); card.classList.remove('fallen');
    scr.querySelectorAll('.xmark, .wstamp, #win-tally').forEach(function (e) { e.remove(); });
  }

})();
