// Pip Climb rules, part 9: damage and heal helpers, Herbs, the belt and the shop items. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = priv.CARDS, L = priv.L, P = priv.P, T = priv.T, cardOf = priv.cardOf, foeTake = priv.foeTake,
      has = priv.has, sigDone = priv.sigDone;
  function G() { return priv.G.apply(this, arguments); }   // in a later part
  function addBlock() { return priv.addBlock.apply(this, arguments); }   // in a later part
  function addGrove() { return priv.addGrove.apply(this, arguments); }   // in a later part
  function afterHits() { return priv.afterHits.apply(this, arguments); }   // in a later part
  function cutAny() { return priv.cutAny.apply(this, arguments); }   // in a later part
  function groveOpened() { return priv.groveOpened.apply(this, arguments); }   // in a later part
  function passiveBlock() { return priv.passiveBlock.apply(this, arguments); }   // in a later part
  function weakFoe() { return priv.weakFoe.apply(this, arguments); }   // in a later part
  function winFight() { return priv.winFight.apply(this, arguments); }   // in a later part
  function dmgFoe(f, n) {
    var b = Math.min(f.block, n);
    f.block -= b;
    foeTake(f, Math.min(f.hp, n - b));
    return n - b;
  }
  function heal(s, n) {
    var h = Math.min(n, s.maxHp - s.hp), f = s.fight; s.hp += h;
    if (h > 0 && f && s.cls === 'magician' && L(s) >= 2 && (f.healed = (f.healed || 0) + h) >= D.SIG_TASK.heal) sigDone(s, 'p-feral');   // v1.87.0 the Feral Oath task
    return h;
  }
  // Wolf Tooth (v1.35.0): heals once a turn at most (f.wolfT: the turn it last did).
  function wolfOk(s) { var f = s.fight; if (!has(s, 'wolf') || !f || f.wolfT === f.turn) return false; f.wolfT = f.turn; return true; }
  // ---- the Herbs potion (v1.35.0, issue #3) ----
  // v1.85.0 Packrat (pact, noHerb): no Herbs in the run at all (0 uses; a Herbs reward is +5 max health instead).
  D.herbMax = function (s) { return P(s, 'noHerb') ? 0 : (s.herbUp ? D.HERB.up : D.HERB.uses) + (G(s, 'pouch') ? 1 : 0); };   // v1.63.0 Spare Pouch
  D.herbLeft = function (s) { return P(s, 'noHerb') ? 0 : typeof s.herbs === 'number' ? s.herbs : D.herbMax(s); };
  D.herbHeal = function (s) { return D.HERB.heal + T(s, 'herb'); };   // v1.32.0 Herbal (Mage tree): +1
  // '' or why the potion cannot be used now (on the map or in your turn of a fight).
  D.cantHerb = function (s) {
    if (!s || s.tut || (s.fight && s.fight.fixed)) return 'No Herbs in the practice fight.';
    if (s.phase !== 'map' && s.phase !== 'fight') return 'Use Herbs on the map or in a fight.';
    if (P(s, 'noHerb')) return 'Packrat: no Herbs this run.';
    if (D.herbLeft(s) <= 0) return 'No Herbs left until the next floor.';
    if (s.hp >= s.maxHp) return 'You are at full health.';
    return '';
  };
  // Use one: returns the health healed (0: not now). In a fight, Hungry (a cut on your next heal) takes its part.
  D.useHerb = function (s) {
    if (D.cantHerb(s)) return 0;
    s.herbs = D.herbLeft(s) - 1;
    return heal(s, Math.max(0, D.herbHeal(s) - (s.phase === 'fight' ? cutAny(s.fight) : 0)));
  };
  // A save from before v1.35.0: a Herbs card leaves the gear and becomes the potion (Herbs+ if the card was +).
  // Not in a fight (dice and uses point at card places): that waits for the fight's end (winFight).
  // Only a save from before v1.35.0 (no s.herbs; s.herbConv: still to do after its fight).
  D.herbFix = function (s) {
    if (typeof s.herbs !== 'number') { s.herbs = D.herbMax(s); s.herbConv = true; }
    if (!s.herbConv || s.phase === 'fight') return s;
    delete s.herbConv;
    for (var i = s.gear.length - 1; i >= 0; i--) {
      if (s.gear[i].id !== 'herbs') continue;
      if (s.gear[i].up) { if (!s.herbUp) s.herbs++; s.herbUp = true; }
      s.order = D.gearOrder(s).filter(function (k) { return k !== i; }).map(function (k) { return k > i ? k - 1 : k; });
      s.gear.splice(i, 1);
    }
    s.herbs = Math.min(s.herbs, D.herbMax(s));
    return s;
  };
  // ---- v1.77.0 belt items (the user: Shift Step 'wasted a card slot badly') ----
  // Once-a-fight Druid cards that took any die are items on the belt now: no gear slot, no die, tap once a fight.
  // A reward's draw of the card offers the item (D.offer), a 2nd draw its + (Shift Step+: add 6), then +5 health.
  D.BELT = ['shiftstep', 'suddengrove'];
  D.beltOf = function (s, id) { var b = (s && s.belt) || []; for (var i = 0; i < b.length; i++) if (b[i].id === id) return b[i]; return null; };
  // ---- v1.85.0 the Pip shop (user): one-run items bought with Pips before a run (dice-meta.js M.kitAdd) ----
  // They ride on the belt ({ id, n: units, shop: true }) and work like the belt items, but each use spends a unit (no
  // once-a-fight rule); a used-up item leaves the belt. In a fight, on your turn. No item rolls a die (codes stay the same).
  // cost: Pips a unit. The numbers: D.SHOP_N.
  D.SHOP_N = { guard: 6, tonic: 6, flask: 5, smoke: 2, rr: 2, oil: 1 };
  D.SHOP = {
    sguard: { name: 'Guard Charm', icon: 'shield', cost: 10, text: 'Block ' + D.SHOP_N.guard + ' now (the Mage: ' + D.SHOP_N.guard + ' Aura).' },
    stonic: { name: 'Tonic', icon: 'heart', cost: 12, text: 'Heal ' + D.SHOP_N.tonic + '.' },
    soil: { name: 'Ember Oil', icon: 'fire', cost: 10, text: 'This turn, each attack you make also burns the foe ' + D.SHOP_N.oil + '.' },
    sslate: { name: 'Clean Slate', icon: 'up', cost: 8, text: 'Clear all your statuses now: Weak, Clumsy, Frozen and Mute.' },
    sflask: { name: 'Spark Flask', icon: 'spark', cost: 10, text: 'Deal ' + D.SHOP_N.flask + ' to the foe (its block soaks first).' },
    ssmoke: { name: 'Smoke Bomb', icon: 'smoke', cost: 8, text: 'The foe is Dazed ' + D.SHOP_N.smoke + '.' },
    scharm: { name: 'Lucky Charm', icon: 'reroll', cost: 10, text: D.SHOP_N.rr + ' more re-rolls this fight.' }
  };
  D.SHOP_IDS = Object.keys(D.SHOP);
  D.SHOP_MAX_N = 2;   // units of one item a run (the user: 2 types, 2 of each; Packrat: 3 types)
  D.isShop = function (id) { return D.SHOP.hasOwnProperty(id); };
  D.itemName = function (id) { return D.SHOP[id] ? D.SHOP[id].name : CARDS[id] ? CARDS[id].name : 'That'; };
  function shopWhy(s, f, id) {
    if (id === 'sslate' && !((f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0))) return 'You have no statuses.';
    if (id === 'stonic' && s.hp >= s.maxHp) return 'You are at full health.';
    if (id === 'soil' && f.oil === f.turn) return 'Ember Oil is on this turn already.';
    return '';
  }
  function shopUse(s, f, b, ev) {
    var id = b.id;
    b.n--; if (b.n <= 0) s.belt.splice(s.belt.indexOf(b), 1);
    if (s.ach) s.ach.items = (s.ach.items || 0) + 1;   // the Packrat challenge
    if (id === 'sguard') { var b0 = f.aura != null ? f.aura : f.pBlock; passiveBlock(s, f, D.SHOP_N.guard); ev.push(f.aura != null ? { k: 'aura', n: f.aura - b0, total: f.aura } : { k: 'block', n: f.pBlock - b0, total: f.pBlock }); }
    else if (id === 'stonic') ev.push({ k: 'heal', n: heal(s, D.SHOP_N.tonic) });
    else if (id === 'soil') f.oil = f.turn;
    else if (id === 'sslate') { var had = (f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0); f.weak = 0; f.clumsy = 0; f.freeze = 0; f.mute = 0; ev.push({ k: 'slate', n: had }); }
    else if (id === 'sflask') ev.push({ k: 'dmg', n: dmgFoe(f, D.SHOP_N.flask) });
    else if (id === 'ssmoke') weakFoe(f, D.SHOP_N.smoke, ev);
    else if (id === 'scharm') f.rrLeft = (f.rrLeft || 0) + D.SHOP_N.rr;
  }
  // '' or why item id cannot be used now.
  D.cantItem = function (s, id) {
    var b = D.beltOf(s, id), f = s && s.fight, nm = D.itemName(id);
    if (!b) return 'You have no ' + nm + '.';
    if (!f || s.phase !== 'fight') return nm + ' works in a fight.';
    if (b.shop) return f.fixed ? 'No shop items in the practice fight.' : shopWhy(s, f, id);
    if (f.bu && f.bu[id]) return nm + ': used this fight.';
    if (f.grove == null) return nm + ' needs the Grove.';
    if (f.owl) return 'The Grove is shut: you are the Owl for this fight.';
    var rl = D.restLeft(f);
    if (id === 'suddengrove' && rl) return nm + ' needs the Grove open (it rests ' + rl + (rl === 1 ? ' more turn).' : ' more turns).');
    return '';
  };
  // Use item id: { ok, ev } or { ok: false, msg }. The effect is the old card's (D.place), with no die.
  D.useItem = function (s, id) {
    var why = D.cantItem(s, id);
    if (why) return { ok: false, msg: why };
    var f = s.fight, b = D.beltOf(s, id), ev = [];
    if (b.shop) { shopUse(s, f, b, ev); afterHits(s, f, ev); if (f.hp <= 0) winFight(s, ev); return { ok: true, ev: ev }; }
    var cd = cardOf(b, s);
    f.bu = f.bu || {}; f.bu[id] = true;
    if (id === 'shiftstep') { if (D.resting(f)) { f.restTo = f.turn - 1; groveOpened(s, f, ev); } else addGrove(s, f, 4 + cd.add, ev); }
    else if (id === 'suddengrove') { addGrove(s, f, Math.max(1, D.groveNeed(s) - f.grove), ev); if (cd.add) ev.push({ k: 'block', n: addBlock(s, f, cd.add), total: f.pBlock }); }
    afterHits(s, f, ev);
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };
  // A save from before v1.77.0: a Shift Step / Sudden Grove card leaves the gear for the belt (its + kept; a notch
  // on it is lost). In a fight it waits for the fight's end, as herbFix. Also drops broken belt entries.
  D.beltFix = function (s) {
    s.belt = Array.isArray(s.belt) ? s.belt.filter(function (b, i, a) { return b && (D.BELT.indexOf(b.id) >= 0 || (D.isShop(b.id) && b.n > 0)) && a.findIndex(function (x) { return x && x.id === b.id; }) === i; }).map(function (b) { return D.isShop(b.id) ? { id: b.id, n: Math.min(D.SHOP_MAX_N, b.n | 0), shop: true } : { id: b.id, up: !!b.up }; }).filter(function (b) { return !b.shop || b.n > 0; }) : [];
    if (s.phase === 'fight' || !Array.isArray(s.gear)) return s;
    for (var i = s.gear.length - 1; i >= 0; i--) {
      var g = s.gear[i];
      if (!g || D.BELT.indexOf(g.id) < 0) continue;
      var b = D.beltOf(s, g.id);
      if (b) b.up = b.up || !!g.up; else s.belt.push({ id: g.id, up: !!g.up });
      s.order = D.gearOrder(s).filter(function (k) { return k !== i; }).map(function (k) { return k > i ? k - 1 : k; });
      s.gear.splice(i, 1);
      s.beltConv = (s.beltConv || 0) + 1;   // dice-ui says so once
    }
    return s;
  };

  priv.dmgFoe = dmgFoe; priv.heal = heal; priv.wolfOk = wolfOk;
})(typeof window !== 'undefined' ? window : globalThis);
