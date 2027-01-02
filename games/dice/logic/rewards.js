// Pip Climb rules, part 16: trail gifts, reward and camp offers, taking a pick, the next floor. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var ARTS = priv.ARTS, CARDS = priv.CARDS, L = priv.L, P = priv.P, T = priv.T, W = priv.W, X = priv.X,
      arms = priv.arms, cardOf = priv.cardOf, dieSides = priv.dieSides, goldOffer = priv.goldOffer, has = priv.has,
      heal = priv.heal, honeCan = priv.honeCan, mix = priv.mix, noGain = priv.noGain, noGainWhy = priv.noGainWhy,
      stream = priv.stream, temperCan = priv.temperCan;
  priv.G = G; priv.indexOfGear = indexOfGear; priv.leaveRoom = leaveRoom; priv.nextFloor = nextFloor;
  priv.offer = offer; priv.restOffer = restOffer; priv.roadArt = roadArt;
  // ---- Trail Gifts (v1.63.0; design id omen, offline-apps-design/mechanics-v2/omens.md) ----
  // Opened by the Common tree box Trail Luck (perk gifts). At the start of floors 2 and 3, before the first room
  // (phase 'gift'), pick 1 of 3; each lasts the run (s.gifts: ids, in the order taken). The 3 come from their own
  // stream (18, seed + floor): 1 safe, 1 strong (each with a downside), 1 safe or odd; never two the same, never one
  // you hold, never one whose upside has the same key as a held pact (key: the pact perk, P(s, key)), and only on its
  // floors. Gifts change numbers only: they never take away a threat or a curse (Bitter Crown still works).
  // No tree box: no gift phase, and a run plays exactly as before.
  D.GIFT_FLOORS = [2, 3];
  D.GIFT_HP = 5;           // Thick Shawl: +5 max health, heal 5
  D.GIFT_EDGE_HP = 8;      // Sharp Mood: max health -8
  D.GIFT_LOAD_HP = 0.1;    // Laden Pack: foes +10% health
  D.GIFT_ROAD_HIT = 1;     // Bold Detour: elites hit +1
  D.BLOOM_STEPS = 3;       // Slow Bloom: steps up at the floor 2 boss
  D.GIFTS = {
    cloak:  { kind: 'safe', name: 'Thick Shawl', icon: 'cloak', up: '+' + D.GIFT_HP + ' max health, and heal ' + D.GIFT_HP + '.', down: '' },
    pouch:  { kind: 'safe', name: 'Spare Pouch', icon: 'leaf', up: 'Herbs: 1 more use each floor (this floor too).', down: '' },
    keys:   { kind: 'safe', name: 'Key Pair', icon: 'key', up: '+2 keys now.', down: '' },
    steady: { kind: 'safe', name: 'Spare Throw', icon: 'reroll', key: 'rr', up: '1 more re-roll in every fight.', up5: 'Turn 1 of every fight: roll 1 more die (level 3 has no re-rolls).', down: '' },
    edge:   { kind: 'strong', name: 'Sharp Mood', icon: 'sword', key: 'hit', up: 'Every hit you deal is 1 more.', down: 'Max health \u2212' + D.GIFT_EDGE_HP + '.' },
    load:   { kind: 'strong', name: 'Laden Pack', icon: 'dice', key: 'small', up: '+1 die (6 at most).', down: 'Foes have 10% more health.' },
    blood:  { kind: 'strong', name: 'Grim Purse', icon: 'gold', up: 'Battles give double gold.', down: 'Camp sleep heals half.' },
    road:   { kind: 'strong', name: 'Bold Detour', icon: 'skull', up: 'Each elite you beat also gives an artifact.', down: 'One more elite on this floor, and elites hit 1 harder.' },
    flip:   { kind: 'odd', name: 'Flip Coin', icon: 'coin', up: 'Turn one die over (7 minus it; a d4: 5 minus it; a d10: 11 minus it). Then it rests 1 turn.', down: '' },
    bloom:  { kind: 'odd', name: 'Slow Bloom', icon: 'up', floors: [2], up: 'Floor 2 boss: ' + D.BLOOM_STEPS + ' steps up; any step past ++ is a free notch.', down: 'Now: weapon 1 step down.' },
    thin:   { kind: 'odd', name: 'Thin Pack', icon: 'quiver', up: 'Your starting weapon gets a free notch now.', down: 'You carry 5 cards at most, not 6.' },
    fog:    { kind: 'odd', name: 'Fog Path', icon: 'smoke', up: '+1 key, and this floor\u2019s first chest needs no key.', down: 'This floor\u2019s rooms show as ? until you stand next to them.' }
  };
  D.GIFT_IDS = Object.keys(D.GIFTS);
  function G(s, id) { return !!(s && s.gifts && s.gifts.indexOf(id) >= 0); }
  D.hasGift = G;
  // The gift's upside text for this run (Spare Throw at level 3: re-rolls are off there, so it gives a die).
  D.giftUp = function (s, id) { var g = D.GIFTS[id]; return g.up5 && L(s) >= 3 && s.cls !== 'magician' ? g.up5 : g.up; };
  D.giftsOn = function (s) { return !!s && !s.tut && !!T(s, 'gifts'); };
  // The 3 gifts offered at the start of this floor (ids), or [] for none.
  D.giftDraw = function (s) {
    if (!D.giftsOn(s) || D.GIFT_FLOORS.indexOf(s.floor) < 0) return [];
    var r = stream(mix(s.seed, 18, s.floor)), out = [];
    var ok = function (id) { var g = D.GIFTS[id]; return out.indexOf(id) < 0 && !G(s, id) && !(g.key && P(s, g.key)) && !(g.floors && g.floors.indexOf(s.floor) < 0) && !(id === 'thin' && !thinNotch(s)) && !(id === 'bloom' && !bloomOk(s)) && !(s.cls === 'magician' && id === 'load') && !(noGain(s) && (id === 'load' || (id === 'steady' && L(s) >= 5))) && !(P(s, 'noHerb') && id === 'pouch'); };   // v1.85.0 Packrat: no Spare Pouch   // Sentry Oath: no gift that is a die   // v1.70.0: Laden Pack's die is no use to the Magician
    var pick = function (kinds) {
      var a = D.GIFT_IDS.filter(function (id) { return kinds.indexOf(D.GIFTS[id].kind) >= 0 && ok(id); });
      var x = r();
      if (a.length) out.push(a[Math.floor(x * a.length)]);
    };
    pick(['safe']); pick(['strong']); pick(['safe', 'odd']);
    return out;
  };
  // Thin Pack: the notch it cuts into the starting weapon (the first plain notch that fits, in D.NOTCH_IDS order), or
  // null: none (notches off, none left, no locked weapon, a notch on it already, or 6 cards: no drop screen here).
  // shortcut: offered only at 5 cards or fewer, so it never needs a drop; a drop pick would let 6-card runs see it.
  function thinNotch(s) {
    if (!D.notchOn(s) || !D.notchLeft(s) || !D.locked(s, 0) || s.gear[0].n || s.gear.length > 5) return null;
    for (var i = 0; i < D.NOTCH_IDS.length; i++) if (!D.notchWhy(s, 0, D.NOTCH_IDS[i])) return D.NOTCH_IDS[i];
    return null;
  }
  D.thinNotch = thinNotch;
  // v1.268.4 Slow Bloom: only for a locked weapon at - or plain (at + or ++ the boss's steps are ones XP pays anyway).
  function bloomOk(s) { return D.locked(s, 0) && !s.gear[0].up; }
  D.bloomOk = bloomOk;
  // v1.268.4 Slow Bloom at the boss: n steps past ++ (or past the top). The first is a free notch on the weapon (the first
  // plain notch that fits, in D.NOTCH_IDS order; counts toward D.NOTCH_MAX); a step no notch can take is D.NOTCH_GOLD gold
  // (a camp notch's price). Returns { notch, gold }.
  D.bloomOver = function (s, n) {
    var g = s.gear[0], out = { notch: null, gold: 0 };
    for (var k = 0; k < n; k++) {
      var id = null;
      if (!out.notch && D.notchOn(s) && D.notchLeft(s) && !g.n) for (var i = 0; i < D.NOTCH_IDS.length && !id; i++) if (!D.notchWhy(s, 0, D.NOTCH_IDS[i])) id = D.NOTCH_IDS[i];
      if (id) { g.n = id; s.notchN = (s.notchN || 0) + 1; out.notch = id; } else { out.gold += D.NOTCH_GOLD; s.gold += D.NOTCH_GOLD; }
    }
    return out;
  };
  // Cards you can carry (v1.63.0 Thin Pack: 5).
  D.maxGear = function (s) { return G(s, 'thin') ? 5 : D.MAX_GEAR; };
  // Take gift i of the offer (s.giftOffer). Then the floor's map.
  D.takeGift = function (s, i) {
    if (s.phase !== 'gift' || !s.giftOffer || !s.giftOffer[i]) return false;
    var id = s.giftOffer[i];
    s.gifts = s.gifts || [];
    if (id === 'thin' && !thinNotch(s)) return false;
    if (id === 'bloom' && !bloomOk(s)) return false;
    s.gifts.push(id);
    if (id === 'cloak') { s.maxHp += D.GIFT_HP; heal(s, D.GIFT_HP); }
    else if (id === 'pouch') s.herbs = D.herbLeft(s) + 1;
    else if (id === 'keys') s.keys += 2;
    else if (id === 'edge') { s.maxHp = Math.max(1, s.maxHp - D.GIFT_EDGE_HP); s.hp = Math.min(s.hp, s.maxHp); }
    else if (id === 'load') D.addDie(s, 6);
    else if (id === 'road') s.roadFloor = s.floor;
    else if (id === 'thin') { var tn = thinNotch(s); if (tn) { s.gear[0].n = tn; s.notchN = (s.notchN || 0) + 1; s.thinCut = tn; } }
    else if (id === 'fog') { s.keys += 1; s.fogFloor = s.floor; s.freeChest = s.floor; }
    else if (id === 'bloom') {
      var g = D.locked(s, 0) ? s.gear[0] : null;
      if (g) g.dn = true;   // bloomOk: plain -> -, and - stays -
      s.bloom = 1;
    }
    s.giftOffer = null;
    s.phase = 'map';
    return true;
  };
  // Fog Path: is room n hidden now (this floor, not the boss, not next to you, not walked)?
  D.fogHid = function (s, n) {
    if (s.fogFloor !== s.floor) return false;
    var m = D.mapOf(s);
    if (n === m.boss || n === s.at || s.path[s.floor - 1].indexOf(n) >= 0) return false;
    return (s.at < 0 ? [0] : D.next(m, s.at)).indexOf(n) < 0;
  };
  // Flip Coin: one unused die turns over (sides + 1 minus it), then the coin rests D.FLIP_REST turns (v1.69.0; was once a
  // turn: every turn's best die was too strong). '' or why die d cannot.
  D.FLIP_REST = 1;
  D.cantFlip = function (s, d) {
    var f = s.fight, x = f && f.dice[d];
    if (!f || s.phase !== 'fight' || !G(s, 'flip')) return 'You have no Flip Coin.';
    if (f.flipT === f.turn) return 'Flip Coin: used this turn.';
    if (f.flipT != null && f.turn - f.flipT <= D.FLIP_REST) return 'Flip Coin rests this turn. It is back next turn.';
    if (!x) return 'No such die.';
    if (x.on >= 0) return 'That die is used.';
    if (x.stuck) return 'That die is ' + D.STUCK[x.stuck] + ' this turn.';
    if (dieSides(s, x) + 1 - x.v === x.v) return 'That die reads the same turned over.';
    return '';
  };
  D.flip = function (s, d) {
    if (D.cantFlip(s, d)) return false;
    var f = s.fight, x = f.dice[d];
    x.v = dieSides(s, x) + 1 - x.v;
    if (x.v0 != null) x.v0 = x.v;
    x.flip = true;
    f.flipT = f.turn;
    return true;
  };
  // Bold Detour: the artifact an elite gives (stream 19, seed + floor + room), or null (no slot, none left).
  // From the run's own artifact draw (class, rules), never one you hold or one that does nothing for you.
  function roadArt(s) {
    if (s.arts.length >= D.MAX_ARTS) return null;
    var arch = s.cls === 'archer', mage = s.cls === 'mage', grd = s.cls === 'guardian', dru = s.cls === 'druid', r3 = (s.rules || 1) >= 3;
    var mgc = s.cls === 'magician' && !arms(s);
    var pool = (mgc ? D.KART_IDS3 : dru ? D.DART_IDS3 : grd ? D.GART_IDS3 : mage ? (r3 ? D.MART_IDS3 : D.MART_IDS) : r3 ? (arch ? D.AART_IDS3 : D.ART_IDS3) : D.ART_IDS).filter(function (id) {
      return !D.artDud(s, id);
    });
    return pool.length ? pool[Math.floor(stream(mix(s.seed, 19, s.floor, s.at))() * pool.length)] : null;
  }
  D._roadArt = roadArt;   // v1.69.0: for tests
  // The run's gifts for the info lists: [{ id, g, up, down }].
  D.giftList = function (s) { return (s.gifts || []).filter(function (id) { return !!D.GIFTS[id]; }).map(function (id) { var g = D.GIFTS[id]; return { id: id, g: g, up: D.giftUp(s, id), down: g.down }; }); };

  // ---- rewards ----
  // Offers come from the seed and the room, never from what you carry: a gear you already
  // have shows as its upgrade (or, when upgraded, as +5 health), so everyone on a code sees
  // the same three picks in the same room.
  function offer(s, kind) {
    var r = stream(mix(s.seed, 3, s.floor, s.at)), out = [];
    var arch = s.cls === 'archer', mage = s.cls === 'mage', grd = s.cls === 'guardian', dru = s.cls === 'druid', rare = kind === 'elite' || kind === 'chest';
    var mgc = s.cls === 'magician' && !arms(s), am = arms(s);
    var pool = (mgc || am ? (rare ? D.KRARE : D.KPOOL) : arch ? (rare ? D.ARARE : D.APOOL) : mage ? (rare ? D.MRARE : D.MPOOL) : grd ? (rare ? D.GRARE : D.GPOOL) : dru ? (rare ? D.DRARE : D.DPOOL) : kind === 'elite' ? D.RARE : D.warPool(s)).slice();   // v1.71.0 D.warPool: the Fire Sword's burn cards
    var r3 = (s.rules || 1) >= 3;
    // v1.95.0 rules 3 only (rules 1-2 codes draw as before): Shake Off joins each common pool, Slip Free each rare one (the
    // Warrior: its elites' D.RARE). Not in the pool's draw: each gear pick, on its own stream (25), is the new card one time
    // in (the pool + 1), as if it were in the pool, so every other pick stays the code's own. The Magician (hands, Temper): none.
    var fresh = r3 && !mgc && !am ? ((arch || mage || grd || dru) ? (rare ? D.FRESH.rare : D.FRESH.common) : kind === 'elite' ? D.FRESH.rare : D.FRESH.common) : null, fr = fresh ? stream(mix(s.seed, 25, s.floor, s.at)) : null, fresh0 = pool.length;
    var apool = (mgc ? D.KART_IDS3 : dru ? D.DART_IDS3 : grd ? D.GART_IDS3 : mage ? (r3 ? D.MART_IDS3 : D.MART_IDS) : r3 ? (arch ? D.AART_IDS3 : D.ART_IDS3) : D.ART_IDS).slice();
    function gear() { var i = Math.floor(r() * pool.length), id = pool.splice(i, 1)[0]; if (fresh && fr() * (fresh0 + 1) < 1) { id = fresh; fresh = null; } return id; }
    if (L(s) >= 2) apool.push('lancet');   // foe dice: the Lancet, last in level 2+ draws
    if (r3) apool.push('loose');   // v1.95.0 the Loose Knot
    function art() { var i = Math.floor(r() * apool.length); return { t: 'art', id: apool.splice(i, 1)[0] }; }
    if (kind === 'boss') out = [art(), { t: 'die' }, { t: 'heart' }];
    // v1.62.0: rules 3, the elite's 3rd pick is 'Notch a card' (was +1 re-roll; no draw, so the others stay). Level 3+ cuts
    // it with the re-roll it replaced (2 picks): there notches come from camps (the Notch Knife) only.
    else if (kind === 'elite') out = [{ t: 'gear', id: gear(), up: true }, art(), D.notchOn(s) && D.notchLeft(s) ? { t: 'notch' } : { t: 'reroll' }];
    // v1.33.0: a Small Die (+1 d4) is the 3rd pick of some fights and chests (D.SMALL_ODDS); the boss's die is a d6 (Big Die).
    else if (kind === 'chest') { var y = r(); out = [{ t: 'gear', id: gear() }, art(), { t: y < 1 - D.SMALL_ODDS.chest ? (y < 0.4 ? 'heart' : 'meal') : 'die4' }]; }
    else { var x = r(); out = [{ t: 'gear', id: gear() }, { t: 'gear', id: gear() }, { t: x < 0.3 ? 'heart' : x < 0.55 ? 'meal' : x < 1 - D.SMALL_ODDS.fight ? 'reroll' : 'die4' }]; }
    // v1.25.0 level 3+: the first 2 of the 3 the seed makes (same draws, same order).
    if (L(s) >= 3) out = out.slice(0, D.REWARD_PICKS);
    // v1.29.0 tree. Second Look: a battle reward shows more gear, drawn after all the code's own draws (so those
    // stay the same). A class artifact call (Drum Call...): its own stream (12) may add the class artifact as a pick.
    if ((T(s, 'cards') || W(s, 'uCards')) && (kind === 'fight' || kind === 'elite')) for (var xc = 0; xc < T(s, 'cards') + W(s, 'uCards') && pool.length; xc++) out.push({ t: 'gear', id: gear(), up: kind === 'elite', more: true });
    var cart = am ? null : D.CLASS_ART[s.cls];
    if (T(s, 'art') && cart && kind !== 'fight' && (s.rules || 1) >= 2 && !has(s, cart) && s.arts.length < D.MAX_ARTS &&
      !out.some(function (o) { return o.t === 'art' && o.id === cart; }) && stream(mix(s.seed, 12, s.floor, s.at))() < D.TREE_ART_ODDS) out.push({ t: 'art', id: cart, more: true });
    function shape(o) {
      // v1.94.0 the Armsmaster: a gear pick or a die is a Temper (a rare gear pick: 2 steps); a re-roll, a dud or a
      // form-less Temper (all at ++) is +5 health.
      if (am && (o.t === 'gear' || o.t === 'die' || o.t === 'die4')) return temperCan(s).length ? { t: 'temper', n: o.up ? 2 : 1, more: o.more } : { t: 'heart' };
      if (am && o.t === 'reroll') return { t: 'heart' };
      if (am && o.t === 'art') return s.arts.length >= D.MAX_ARTS || D.artDud(s, o.id) ? { t: 'heart' } : o;
      // v1.35.0: Herbs is a potion now. Its old card draw (same draws, same order) is Herbs+ (3 uses a floor), or +5 health once you have it.
      if (o.t === 'gear' && o.id === 'herbs') return s.herbUp || P(s, 'noHerb') ? { t: 'heart' } : { t: 'herbsup' };   // v1.85.0 Packrat: +5 max health
      // v1.77.0 a belt item's card draw (same draws): the item, then its + (a 2nd pick), then +5 health.
      if (o.t === 'gear' && CARDS[o.id] && CARDS[o.id].item) { var bi = D.beltOf(s, o.id); return !bi ? { t: 'item', id: o.id, up: !!o.up, more: o.more } : bi.up ? { t: 'heart' } : { t: 'itemup', id: o.id }; }
      if (o.t === 'reroll') return s.rerolls >= D.MAX_REROLLS || L(s) >= 3 ? { t: 'heart' } : o;
      if ((o.t === 'die' || o.t === 'die4') && mgc) return s.arts.length >= D.MAX_ARTS ? { t: 'heart' } : !has(s, 'chip') ? { t: 'art', id: 'chip' } : !has(s, 'encore') ? { t: 'art', id: 'encore' } : { t: 'heart' };   // v1.70.0: always 10 dice; v1.82.0 then Encore
      if (o.t === 'die' || o.t === 'die4') return s.dice >= D.MAX_DICE ? { t: 'heart' } : o;   // v1.33.0: at the dice cap
      if (o.t === 'art') {
        if (s.arts.length >= D.MAX_ARTS) return { t: 'heart' };
        var dud = D.artDud(s, o.id), ca = D.CLASS_ART[s.cls];   // v1.69.0: one rule (was a list here and in roadArt)
        if (dud && ca && (s.rules || 1) >= 2 && !has(s, ca)) return { t: 'art', id: ca };   // v1.25.0 class artifact
        if (dud && mgc && !has(s, 'encore')) return { t: 'art', id: 'encore' };   // v1.82.0 the Magician's 2nd rare one: after Worn Chip
        return dud ? { t: 'heart' } : o;
      }
      if (o.t !== 'gear') return o;
      // v1.70.0 the Magician: a gear pick hones a hand (rare: twice); a hand at ++ shows as +5 health.
      if (mgc) { var hl = D.honeLv(s, o.id); return hl >= D.HONE_MAX ? { t: 'heart' } : { t: 'hone', id: o.id, n: Math.min(o.up ? 2 : 1, D.HONE_MAX - hl), more: o.more }; }
      var have = indexOfGear(s, o.id);
      if (have < 0) return o;
      return s.gear[have].up || CARDS[o.id].quest ? { t: 'heart' } : { t: 'up', id: o.id };   // v1.39.0: a quest item has no +
    }
    var res = out.map(shape).map(function (o, i, all) {   // v1.153.0 the map step can turn two picks into one artifact (a dud -> the class one, a die -> Worn Chip): the 2nd is +5 health, or gone when it was the tree's extra pick (review bug 2)
      return o.t === 'art' && all.slice(0, i).some(function (p) { return p.t === 'art' && p.id === o.id; }) ? (o.more ? null : { t: 'heart' }) : o;
    }).filter(Boolean);
    // it_7f2fd122: a 2nd +5 health in one pick (gear you hold at +, a full dice or artifact slot...) is a card from the
    // pool's rest instead (its own stream, 28, after all the code's draws, so the first picks stay the same): one you
    // do not hold, not on show (the Magician: a hand to hone). None left: it stays +5 health.
    var tr = null;
    for (var h = 0, seen = false; h < res.length; h++) {
      if (res[h].t !== 'heart') continue;
      if (!seen) { seen = true; continue; }
      tr = tr || stream(mix(s.seed, 28, s.floor, s.at));
      for (var alt = null; pool.length && !alt;) {
        var x = shape({ t: 'gear', id: pool.splice(Math.floor(tr() * pool.length), 1)[0] });
        if (x.t !== 'heart' && !res.some(function (p) { return p.t === x.t && p.id === x.id; })) alt = x;
      }
      if (alt) res[h] = alt;
    }
    return res;
  }
  D._offer = offer;
  D.FRESH = { common: 'shake', rare: 'slip' };   // v1.95.0 the rules 3 offers' own cards (offer(); the Library's pools)
  D.TREE_ART_ODDS = 0.4;
  D.SMALL_ODDS = { fight: 0.2, chest: 0.2 };   // v1.33.0: the share of fight / chest 3rd picks that are a Small Die
  D.THREAT_PTS = { hp: 1, hit: 2, eblock: 1, boss: 2, camp: 1, gold: 1, weak: 2, guard: 1, trait: 2, crown: 1, fdice: 2 };   // v1.41.0 Bitter Crown   // points a rank (= DiceMeta.THREATS)   // v1.29.0: a boss, elite or chest offer with the class artifact call (= DiceMeta.ART_ODDS)   // tests: the offers a room kind makes now
  // Camp: sleep (heal) OR upgrade one card for gold. Not both.
  function restOffer(s) {
    var out = [{ t: 'rest', n: restHeal(s) }];
    if (arms(s)) {   // v1.94.0 the Armsmaster: Temper a form for gold (you pick the form)
      if (temperCan(s).length) out.push({ t: 'temper', n: 1, cost: D.upCost(s) });
      if (s.gold < D.upCost(s) || out.length < 2) out.push({ t: 'train', n: D.TRAIN_HP });
      return out;
    }
    if (s.cls === 'magician') {   // v1.70.0: hone a hand for gold (two hands, seeded), not a card upgrade
      var kr = stream(mix(s.seed, 4, s.floor, s.at)), kc = honeCan(s), kcost = D.upCost(s);
      while (kc.length && out.length < 3) out.push({ t: 'hone', id: kc.splice(Math.floor(kr() * kc.length), 1)[0], n: 1, cost: kcost });
      if (s.gold < kcost || out.length < 2) out.push({ t: 'train', n: D.TRAIN_HP });
      return out;
    }
    // Two of your cards that are not upgraded yet, picked by the seed in card order.
    // v1.25.0: the locked weapon is never offered (bosses upgrade it). It stays in the draw, as it was
    // in v1.24 before you upgrade it, so the draws are the same; a draw that picks it is skipped and the
    // next draw is shown instead (or Train, with none left). Only those camps change for a v1.24 code.
    var r = stream(mix(s.seed, 4, s.floor, s.at)), can = [], lock = D.locked(s, 0) ? s.gear[0].id : null, cost = D.upCost(s);
    s.gear.forEach(function (g, i) { if ((!g.up || (lock && i === 0)) && !CARDS[g.id].quest) can.push(g.id); });   // v1.39.0: no quest items (no +)
    while (can.length && out.length < 3) {
      var pk = can.splice(Math.floor(r() * can.length), 1)[0];
      if (pk !== lock) out.push({ t: 'up', id: pk, cost: cost });
    }
    // v1.19.2: no upgrade you can pay for? Train is the other real choice (after the
    // seeded picks, so the upgrades a code shows stay the same).
    if (s.gold < cost || out.length < 2) out.push({ t: 'train', n: D.TRAIN_HP });
    // v1.62.0 the Notch Knife (hero tree): a notch for gold, after all the seeded picks.
    if (T(s, 'notch') && D.notchOn(s) && D.notchLeft(s)) out.push({ t: 'notch', cost: D.notchCost(s) });
    return out;
  }
  // v1.29.0: a camp upgrade's cost (Haggle: 10% less, round off).
  D._restOffer = restOffer;   // tests
  D.upCost = function (s) { return Math.round(D.UP_COST * (1 - T(s, 'shop'))); };
  D.TRAIN_HP = 3;
  D.CAMP_HEAL = [0.4, 0.2];   // camp sleep: this share of max health (level 2+: the second). v1.31.0: 0.4 -> 0.35; v1.35.0: 0.35 -> 0.4
  D.MEAL = 8;                  // Hot meal (a reward pick) heals this. v1.35.0: 10 -> 8
  D.CAMP_KIT = 6;              // Camp Kit (artifact): camp sleep heals this more. v1.35.0: 10 -> 6
  // v1.29.0: Cold Camps (threat) a quarter less, Warm Fire (tree) +3.
  function restHeal(s) {
    var h = Math.ceil(s.maxHp * D.CAMP_HEAL[L(s) >= 2 ? 1 : 0]);
    if (X(s, 'camp')) h = Math.ceil(h * (1 - X(s, 'camp')));
    if (P(s, 'camp')) h = Math.ceil(h * (1 - P(s, 'camp')));   // v1.33.0 Coin Hunger: half
    if (G(s, 'blood')) h = Math.floor(h / 2);   // v1.63.0 Grim Purse: half (round down)
    return h + (has(s, 'campkit') ? D.CAMP_KIT : 0) + T(s, 'camp');
  }
  // '' or why offer i cannot be taken (an upgrade you cannot pay for).
  D.cantTake = function (s, i) {
    var o = s.offer && s.offer[i];
    if (o && o.cost && s.gold < o.cost) return 'Needs ' + o.cost + ' gold. You have ' + s.gold + '. Win battles for gold.';
    if (o && noGain(s) && (o.t === 'die' || o.t === 'die4' || (o.t === 'art' && (o.id === 'pebble' || o.id === 'early')))) return noGainWhy(s);
    return '';
  };
  function indexOfGear(s, id) {
    for (var i = 0; i < s.gear.length; i++) if (s.gear[i].id === id) return i;
    return -1;
  }
  // What the small box on a card says (v1.26.0): the dice it takes, or a spell's mana cost (out of a fight).
  D.costText = function (g) {
    var c = cardOf(g);
    if (c.spell) return c.full ? 'full mana' : c.all ? 'all mana' : c.half ? 'half' : D.wideCost(c, c.cost) + ' mana';   // it_7f2fd122: the Wide cut too
    if (c.duo) return D.duoText(c.duo);   // v1.33.0 two-dice cards
    return D.needText(c.need);
  };
  // s (optional): the run, for card text that differs by rules (Herbs under rules 1).
  D.offerText = function (o, s) {
    // v1.153.0 a two-dice card's text already says what it takes ('Any 2 dice: ...'): no 'any 2: ' before it (review bug 4).
    if (o.t === 'gear') { var g = { id: o.id, up: !!o.up }; return { kind: o.up ? 'Rare gear' : CARDS[o.id].spell ? 'New spell' : 'New gear', name: cardOf(g).name, text: (cardOf(g).duo ? '' : D.costText(g) + ': ') + D.cardText(g, null, s) + '.', icon: CARDS[o.id].icon }; }
    if (o.t === 'up') {
      // v1.268.6 the whole rule of the card with its +, after what changed ('Takes 1–4 now, not just 1–3: Block that
      // much.'), never only the change. The held card (its notch, its tree) when you have it.
      var c = CARDS[o.id], g0 = s && s.gear ? s.gear.filter(function (x) { return x.id === o.id; })[0] : null;
      g0 = g0 || { id: o.id };
      var g1 = { id: o.id, up: true, n: g0.n }, a = cardOf(g0, s), b = cardOf(g1, s), t, w = D.fullText(g1, s);
      if (a.spell && a.cost !== b.cost) t = 'Costs ' + b.cost + ' mana now, not ' + a.cost + ': ' + w;
      else if (JSON.stringify(a.need) !== JSON.stringify(b.need)) t = 'Takes ' + D.needText(b.need) + ' now, not just ' + D.needText(a.need) + ': ' + w;
      else t = (b.duo || b.spell ? '' : D.costText(g1) + ': ') + w;
      t += '.';
      return { kind: o.cost ? 'Upgrade \u00b7 ' + o.cost + ' gold' : 'Upgrade', name: c.name + '+', text: t, icon: c.icon };
    }
    if (o.t === 'temper') return { kind: o.cost ? 'Temper \u00b7 ' + o.cost + ' gold' : o.n === 2 ? 'Rare temper' : 'Temper', name: 'Temper a form' + (o.n === 2 ? ' twice' : ''), text: 'Pick a form: its + (then ++); each grows its own thing.', icon: 'up' };   // v1.137.0: was the old +3 a step (v1.134.0 missed it)   // v1.94.0
    if (o.t === 'hone') {
      var hl0 = s ? D.honeLv(s, o.id) : 0, hl1 = Math.min(D.HONE_MAX, hl0 + (o.n || 1));
      return { kind: o.cost ? 'Hone \u00b7 ' + o.cost + ' gold' : o.n === 2 ? 'Rare hone' : 'Hone a hand', name: D.HAND_NAME[o.id] + (hl1 === 2 ? '++' : '+'), text: D.HAND_NAME[o.id] + ' deals ' + (hl1 * D.HONE[o.id]) + ' more' + (hl0 ? ' (now ' + (hl0 * D.HONE[o.id]) + ')' : '') + '.', icon: 'hands' };
    }
    if (o.t === 'art') return { kind: 'Artifact', name: ARTS[o.id].name, text: ARTS[o.id].text + ' No gear slot.', icon: 'art-' + o.id };
    if (o.t === 'notch') return { kind: o.cost ? 'Notch \u00b7 ' + o.cost + ' gold' : 'Notch', name: 'Notch a card', text: 'Cut a lasting notch into one card: pick from ' + (o.cost ? '2' : '3 (one twisted: 2 upsides, 1 downside)') + '. ' + (s ? D.notchLeft(s) : D.NOTCH_MAX) + ' of ' + D.NOTCH_MAX + ' left this run.', icon: 'notch' };
    if (o.t === 'reroll') return { kind: 'Dice', name: '+1 re-roll', text: 'One more re-roll in every fight.', icon: 'reroll' };
    if (o.t === 'heart') return { kind: 'Body', name: '+5 health', text: 'Max health up by 5, and heal 5.', icon: 'heart' };
    if (o.t === 'meal') return { kind: 'Body', name: 'Hot meal', text: 'Heal ' + D.MEAL + '.', icon: 'heart' };
    if (o.t === 'item') { var ig = { id: o.id, up: !!o.up }; return { kind: o.up ? 'Rare belt item' : 'Belt item', name: cardOf(ig).name, text: 'Once a fight, tap it: ' + D.cardText(ig, null, s) + '. No gear slot, no die.', icon: CARDS[o.id].icon }; }   // v1.77.0
    if (o.t === 'itemup') return { kind: 'Upgrade', name: CARDS[o.id].name + '+', text: D.cardText({ id: o.id, up: true }) + '.', icon: CARDS[o.id].icon };
    if (o.t === 'herbsup') return { kind: 'Potion', name: 'Herbs+', text: 'Herbs: ' + D.HERB.up + ' uses a floor, not ' + D.HERB.uses + '. One more now.', icon: 'leaf' };
    if (o.t === 'die') return { kind: 'Dice', name: 'Big Die', text: 'Roll one more d6 (1\u20136) each turn.', icon: 'dice' };
    if (o.t === 'die4') return { kind: 'Dice', name: 'Small Die', text: 'Roll one more d4 (1\u20134) each turn.', icon: 'die4' };
    if (o.t === 'rest') return { kind: 'Rest', name: 'Sleep', text: 'Heal ' + o.n + '. No upgrade.', icon: 'fire' };
    if (o.t === 'train') return { kind: 'Train', name: 'Train', text: 'Max health up by ' + o.n + ', and heal ' + o.n + '. Free.', icon: 'heart' };
    return { kind: '', name: '?', text: '', icon: 'dice' };
  };
  // Needs a card dropped first? (a 7th card)
  D.needsDrop = function (s, i) {
    var o = s.offer && s.offer[i];
    return !!o && o.t === 'gear' && s.gear.length >= D.maxGear(s);
  };
  // v1.39.0 (#11): skipping a reward or an open chest gives D.PASS_GOLD (not a camp, not a locked chest).
  D.passGold = function (s) { return s.phase === 'reward' || (s.phase === 'chest' && !s.locked) ? D.PASS_GOLD : 0; };
  // Take offer i (drop = gear index to give up when full; skip i = -1). Leaves the room.
  D.take = function (s, i, drop) {
    if (['reward', 'chest', 'rest'].indexOf(s.phase) < 0) return false;
    var o = i >= 0 ? s.offer[i] : null;
    if (i >= 0 && !o) return false;
    if (o) {
      if (D.cantTake(s, i)) return false;
      if (o.t === 'notch') return startNotch(s, o);   // v1.62.0
      if (o.t === 'temper') { if (!temperCan(s).length) return false; s.tOffer = { n: o.n || 1, cost: o.cost || 0, from: s.phase }; s.phase = 'temper'; return true; }   // v1.94.0
      // v1.38.0 challenges: an extra die (Heavy Dice), gold paid at a camp (Paid Rolls), a camp sleep (Glass Heart).
      if (s.ach) {
        if (o.t === 'die' || o.t === 'die4' || (o.t === 'art' && (o.id === 'pebble' || o.id === 'early'))) s.ach.die = 1;
        if (o.cost) s.ach.buy = 1;
        if (o.t === 'rest') s.ach.sleep = 1;
      }
      if (o.t === 'gear') {
        if (s.gear.length >= D.maxGear(s)) {
          if (!(drop >= 0 && drop < s.gear.length) || D.locked(s, drop)) return false;   // never the locked weapon
          s.order = D.gearOrder(s).filter(function (k) { return k !== drop; }).map(function (k) { return k > drop ? k - 1 : k; });
          s.gear.splice(drop, 1);
        }
        s.gear.push({ id: o.id, up: !!o.up });
        s.order = D.gearOrder(s);   // the new card goes last
        D.questCheck(s);   // v1.39.0: a quest item dropped fails its quest; one taken starts it
      } else if (o.t === 'hone') { s.hone = s.hone || {}; s.hone[o.id] = Math.min(D.HONE_MAX, D.honeLv(s, o.id) + (o.n || 1)); if (o.cost) s.gold -= o.cost; }   // v1.70.0
      else if (o.t === 'up') { var k = indexOfGear(s, o.id); if (k >= 0) s.gear[k].up = true; if (o.cost) s.gold -= o.cost; }
      else if (o.t === 'reroll') s.rerolls = Math.min(D.MAX_REROLLS, s.rerolls + 1);
      else if (o.t === 'art') { if (s.arts.length >= D.MAX_ARTS) return false; s.arts.push(o.id); if (o.id === 'keyring') s.keys += 2; if (o.id === 'pebble') D.addDie(s, 4); }
      else if (o.t === 'heart') { s.maxHp += 5; heal(s, 5); }
      else if (o.t === 'meal') heal(s, D.MEAL);
      else if (o.t === 'herbsup') { if (!s.herbUp) s.herbs = D.herbLeft(s) + 1; s.herbUp = true; }
      else if (o.t === 'item') { s.belt = s.belt || []; var bo = D.beltOf(s, o.id); if (bo) bo.up = bo.up || !!o.up; else s.belt.push({ id: o.id, up: !!o.up }); }   // v1.77.0
      else if (o.t === 'itemup') { var bu = D.beltOf(s, o.id); if (bu) bu.up = true; }
      else if (o.t === 'die') D.addDie(s, 6);
      else if (o.t === 'die4') D.addDie(s, 4);
      else if (o.t === 'rest') heal(s, o.n);
      else if (o.t === 'train') { s.maxHp += o.n; heal(s, o.n); }
      if (s.gc) { s.offer = goldOffer(s); return true; }   // the Gold Camp: buy again, or Walk on
    }
    else if (D.passGold(s) && !s.gc) s.gold += D.PASS_GOLD;   // v1.39.0 (#11): 'Take 5 gold instead'
    leaveRoom(s);
    return true;
  };
  // v1.62.0: a notch pick opens the notch screen (phase 'notch'); the room is left when a notch is cut (D.cutNotch).
  function startNotch(s, o) {
    if (!D.notchLeft(s)) return false;
    s.nOffer = { list: D.notchDraw(s, o.cost ? 'rest' : s.won && s.won.kind === 'elite' ? 'elite' : s.phase), from: s.phase, cost: o.cost || 0 };
    s.phase = 'notch';
    return true;
  }
  function leaveRoom(s) {
    if (s.phase !== 'reward') { s.rooms++; s.other++; s.cleared[s.floor - 1].push(s.at); }
    s.offer = null;
    s.won = null;
    s.locked = false;
    s.gc = false;
    if (s.at === D.mapOf(s).boss) nextFloor(s);
    else s.phase = 'map';
  }
  // A new floor: the Herbs potion fills up (v1.35.0; the boss won already healed you, winFight).
  function nextFloor(s) {
    s.floor++;
    s.at = -1;
    s.path.push([]);
    s.cleared.push([]);
    s.herbs = D.herbMax(s);
    s.phase = 'map';
    // v1.63.0 Trail Gifts (Trail Luck box): floors 2 and 3 start with a pick of 3.
    var gd = D.giftDraw(s);
    if (gd.length) { s.phase = 'gift'; s.giftOffer = gd; }
  }

})(typeof window !== 'undefined' ? window : globalThis);
