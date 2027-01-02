// Pip Climb rules, part 14: a fight won, quests, weapon mods and notches. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = priv.CARDS, FOES = priv.FOES, L = priv.L, P = priv.P, T = priv.T, W = priv.W, X = priv.X,
      addAura = priv.addAura, addBlock = priv.addBlock, arms = priv.arms, arrowBurn = priv.arrowBurn,
      cardOf = priv.cardOf, classPool = priv.classPool, dieSides = priv.dieSides, fuseBlow = priv.fuseBlow,
      goldOffer = priv.goldOffer, has = priv.has, heal = priv.heal, hitFoe = priv.hitFoe, honeCan = priv.honeCan,
      mix = priv.mix, mkDie = priv.mkDie, ouch = priv.ouch, sigDone = priv.sigDone, stream = priv.stream,
      temperCan = priv.temperCan, tr = priv.tr, traitHurt = priv.traitHurt;
  function G() { return priv.G.apply(this, arguments); }   // in a later part
  function endRun() { return priv.endRun.apply(this, arguments); }   // in a later part
  function indexOfGear() { return priv.indexOfGear.apply(this, arguments); }   // in a later part
  function leaveRoom() { return priv.leaveRoom.apply(this, arguments); }   // in a later part
  function offer() { return priv.offer.apply(this, arguments); }   // in a later part
  function roadArt() { return priv.roadArt.apply(this, arguments); }   // in a later part
  priv.notchAfter = notchAfter; priv.notchPre = notchPre; priv.notchStop = notchStop; priv.questReward = questReward;
  priv.winFight = winFight;
  // A battle won: points (fight 100, elite 250, boss 300; +20 in 3 turns or fewer), gold,
  // maybe a key, and max health +2.
  function winFight(s, ev) {
    var f = s.fight, boss = !!FOES[f.foe].boss, kind = boss ? 'boss' : f.elite ? 'elite' : 'fight';
    // Level 3 (was 5): a boss gets up once more at half health and angrier.
    if (boss && !f.fixed && L(s) >= 3 && !f.phase2 && !f.fiveWin) {   // v1.89.0: level 3 (was 5)
      if (tr(f, 'fuse') && fuseBlow(s, f, ev, D.B3.fuseKeep)) return;   // v1.93.0 Fuse: it blows at the get-up too (the boss heal would wipe it)
      if (tr(f, 'slick')) f.slick = (f.slick || 0) + D.B3.slickUp;   // v1.93.0 Slick Hide: some back
      f.wind = false;
      f.phase2 = true;
      f.hp = Math.ceil(f.max * D.PHASE2.hp);
      f.turnHp = f.hp;
      f.burn = 0;
      f.rage += D.PHASE2.rage;
      if (FOES[f.foe].moves2) f.step = 0;   // the Drain Maw: its get-up moves from the first
      f.drk = null;
      if (f.fd) f.fd = f.fd.filter(function (o) { return D.FDICE[o.id].k !== 'summon'; });   // foe dice: summons fall with it
      ev.push({ k: 'phase2', n: f.hp });
      return;
    }
    if (tr(f, 'fuse') && fuseBlow(s, f, ev)) return;   // v1.93.0 Fuse
    if (tr(f, 'gasp')) traitHurt(s, D.GASP, 'gasp', ev);   // v1.31.0 Bitter End (design: Last Gasp)
    // v1.38.0 challenges: a boss beaten at 3 health or less (Cornered), the fewest turns a boss took (Chain Roll).
    if (boss && s.ach && !f.fixed) { if (s.hp <= 3) s.ach.low = 1; s.ach.bossT = Math.min(s.ach.bossT || 99, f.turn); }
    // v1.87.0 signature tasks: the Warrior wins after 8+ hits (Thorn Oath); the Archer aimed on every turn of a boss fight but the last (the Magician's box).
    if (s.cls === 'warrior' && L(s) >= 3 && (f.tookN || 0) >= D.SIG_TASK.hits) sigDone(s, 'p-oath');
    if (boss && s.cls === 'archer' && L(s) >= 3 && f.turn >= 2 && (f.aimN || 0) >= f.turn - 1) sigDone(s, 'p-billing');
    if (f.mana != null && has(s, 'gem')) s.pearl = Math.min(D.PEARL_KEEP, f.mana);   // v1.26.0 Mana Pearl
    if (f.grudge != null && has(s, 'heart')) s.scar = Math.floor(f.grudge / 2);      // v1.28.0 Old Scar
    if (f.grove != null && has(s, 'acorn')) s.acorn = Math.min(D.ACORN_KEEP, f.grove);   // v1.58.0 Pocket Acorn
    if (W(s, 'embers') && f.burn > 0 && !f.fixed) s.embers = Math.floor(f.burn * W(s, 'embers') / 4);  // v1.32.0 Embers: quarters of the burn to the next foe
    s.foes++;
    s.rooms++;
    s[kind === 'fight' ? 'fights' : kind === 'elite' ? 'elites' : 'bosses']++;
    s.cleared[s.floor - 1].push(s.at);
    var fast = f.turn <= 3;
    if (fast) s.fast++;
    ev.push({ k: 'won', boss: boss, elite: f.elite });
    var gold = f.fixed ? 0 : Math.ceil(D.GOLD[kind] * (has(s, 'goldtooth') ? 1.4 : 1)), key = !f.fixed && f.key;
    if (X(s, 'gold')) gold = Math.floor(gold * (1 - X(s, 'gold')));   // v1.29.0 Thin Purse
    if (P(s, 'gold')) gold = Math.floor(gold * (1 + P(s, 'gold')));   // v1.33.0 Coin Hunger
    if (!f.fixed && G(s, 'blood')) gold *= 2;   // v1.63.0 Grim Purse
    s.gold += gold;
    if (key) s.keys++;
    if (!f.fixed) { s.maxHp += D.WIN_HP; heal(s, D.WIN_HEAL); }   // v1.35.0: max health up, no heal (a fight heals nothing)
    if (!f.fixed && T(s, 'winHeal')) heal(s, T(s, 'winHeal'));   // v1.32.0 Catch Breath (class trees)
    // v1.35.0 (issue #3): an elite heals 10 (level 3+: 7); a boss heals you to full (level 3+: 80%), not after the last one.
    var lv3 = L(s) >= 3 ? 1 : 0, rest = 0;
    if (!f.fixed && kind === 'elite') rest = heal(s, D.ELITE_HEAL[lv3]);
    if (!f.fixed && boss && s.floor < D.FLOORS) rest = heal(s, Math.max(0, Math.ceil(s.maxHp * D.BOSS_HEAL[lv3] - 1e-9) - s.hp));
    s.won = { foe: f.foe, kind: kind, turns: f.turn, points: D.POINTS[kind] + (fast ? D.POINTS.fast : 0), gold: gold, key: key, hp: f.fixed ? 0 : D.WIN_HP, heal: rest };
    if (f.fixed) { s.phase = 'tutdone'; return; }
    // v1.63.0 Bold Detour: an elite beaten also gives an artifact (own stream 19; one you can use, a slot free).
    if (kind === 'elite' && G(s, 'road')) { var ra = roadArt(s); if (ra) { s.arts.push(ra); s.won.art = ra; if (ra === 'keyring') s.keys += 2; if (ra === 'pebble') D.addDie(s, 4); } }
    var qd = D.questEvent(s, { ev: 'win', kind: kind, floor: s.floor, n: D.XP[kind] });   // v1.39.0 quests; v1.86.0: XP
    if (qd.length) { s.won.quests = qd; ev.push({ k: 'quest', list: qd }); }
    // v1.25.0: a boss beaten (floor 1, 2) made the starting weapon + then ++ (v1.33.0: one step a boss).
    // v1.86.0 XP: any battle gives XP (D.XP); each mark in D.XP_AT is one step. Slow Bloom still lifts 2 at the boss.
    var pick = false;
    if (D.locked(s, 0)) {
      var wg = s.gear[0], wfrom = cardOf(wg).name, xm = D.xpAdd(s, D.XP[kind]), bl = false;
      if (boss && s.bloom) {   // v1.63.0 Slow Bloom: 2 more steps; v1.268.4: a step past ++ is a free notch (D.bloomOver)
        var over = 0; s.bloom = 0;
        for (var bk = 0; bk < D.BLOOM_STEPS; bk++) { if (D.wupStep(wg)) bl = true; else over++; }
        if (over) { var bo = D.bloomOver(s, over); if (bo.notch) s.won.bloomN = bo.notch; if (bo.gold) { s.won.gold += bo.gold; s.won.bloomG = bo.gold; } }
      }
      if (bl) xm = D.xpMoved(s, wfrom);
      // v1.268.4: Slow Bloom can jump a path weapon past + (- or plain -> ++): its path pick still comes (the sims: no path made it a trap).
      if (bl && xm && CARDS[wg.id].paths && wg.up && !wg.path) xm.pick = true;
      if (xm) { s.won.wup = xm; ev.push({ k: 'wup', to: xm.to }); }
      pick = !!(xm && xm.pick);
    } else D.xpAdd(s, D.XP[kind]);
    s.won.xp = D.XP[kind];
    s.snapTurn = s.snapFight = null;
    if (boss && s.floor === D.DEEP) { s.fight = null; s.deepWon = 1; endRun(s, true); return; }   // the secret floor won
    if (boss && s.floor === D.FLOORS) { s.fight = null; if (D.deepOk(s)) { s.phase = pick ? 'path' : 'stair'; if (pick) s.pathTo = 'stair'; return; } endRun(s, true); return; }
    s.phase = pick ? 'path' : 'reward';
    s.fight = null;
    D.herbFix(s);   // v1.35.0: a Herbs card from an old save, kept through its fight, becomes the potion now
    D.beltFix(s);   // v1.77.0: the same for a Shift Step or Sudden Grove card
    s.offer = offer(s, kind);
    // v1.47.0 Rope Bridge: more gear picks, drawn on the event stream after the code's own draws (a card you hold: skipped).
    if (f.morePick) {
      var mr = stream(mix(s.seed, 17, s.floor, s.at, 2)), mpool = s.cls === 'magician' ? honeCan(s) : classPool(s).filter(function (id) { return !s.offer.some(function (o) { return o.id === id; }); });
      for (var mk = 0; mk < f.morePick && mpool.length; mk++) s.offer.push({ t: 'gear', id: mpool.splice(Math.floor(mr() * mpool.length), 1)[0], up: kind === 'elite', more: true });
      if (s.cls === 'magician') s.offer = s.offer.map(function (o) { return o.t !== 'gear' ? o : arms(s) ? (temperCan(s).length ? { t: 'temper', n: 1, more: true } : { t: 'heart' }) : { t: 'hone', id: o.id, n: 1, more: true }; });
    }
  }
  // ---- quests (v1.39.0): gear + weapon combos that pay off once a run. Data only; a new quest is a row here. ----
  // needs: gear (the quest item: a card id you must hold), weapon / notWeapon (starting weapon ids), cls (class ids).
  //   weapon / notWeapon / cls say whose quest it is (a run they do not fit never has it). Rules 2+ codes only.
  // on: the trigger, a count of run events while you hold the item: { ev: 'win', count: n } = n XP from battles won (v1.86.0;
  //   was n battles; fight 1, elite 3, boss 3, D.XP; any kind: fights, elites, bosses, the start fight; kind: 'elite' would count only those). Done right after the n-th: the
  //   reward then. Rules (all quests): it fails if the item leaves your gear before that (dropped for a new card); it
  //   cannot start again in that run, and there is no other way to finish it. A quest item (CARDS[id].quest) has no +:
  //   never upgraded (camp, rewards, upLv).
  // reward: a list of small kinds. consume: the gear leaves your gear (slot freed). mod: the starting weapon gets a
  //   weapon mod (D.WMODS). art: an artifact (if a slot is free). gold: n gold.
  // Run state s.quests: { id: count so far (a number) | 'done' | 'failed' }; no entry: not started (item never held).
  // s.wmod: weapon mods held. A save from before v1.39.0 has neither: they start empty (D.questCheck starts them).
  D.QUESTS = [
    { id: 'kindle', name: 'Kindle Steel', item: 'Torch', text: 'lights your weapon', goal: 'Earn ' + D.KINDLE_WINS + ' XP holding the Torch: your weapon is Lit (each use first breaks 2 of the foe\u2019s guard). The Torch is used up.',
      needs: { gear: 'torch', notWeapon: ['fire'] }, on: { ev: 'win', count: D.KINDLE_WINS },
      reward: [{ k: 'consume', gear: 'torch' }, { k: 'mod', mod: 'lit' }], done: 'Quest done: the Torch lights your {w}. Each use first breaks 2 of the foe\u2019s guard.' },
    { id: 'mastery', name: 'Bellows Mastery', item: 'Ember Fan', text: 'Bellows Mastery', goal: 'Earn 8 XP holding the Ember Fan: Bellows Mastery (attacks that add burn deal 1 more a hit). The fan is used up.',
      needs: { gear: 'fan', weapon: ['fire'] }, on: { ev: 'win', count: 8 },
      reward: [{ k: 'consume', gear: 'fan' }, { k: 'art', id: 'mastery' }], done: 'Quest done: the Ember Fan is used up; you have Bellows Mastery. Attacks that add burn deal 1 more a hit.' },
    // v1.43.0 class quests: the kit's Trap, Ward and Taunt (D.CQ_WINS battles). The reward is a mod on your weapon.
    { id: 'knotted', name: 'Knotted Arrow', item: 'Trap', text: 'Knotted Arrow', goal: 'Earn ' + D.CQ_WINS.knotted + ' XP holding the Trap: Knotted Arrow (your first bow shot each turn also leaves the foe Dazed ' + D.KNOT_WEAK + '). The Trap is used up.',
      needs: { gear: 'trap', cls: ['archer'] }, on: { ev: 'win', count: D.CQ_WINS.knotted },
      reward: [{ k: 'consume', gear: 'trap' }, { k: 'mod', mod: 'knotted' }], done: 'Quest done: the Trap is used up; Knotted Arrow. Your first bow shot each turn leaves the foe Dazed ' + D.KNOT_WEAK + '.' },
    { id: 'kept', name: 'Kept Ward', item: 'Ward', text: 'Kept Ward', goal: 'Earn ' + D.CQ_WINS.kept + ' XP holding the Ward: Kept Ward (start each fight with Aura ' + D.KEPT_AURA + '). The Ward is used up.',
      needs: { gear: 'ward', cls: ['mage'] }, on: { ev: 'win', count: D.CQ_WINS.kept },
      reward: [{ k: 'consume', gear: 'ward' }, { k: 'mod', mod: 'kept' }], done: 'Quest done: the Ward is used up; Kept Ward. Each fight starts with Aura ' + D.KEPT_AURA + '.' },
    { id: 'pride', name: 'Sore Pride', item: 'Taunt', text: 'Sore Pride', goal: 'Earn ' + D.CQ_WINS.pride + ' XP holding the Taunt: Sore Pride (start each fight with Grudge ' + D.PRIDE_GRUDGE + '). The Taunt is used up.',
      needs: { gear: 'taunt', cls: ['guardian'] }, on: { ev: 'win', count: D.CQ_WINS.pride },
      reward: [{ k: 'consume', gear: 'taunt' }, { k: 'mod', mod: 'pride' }], done: 'Quest done: the Taunt is used up; Sore Pride. Each fight starts with Grudge ' + D.PRIDE_GRUDGE + '.' },
    // v1.58.0 Druid: the Seed.
    { id: 'ripe', name: 'Ripe Grove', item: 'Seed', text: 'Ripe Grove', goal: 'Earn ' + D.CQ_WINS.ripe + ' XP holding the Seed: Ripe Grove (once a fight, a die you put in the Grove counts double). The Seed is used up.',
      needs: { gear: 'seed', cls: ['druid'] }, on: { ev: 'win', count: D.CQ_WINS.ripe },
      reward: [{ k: 'consume', gear: 'seed' }, { k: 'mod', mod: 'ripe' }], done: 'Quest done: the Seed is used up; Ripe Grove. Once a fight, a die you put in the Grove counts double.' },
    // v1.82.0 the Magician (no gear, so always on from the run's start): Full Deck, all 9 hands once (dice.js deckTick).
    { id: 'deck', name: 'Full Deck', item: '', text: 'Full Deck', goal: 'Score each of the 9 hands at least once in a run: Showman for the rest of the run (the first time each hand is played in a fight, it also gets one bonus: deal +' + D.SHOW_N.hit + ', block +' + D.SHOW_N.blk + ', heal ' + D.SHOW_N.heal + ', move one of your statuses to the foe or, with none, be immune to the next one this fight, or a Magic die next turn).',
      needs: { cls: ['magician'] }, on: { ev: 'hand', count: 9 },
      reward: [{ k: 'showman' }], done: 'Quest done: Full Deck. You are a Showman: the first time each hand is played in a fight, it gets a bonus.' }
  ];
  // Weapon mods: brk: each use of the starting weapon first breaks this much of the foe's block (v1.42.0; was burn 1).
  D.WMODS = { lit: { name: 'Lit', icon: 'fire', text: 'Each use first breaks ' + D.LIT_BREAK + ' of the foe\u2019s guard', brk: D.LIT_BREAK } };
  // v1.43.0 class quest mods: bweak: the first bow shot each turn gives the foe this much Weak; aura / grudge: each
  // fight starts with this much more (the normal caps).
  D.WMODS.knotted = { name: 'Knotted Arrow', icon: 'trap', text: 'Your first bow shot each turn also leaves the foe Dazed ' + D.KNOT_WEAK, bweak: D.KNOT_WEAK };
  D.WMODS.kept = { name: 'Kept Ward', icon: 'ward', text: 'Start each fight with Aura ' + D.KEPT_AURA, aura: D.KEPT_AURA };
  D.WMODS.ripe = { name: 'Ripe Grove', icon: 'seed', text: 'Once a fight, a die you put in the Grove counts double', ripe: 1 };
  D.WMODS.pride = { name: 'Sore Pride', icon: 'taunt', text: 'Start each fight with Grudge ' + D.PRIDE_GRUDGE, grudge: D.PRIDE_GRUDGE };
  // ---- notches (v1.62.0; design: offline-apps-design/mechanics-v2/etchings.md, "Etchings", shown name Notches) ----
  // A notch is one lasting mod cut into one card (g.n: its id) for the rest of the run: one a card, D.NOTCH_MAX a run
  // (s.notchN: cut so far; a notched card you drop loses it, the count stays). Rules 3 codes only. Never on a quest item.
  // Where: an elite's reward has 'Notch a card' as its 3rd pick, levels 0-2 (3 notches: 2 plain + 1 twisted, stream 16); a camp
  // sells one for D.NOTCH_GOLD gold (2 plain, no Twice) once the hero tree has the Notch Knife box (perk 'notch').
  // Pick the notch, then the card (phase 'notch', s.nOffer); Back returns to the room's picks.
  // Keys (read in cardOf, D.why, D.place, D.cast, startTurn): deep (the first hit, block, mana or heal a use +1), wide (one
  // more number), per (one more die a turn), blk (each use blocks this; the Mage: Aura), hit (each use hits this), burn
  // (each use: foe burn), lift (a die under it counts as it), again (once a fight the die comes back), dmg (the first hit
  // a use +n; a card with no hit: one hit), x2 (each hit double, through guard), hurt (health a use, never the last),
  // breaks (uses a fight, then the card is broken), odd (only odd dice), evenT (not on odd turns), grip (next turn 1
  // fewer die), heal (a use). Twisted notches (tw): 2 upsides and 1 downside.
  D.NOTCH_MAX = 3;
  D.NOTCH_GOLD = 25;
  D.NOTCH_PER = 3;       // a starting weapon with a notch takes 3 dice a turn at most (weapon-paths.md caps)
  D.NOTCHES = {
    deep:    { name: 'Deep', deep: 1, text: '+1 to its first hit, block, mana or heal each use' },
    wide:    { name: 'Wide', wide: 1, text: 'Takes one more number (1\u20134 becomes 1\u20135). A spell: costs 1 less mana, 2 at least' },   // it_7f2fd122: the spell part
    twice:   { name: 'Twice', per: 1, text: 'Takes a 2nd die a turn' },
    padded:  { name: 'Padded', blk: 1, text: 'Each use also blocks 1 (the Mage: Aura 1)' },
    spark:   { name: 'Spark', hit: 1, text: 'Each use also hits for 1' },
    ember:   { name: 'Ember', burn: 1, text: 'Each use also burns the foe 1' },
    lift:    { name: 'Lift', lift: 4, text: 'A 1, 2 or 3 on it counts as 4' },
    again:   { name: 'Again', again: 2, text: 'Twice a fight, the die comes back after use' },
    hot:     { name: 'Fever Edge', tw: true, dmg: 3, wide: 1, hurt: 1, text: '+3 damage and takes one more number. Costs 1 health a use' },
    glass:   { name: 'Glass Bite', tw: true, x2: true, breaks: 3, text: 'Deals double, through guard. Breaks after 3 uses a fight' },
    echo:    { name: 'Odd Twin', tw: true, per: 1, dmg: 1, odd: true, text: 'Twice a turn, +1 damage. Only odd dice' },
    grip:    { name: 'Lead Hilt', tw: true, dmg: 2, blk: 2, grip: true, text: '+2 damage, also blocks 2. Next turn you roll 1 fewer die' },
    thirsty: { name: 'Blood Sip', tw: true, heal: 1, dmg: 2, evenT: true, text: 'Heals 1 a use, +2 damage. Not on odd turns' }
  };
  D.NOTCH_IDS = ['deep', 'wide', 'twice', 'padded', 'spark', 'ember', 'lift', 'again'];   // APPEND ONLY (the seeded draws)
  D.TWIST_IDS = ['hot', 'glass', 'echo', 'grip', 'thirsty'];                              // APPEND ONLY
  // Cards with no hit, block, mana or heal number of their own that Deep can reach (Deep does nothing on them).
  D.NUMLESS = ['cleaver', 'coin', 'stone', 'net', 'mark', 'smoke', 'dodge', 'trap', 'taunt', 'quiver', 'nock', 'unbreak', 'split', 'torch',
    'hex', 'mirror', 'chill', 'echo', 'ward', 'flame', 'fan', 'focus', 'sigil'];   // v1.161.0: Coal Spill hits 2 now (v1.71.0: it was burn only)
  D.notchOn = function (s) { return (s.rules || 1) >= 3 && !s.tut && s.cls !== 'magician'; };   // v1.70.0: the Magician has no cards
  D.notchLine = function (id) { var n = D.NOTCHES[id]; return (n.tw ? 'Twisted notch ' : 'Notch ') + n.name + ': ' + n.text.charAt(0).toLowerCase() + n.text.slice(1); };
  // '' if notch id fits card c, else why not.
  D.notchWhy = function (s, c, id) {
    var g = s.gear[c], N = D.NOTCHES[id];
    if (!g || !N) return 'No such card.';
    var C = CARDS[g.id], cd = cardOf(g, s), nm = cd.name;
    if (C.quest) return nm + ' is a quest item: no notch.';
    if (g.n) return nm + ' has a notch already (' + (D.NOTCHES[g.n] ? D.NOTCHES[g.n].name : '?') + ').';
    var weapon = !!D.weapon(g.id), many = cd.per >= 99 || cd.many || cd.two, atk = cd.types.indexOf('atk') >= 0, need = cd.need;
    var range = Array.isArray(need) && need.length === 2 ? need : null, no = N.name + ' does nothing on ' + nm + '.';
    if (id === 'deep') return D.NUMLESS.indexOf(g.id) >= 0 ? no : '';
    if (id === 'wide') return cd.spell ? (cd.all || cd.half || cd.cost < 3 ? no : '') : !range || cd.duo || (range[0] <= 1 && range[1] >= D.sides(s)) ? no : '';   // it_7f2fd122: a spell of 3+ mana
    if (id === 'twice') return weapon ? 'Twice does not go on your starting weapon.' : cd.per !== 1 || cd.once || cd.cool || cd.duo || cd.spell || many ? no : '';
    if (id === 'padded') return !atk || many ? N.name + ' goes on attack cards.' : '';
    if (id === 'spark') return atk || many || cd.well ? N.name + ' goes on defense and utility cards.' : '';
    if (id === 'ember') return many || cd.well ? no : '';
    if (id === 'lift') return !range || range[0] !== 1 || range[1] < 3 || cd.lines || cd.duo || cd.well ? no : '';
    if (id === 'again') return weapon ? 'Again does not go on your starting weapon.' : cd.once || cd.duo || cd.spell || many ? no : '';
    if (!atk || many) return N.name + ' goes on attack cards.';   // the twisted ones
    if (id === 'echo' && (cd.spell || cd.duo || need === 'even' || need === 'even4')) return no;
    return '';
  };
  // Can notch id go on any card now? ('' or why not)
  D.notchAny = function (s, id) {
    for (var c = 0; c < s.gear.length; c++) if (!D.notchWhy(s, c, id)) return '';
    return 'No card of yours takes ' + D.NOTCHES[id].name + '.';
  };
  D.notchLeft = function (s) { return Math.max(0, D.NOTCH_MAX - (s.notchN || 0)); };
  D.notchCost = function (s) { return Math.round(D.NOTCH_GOLD * (1 - T(s, 'shop'))); };   // Haggle: 10% less
  // The notches a room shows (seeded: stream 16, never what you carry): an elite 2 plain + 1 twisted, a camp 2 plain (no Twice).
  D.notchDraw = function (s, kind) {
    var r = stream(mix(s.seed, 16, s.floor, s.at)), pl = D.NOTCH_IDS.slice(), tw = D.TWIST_IDS.slice(), out = [];
    if (kind !== 'elite') pl.splice(pl.indexOf('twice'), 1);
    for (var k = 0; k < 2; k++) out.push(pl.splice(Math.floor(r() * pl.length), 1)[0]);
    if (kind === 'elite') out.push(tw[Math.floor(r() * tw.length)]);
    // it_7f2fd122: a notch no card of yours takes (the Mage's spells take no Wide, Lift, Twice or Again) is
    // swapped for one that fits, of the same kind, drawn on after the draws above (so a code whose notches all fit
    // shows the same ones as before). None fits: it stays, as before.
    var fits = function (id) { return out.indexOf(id) < 0 && !D.notchAny(s, id); };
    for (var j = 0; j < out.length; j++) {
      if (!D.notchAny(s, out[j])) continue;
      var alt = (D.NOTCHES[out[j]].tw ? tw : pl).filter(fits);
      if (alt.length) out[j] = alt[Math.floor(r() * alt.length)];
    }
    return out;
  };
  // A twisted notch's downside that stops die v (null: a spell) on card c now, or ''.
  function notchStop(s, f, c, cd, v) {
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null;
    if (!nt) return '';
    if (nt.breaks && f.nGlass && (f.nGlass[c] || 0) >= nt.breaks) return cd.name + ' is broken for this fight (' + nt.name + ').';
    if (nt.evenT && f.turn % 2 === 1) return cd.name + ' (' + nt.name + ') works on even turns only.';
    if (nt.odd && v != null && v % 2 === 0) return cd.name + ' (' + nt.name + ') takes odd dice only.';
    if (nt.hurt && s.hp <= nt.hurt) return nt.name + ': a use would take your last health.';
    return '';
  }
  // Before the card works: the first hit's bonus (as Fury: a card with no hit gets one hit), Glass Bite.
  function notchPre(f, nt) {
    if (nt.dmg) f.furyOn = (f.furyOn || 0) + nt.dmg;
    if (nt.x2) f.gx = true;
  }
  // After the card works (die: the die used, d its index, v0 its number as rolled; a spell: null).
  function notchAfter(s, f, c, nt, ev, die, d, v0) {
    if (f.furyOn && nt.dmg && f.hp > 0) ev.push({ k: 'dmg', n: hitFoe(f, 0) });   // no hit of its own (Fire Sword, Tower Shield)
    f.gx = false;
    if (nt.blk) { if (f.aura != null) ev.push({ k: 'aura', n: addAura(s, f, nt.blk), total: f.aura }); else ev.push({ k: 'block', n: addBlock(s, f, nt.blk), total: f.pBlock }); }
    if (nt.hit && f.hp > 0) ev.push({ k: 'dmg', n: hitFoe(f, nt.hit), notch: true });
    if (nt.burn && f.hp > 0) arrowBurn(f, nt.burn, ev);
    if (nt.heal) ev.push({ k: 'heal', n: heal(s, nt.heal) });
    if (nt.hurt) { var hh = Math.max(0, Math.min(nt.hurt, s.hp - 1)); s.hp -= hh; ouch(s, hh); ev.push({ k: 'nhurt', n: hh, name: nt.name }); }
    if (nt.grip) { f.grip = true; ev.push({ k: 'grip' }); }
    if (nt.breaks) { f.nGlass = f.nGlass || {}; f.nGlass[c] = (f.nGlass[c] || 0) + 1; if (f.nGlass[c] >= nt.breaks) ev.push({ k: 'broke', name: nt.name }); }
    if (nt.again && die && !(f.again && (f.again[c] || 0) >= nt.again)) {   // v1.161.0: Again twice a fight (nt.again uses)
      f.again = f.again || {}; f.again[c] = (f.again[c] || 0) + 1;
      f.dice.push(mkDie(v0, dieSides(s, die), s, { from: d }));
      ev.push({ k: 'again', n: v0 });
    }
  }
  // Cut notch k (of s.nOffer.list) into card c: pays a camp's gold, then leaves the room as a pick would.
  D.cantNotch = function (s, k, c) {
    var no = s.nOffer;
    if (s.phase !== 'notch' || !no) return 'No notch to cut.';
    var id = no.list[k];
    if (!id) return 'Pick a notch.';
    if (!D.notchLeft(s)) return 'You have cut ' + D.NOTCH_MAX + ' notches this run (the most).';
    if (no.cost && s.gold < no.cost) return 'Needs ' + no.cost + ' gold. You have ' + s.gold + '.';
    return D.notchWhy(s, c, id);
  };
  D.cutNotch = function (s, k, c) {
    if (D.cantNotch(s, k, c)) return false;
    var no = s.nOffer;
    s.gear[c].n = no.list[k];
    s.notchN = (s.notchN || 0) + 1;
    if (no.cost) { s.gold -= no.cost; if (s.ach) s.ach.buy = 1; }
    if (no.hp) { var nh = Math.min(no.hp, s.hp - 1); s.hp -= nh; ouch(s, nh); }   // v1.47.0 Cold Forge: paid on the cut, never the last health
    if (no.from === 'event') { s.ev = null; s.evs = (s.evs || 0) + 1; s.said = 'The forge bites: \u2212' + no.hp + ' health. ' + D.NOTCHES[s.gear[c].n].name + ' is cut into your ' + cardOf(s.gear[c]).name + '.'; }
    s.phase = no.from; s.nOffer = null;
    if (s.gc) { s.offer = goldOffer(s); return true; }   // the Gold Camp stays open
    leaveRoom(s);
    return true;
  };
  // Back to the room's picks (nothing cut, nothing paid).
  D.notchBack = function (s) {
    if (s.phase !== 'notch' || !s.nOffer) return false;
    s.phase = s.nOffer.from; s.nOffer = null;
    return true;
  };
  D.quest = function (id) { for (var i = 0; i < D.QUESTS.length; i++) if (D.QUESTS[i].id === id) return D.QUESTS[i]; return null; };
  // This run's quest? (weapon, class; a mod needs the starting weapon in slot 1)
  D.questFor = function (s, q) {
    var n = q.needs || {};
    if ((s.rules || 1) < 2 || s.tut) return false;   // codes with a weapon letter (rules 2+); old codes and the practice fight have none
    if (n.weapon && n.weapon.indexOf(s.weapon) < 0) return false;
    if (n.notWeapon && n.notWeapon.indexOf(s.weapon) >= 0) return false;
    if (n.cls && n.cls.indexOf(s.cls) < 0) return false;
    if (q.reward.some(function (r) { return r.k === 'mod'; }) && !D.locked(s, 0)) return false;
    return true;
  };
  D.questNeeds = function (s, q) { return D.questFor(s, q) && !(q.needs.gear && indexOfGear(s, q.needs.gear) < 0); };
  D.questState = function (s, id) { var v = s.quests ? s.quests[id] : null; return v == null ? null : v; };
  function qOpen(v) { return typeof v === 'number'; }
  // Start the quests whose item you now hold; fail the open ones whose item left your gear. After any gear change.
  D.questCheck = function (s) {
    D.QUESTS.forEach(function (q) {
      if (!D.questFor(s, q)) return;
      var v = D.questState(s, q.id), held = D.questNeeds(s, q);
      s.quests = s.quests || {};
      if (v == null && held) s.quests[q.id] = 0;
      else if (qOpen(v) && !held) s.quests[q.id] = 'failed';
    });
  };
  // The open quests (started, item held).
  D.questsActive = function (s) { return D.QUESTS.filter(function (q) { return qOpen(D.questState(s, q.id)) && D.questNeeds(s, q); }); };
  // The run's quests for the info list: [{ q, state: 'open' | 'done' | 'failed', n: count, of: count needed }].
  D.questList = function (s) {
    return D.QUESTS.filter(function (q) { return D.questFor(s, q) && D.questState(s, q.id) != null; }).map(function (q) {
      var v = D.questState(s, q.id);
      return { q: q, state: qOpen(v) ? 'open' : v, n: qOpen(v) ? v : q.on.count, of: q.on.count };
    });
  };
  // 'Quest 3/8: lights your weapon' (open), 'Quest failed', 'Quest done'.
  D.questLine = function (x) { return x.state === 'open' ? 'Quest ' + x.n + '/' + x.of + ': ' + x.q.text : x.state === 'failed' ? 'Quest failed' : 'Quest done'; };
  // The quest a held card is the item of in this run ({ q, state, n, of }), or null: the card shows its line.
  D.questOfGear = function (s, id) { var a = D.questList(s); for (var i = 0; i < a.length; i++) if (a[i].q.needs.gear === id && a[i].state !== 'done') return a[i]; return null; };
  D.wmod = function (s, k) { var n = 0; (s.wmod || []).forEach(function (m) { if (D.WMODS[m] && D.WMODS[m][k]) n += D.WMODS[m][k]; }); return n; };
  function questReward(s, q) {
    q.reward.forEach(function (r) {
      if (r.k === 'consume') {
        var ti = indexOfGear(s, r.gear);
        if (ti < 0 || D.locked(s, ti)) return;
        s.order = D.gearOrder(s).filter(function (k) { return k !== ti; }).map(function (k) { return k > ti ? k - 1 : k; });
        s.gear.splice(ti, 1);
      } else if (r.k === 'mod') { s.wmod = s.wmod || []; if (s.wmod.indexOf(r.mod) < 0) s.wmod.push(r.mod); }
      else if (r.k === 'art') { if (!has(s, r.id) && s.arts.length < D.MAX_ARTS) s.arts.push(r.id); }
      else if (r.k === 'gold') s.gold += r.n;
      else if (r.k === 'showman') s.showman = true;   // v1.82.0
    });
  }
  // A run event (e: { ev, kind }): each open quest it counts for goes up 1; at its count it is done (the reward).
  // Returns the quests done ({ id, name, msg }).
  D.questEvent = function (s, e) {
    var out = [];
    D.questCheck(s);
    D.QUESTS.forEach(function (q) {
      var o = q.on, v = D.questState(s, q.id);
      if (!qOpen(v) || o.ev !== e.ev || (o.kind && o.kind !== e.kind) || !D.questNeeds(s, q)) return;
      var add = e.n || 1;   // v1.86.0: a 'win' counts its XP (an event's quest steps too)
      if (v + add < o.count) { s.quests[q.id] = v + add; return; }
      s.quests[q.id] = 'done';
      var w = cardOf(s.gear[0]).name;
      questReward(s, q);
      out.push({ id: q.id, name: q.name, msg: (q.done || q.name + ': done.').replace('{w}', w) });
    });
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
