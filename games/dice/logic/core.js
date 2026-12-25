// Pip Climb: rules, run codes, maps, foes, gear, rewards, score, share text.
// Pure logic (no DOM), loaded by the page and by tests/logic-dice.test.js.
//
// Everything random comes from the run seed through mix(): the map, foes and reward
// offers of a floor, and every die roll. A roll is tied to (seed, floor, room, turn,
// die index), never to how many rolls came before it, so two people on the same code
// see the same dice in the same room and turn whatever they did elsewhere.
// NEVER change what an existing code produces: mix(), the tables below (append only)
// and the order of draws are part of every shared code.
// (v1.19.0 changed them once, before any code was shared: elites, keys, gold, re-rolls.)
//
// Part 1 of the rules (games/dice/logic/, in load order; see CODE-STRUCTURE.md): numbers, the seeded
// random mix, danger levels, weapons, classes and run codes. It makes D (window.Dice) and D._p.
(function (root) {
  'use strict';
  function has() { return priv.has.apply(this, arguments); }   // in a later part
  function pfx() { return priv.pfx.apply(this, arguments); }   // in a later part
  function sigDone() { return priv.sigDone.apply(this, arguments); }   // in a later part

  var D = {};
  D.FLOORS = 3;
  D.START_HP = 24;
  D.START_DICE = 4;
  D.MAX_DICE = 6;          // v1.33.0: dice a turn from the run (s.ds), the old cap kept (7 lifted full-tree wins); turn-only extras (Sling Stone, Early Die, Chain Roll) go on top
  D.MAX_GEAR = 6;
  D.SAVE_V = 4;           // v1.24.0: + s.order (gear order); a v2 save loads with the order it had. v1.33.0: 4 (s.ds, weapon-, s.pact); a v3 save keeps the old weapon levels
  D.MAX_REROLLS = 3;      // re-rolls a fight at most (a reward adds one; not at level 3)
  D.MAX_ARTS = 5;         // artifacts held (they take no gear slot)
  D.GOLD = { fight: 8, elite: 20, boss: 15 };   // v1.31.0: fight 10 -> 8, elite 25 -> 20
  D.UP_COST = 20;
  D.PASS_GOLD = 5;        // v1.39.0 (#11): 'Take 5 gold instead' on a reward or chest pick
  D.SPARE_MIN = 3;        // v1.39.0 (#8): with the Spare Die a re-rolled die is never below this
  D.TORCH_BURN = 3;       // v1.39.0: the Torch's burn (Hot Torch +1)
  D.FAN_HIT = 1;          // v1.39.0 Ember Fan (Fire Sword kit): each die deals this through block (+: a 5-6 deals 2)
  D.MASTERY = 1;          // v1.39.0 Bellows Mastery (quest artifact): a burn-adding attack deals this more on each hit
  D.LIT_BREAK = 2;        // v1.42.0 quest Kindle Steel: each use of a Lit weapon first breaks this much of the foe's block (was Burn 1)
  D.KINDLE_WINS = 9;      // v1.42.0 the Torch quest's battles (D.QUESTS[0].on.count); v1.48.0: 9 (was 12), the user's number; v1.86.0: XP
  // v1.86.0 XP (design offline-apps-design/research-xp, option A): each battle won gives XP; the weapon goes one step up
  // ('-' -> base -> + -> ++) at each mark in XP_AT. No boss door (D.GATE all 0). Quests count XP (the same numbers).
  // XP_EV: a ? event line that gives XP; XP_QUEST: one that moves your open quests on (D.questEvent).
  D.XP = { fight: 1, elite: 3, boss: 3 };
  D.XP_AT = [8, 17];
  D.XP_EV = 2;
  D.XP_QUEST = 2;
  D.WEDGE = 1;            // v1.41.0 Oak Wedge: foe guard this much less
  D.SHELL = 3;            // v1.41.0 Snail Shell: block kept for your next turn, at most
  D.DUAL_BLK = 1;         // v1.39.0 (#10): Dual Swords+ block on a 1-3 (was 2; the Heavy Hilt curse is gone)
  // v1.35.0 (issue #3): healing between battles. A boss won heals you to this share of max health, an elite won heals
  // this much ([level 0-2, level 3+]); the old new-floor heal (a third of what you lost) is gone. Normal fights heal
  // nothing (only the max health a battle won, D.WIN_HP). Herbs is a potion, not a card: HERB.uses a floor
  // (Herbs+: HERB.up), filled again at each new floor; a use heals HERB.heal (+1: the Mage's Herbal box).
  D.BOSS_HEAL = [1, 0.8];
  D.ELITE_HEAL = [10, 7];
  D.HERB = { uses: 2, up: 3, heal: 5 };
  D.WIN_HP = 1;           // max health up per battle won. v1.47.0: 1 (was 2): 6 rows mean about 3 more battles a run
  D.WIN_HEAL = 0;         // v1.35.0 (issue #3: "normal fights heal nothing"): was 2 (the max health added was healed too)
  // Foe health x HP_MUL and every hit + HIT_ADD, per floor (tuned with tools/dice-sim.js:
  // floor 1 ~95% cleared, runs won ~35%).
  D.HP_MUL = [1.15, 1.2, 1.3, 0.91];   // floor 4 (secret, foe dice round 2): the Drain Maw has 120 at level 0   // v1.47.0: floor 3 x1.3 (was 1.2)
  D.HIT_ADD = [1, 1, 2, 2];
  D.ELITE_HP = 1.5;       // an elite: x1.5 health, hits +2
  D.BOSS_HP = 1.1;        // v1.47.0: a boss has x1.1 health on top (6 rows: more battles, more rewards before it)
  D.ELITE_HIT = 2;
  D.L3_ELITE_HIT = 2;     // level 3 (v1.89.0; was level 4+): elites hit this much more
  D.PHASE2 = { hp: 1 / 4, rage: 1 };  // level 3 (v1.89.0; was level 5): a boss gets up once more
  D.CHAIN_AT = 5;                      // v1.65.0 Chain Arc (Storm Well tree): Arc hits three times from this Shock (was 4)
  D.MIRROR_REST = 2;                   // v1.198.0 2 (was 1: Oak Well empty L3 3 -> 1.5, empty L3 + all threats 0.5 -> 0; pip-l5). v1.67.0 Mirror: after it sends a hit back, it rests this many turns (L5 bosses' Raise made it a free kill)
  D.GBIG_AT = 12;                      // v1.48.0 Old Wounds (Guardian tree): a foe hit this big (before block) gives more Grudge
  D.FIRE_MAX = 5;           // the Fire Sword lifts burn to 5 at most (Torch burn can go on top)
  D.WYV_BURN_CUT = 3;       // v1.198.0 a Wyvern run's burn cap is 3 lower (2; Hot Scales 3; was 2 lower: full L3 + all threats 40.5 -> 27.5, pip-l5)
  // v1.26.0 tuning: burn the Fire Sword would add past the cap hits at once (D.place); rules 2+: after
  // burn ticks at the end of a turn it drops by D.BURN_FADE (D.endTurn); a thrown Long Sword is back
  // D.THROW_BACK turns later (thrown on turn t: usable again on turn t + 3).
  D.BURN_FADE = 1;
  D.THROW_BACK = 6;   // v1.86.0: 6 (XP made empty-tree L3 11%; 200 codes 3.5%, full L3 one path 94/89 -> 82/78.5). v1.48.0: 4 (was 3; empty-tree L3 with the Torch quest at 9); Quick Return -2 keeps the full tree at 2
  // v1.32.1 Quick Return (Long Sword tree): a throw turn is a leap, not a dodge: each foe hit still deals this share
  // (round up), and block does not help.
  D.LEAP_TAKE = 0.25;
  D.CORRODE_MAX = 5;        // Corrode stacks on a foe (Acid Bow, v1.23.0)
  D.CORRODE_FADE = 1;   // v1.132.0 (user agreed): Corrode drops this much at the end of each turn, after the foe's move (like Thorns); Trap's timed share drops first
  // Balance (v1.23.0, tools/dice-sim.js): a Dodge that waits for the next hit made the Archer win
  // 85-98% of runs. It covers only the foe's next move (false), and Dodge and Trap rest a few turns.
  D.DODGE_KEEP = false;     // true: a Dodge waits for the next hit, across moves
  D.COOL = { dodge: 3, trap: 3, split: 2, smoke: 3, taunt: 3, eight: 2 };   // v1.73.0 (#15) Dead Eight: every other turn   // used on turn t: ready again on turn t + n (per fight)
  D.AIM = 100;              // die.on for a die the Archer set aside (Aim); >= 0 reads as "not free"
  // v1.26.0 Mage: mana (a pool, kept between turns, 0 each fight) and Aura (the Mage's block:
  // kept between turns, 0 each fight). Shown names: 'Aura' is the design's Energy Shield.
  D.MANA_MAX = 15;          // = D.CLASSES mage skillMax (v1.29.0: the tree adds; a fight keeps its cap as f.manaCap)
  D.AURA_MAX = 12;          // Still Mind: 18
  D.AURA_CALM = 18;
  // v1.43.0 class quests (D.QUESTS): the battles each needs, and their rewards (D.WMODS knotted, kept, pride).
  D.CQ_WINS = { knotted: 18, kept: 8, pride: 12, ripe: 10 };   // v1.115.2: knotted 24 -> 18 (user; done by floor 2 in ~87% of full-tree runs)   // v1.86.0: XP, not battles; v1.92.0 Knotted Arrow 14 -> 24 (foe Weak 30%: a Weak 1 each turn)
  // v1.58.0 Druid (round 3 design, offline-apps-design/shapeshifter/round3.md). The Grove: up to GROVE_DICE dice a turn,
  // pips add up; at GROVE_NEED (Feral Oath: + P grove) you transform. Then it rests GROVE_REST turns (tree: less) and
  // opens empty. SEED_ADD: the Seed's pips (not on turn 1). ACORN_KEEP: Pocket Acorn's pips carried to the next fight.
  // D.BOOST: the boost a transform puts on each attack / block card [ '-', base ]: atk / blk add, x2: its hits twice,
  // burn, miss: the next foe hit misses (Dodge). The Owl: die (more a turn), rr (free re-rolls a turn), per (dice a card).
  D.GROVE_NEED = 12; D.GROVE_DICE = 2; D.GROVE_REST = 3; D.SEED_ADD = 4; D.ACORN_KEEP = 6; D.MOULT_BLK = 1; D.RAIN_HEAL = 2;
  D.FERAL_HEAL = 3; D.MEND_PIPS = 3; D.BURL_KEEP = 4; D.OT_DIE_MAX = 8;
  D.BOOST = {
    bear: [{ atk: 2, blk: 2 }, { atk: 3, blk: 4 }],   // v1.178.1 atk 5 -> 3 (map 4: full L3 95 -> 87, L5 max threats 37.5 -> 15.5; pip-bear-tune)
    wolf: [{ atk: 2 }, { x2: 1 }],
    wyvern: [{ burn: 1, blk: 1 }, { burn: 2, miss: 0.5 }],
    owl: [{ rr: 1 }, { die: 1, per: 1 }]
  };
  D.KNOT_WEAK = 1;          // Knotted Arrow (Trap quest): your first bow shot each turn also gives the foe Weak 1
  D.KEPT_AURA = 4;          // Kept Ward (Ward quest): each fight starts with Aura 4 (under the cap)
  D.PRIDE_GRUDGE = 3;       // Sore Pride (Taunt quest): each fight starts with Grudge 3 (under the cap)
  D.PEARL_KEEP = 7;         // Mana Pearl: mana kept for the next fight
  // v1.28.0 Guardian: Grudge (v1.30.1: +1 for each foe hit you take, +2 when it gets past your block; spent by Grudge Mace and
  // Hit Back) and Thorns (each foe hit takes them; they drop at the end of each turn). The numbers that a
  // later meta tree may change live on the class (D.CLASSES: grudgeStart, grudgeMax, thornsFade, thornsMax, hp).
  D.SCAR_MAX = 15;          // Old Scar (the Guardian's class artifact): Grudge max 15; half carries to the next fight
  // Guardian card numbers (tools/dice-sim.js tunes them): Tower Shield and Hide Coat block the die +n; Thorns from
  // the Tower Shield (towerThorns), Spiked Shield, Bramble Wall and Taunt; Hold Fast's block and the most it keeps;
  // Hit Back's damage a Grudge; Get Even's share of Grudge (1/n); the share of block the Shove Shield uses up.
  // v1.30.1 (tools/dice-sim.js, 500 codes): Tower Shield blocks the die -3 (1 at least), Thorns +2; Spiked Shield blocks spikedBlock and gives Thorns the die + spiked;
  // Grudge a foe hit: grudgeHit (blocked), grudgePast (past your block).
  // v1.31.0: Hit Back 2 -> 3 a Grudge (guard and traits made Guardian fights the longest).
  D.GTUNE = { tower: -4, towerThorns: 1, towerThornsAt: 6, hide: 1, spiked: -1, spikedBlock: 0, spikedLate: 1, spikedUse: 4, grudgeHit: 1, grudgePast: 2, bramble: 3, taunt: 1, hold: 3, holdMax: 6, hitback: 3, even: 2, shoveSpend: 0.5, sstrike: 2, maceX: 0.75 };   // v1.37.0 sstrike: Spite Strike's damage a Grudge (Hit Back stays the stronger, 3); maceX: the Grudge Mace deals
  // its Grudge x1.5 (round down), so it stays the best Grudge weapon next to Spite Strike (bot, 200 codes: Mace L0 37 -> 44, Tower 48)
  // Rules versions: 1 = codes with no weapon letter (R-48213), 2 = a weapon letter (v1.21.0),
  // 3 = v1.26.0 (Mute and the Mage). New runs from the page use D.RULES_NOW.
  D.RULES_NOW = 3;

  // Seeded numbers and run codes: js/run.js (shared with the other run-code games).
  var Run = root.Run || (typeof require === 'function' ? require('../../../js/run.js') : null);
  var mix = Run.mix, stream = Run.stream;
  D.mix = mix;
  // One die: k > 0 is the k-th "roll again" of that turn (Lucky Coin);
  // k = 100 + n is the n-th re-roll of the fight (die index i is the die you re-roll).
  // v1.30.0 sides: the faces of the die (the Mage rolls d4: 1-4); none = 6. Same draw, scaled.
  D.roll = function (seed, floor, node, turn, i, k, sides) {
    return 1 + Math.floor(mix(seed, 7, floor, node, turn, i, k || 0) / 4294967296 * (sides || 6));
  };
  // v1.29.0: the hero tree's re-roll (Lucky Roll) rolls on its own stream (11), never one a code makes.
  D.rollT = function (seed, floor, node, turn, i, k, sides) {
    return 1 + Math.floor(mix(seed, 11, floor, node, turn, i, k || 0) / 4294967296 * (sides || 6));
  };
  // v1.30.0: the faces of a run's dice (the Mage: 4) and the dice it starts with (the Mage: 5).
  D.sides = function (s) { return (s && D.cls(s.cls).sides) || 6; };

  // ---- danger levels: each keeps the rules before it and adds one ----
  // rr: re-rolls a fight at the start. mult: score multiplier. n 6 is Zen (level 0 rules, cannot lose, no score).
  // v1.89.0 (user: levels 0-3 and Zen): level 3 takes the old levels 3, 4 and 5 (2 picks and smaller heals; elites
  // hit 2 more and one more a floor; no re-rolls, bosses get up once; the old level 5 traits). Levels 4 and 5 are gone;
  // an old 4 or 5 (a code, a saved run, a best level) reads as 3 (D.lvFix). Zen keeps n 6, so no save changes for it.
  D.LEVELS = [
    { n: 0, ch: '', name: 'Normal', rule: 'The base game. 2 re-rolls a fight.', rr: 2, mult: 1 },
    { n: 1, ch: '1', name: 'Level 1', rule: 'Foes have 20% more health.', rr: 2, mult: 1.2 },
    { n: 2, ch: '2', name: 'Level 2', rule: 'Camps heal half as much. 1 re-roll a fight.', rr: 1, mult: 1.4 },
    { n: 3, ch: '3', name: 'Level 3', rule: 'No re-rolls. Rewards and chests show 2 picks, not 3. A boss heals you to 80%, an elite 7. Elites hit 2 harder, and each floor has one more elite. Each boss gets up once more with a quarter of its health.', rr: 0, mult: 2 },   // v1.89.0: + the old levels 4 and 5 (score x2, was 1.6)
    { n: 6, ch: 'Z', name: 'Zen', rule: 'You cannot lose. Normal rules, no score, no Stats win. A Zen win opens nothing: no level, class, weapon or Hero tree.', rr: 2, mult: 0, zen: true }
  ];
  D.ZEN = 6;
  D.TOP = 3;   // v1.89.0 the top level (was 5): threats, the secret floor 4
  // A level by its n (D.LEVELS is no longer indexed by n). An old 4 or 5 is 3; anything else unknown: null.
  D.lvFix = function (n) { return n === 4 || n === 5 ? D.TOP : n; };
  D.lvl = function (n) { n = D.lvFix(n); for (var i = 0; i < D.LEVELS.length; i++) if (D.LEVELS[i].n === n) return D.LEVELS[i]; return null; };
  // v1.25.0 level 3+: a reward, chest or boss pick shows the first REWARD_PICKS of the offers the seed makes (camps keep theirs).
  D.REWARD_PICKS = 2;
  // What is in effect at level n, all levels so far added up (How to play and the glossary).
  D.levelSum = function (n) {
    var lv = n === D.ZEN ? 0 : D.lvFix(n || 0), rr = D.lvl(n).rr, out = [];
    if (lv >= 1) out.push('foes +20% health');
    if (lv >= 2) out.push('camps heal half');
    out.push(rr === 0 ? 'no re-rolls' : rr + (rr === 1 ? ' re-roll' : ' re-rolls') + ' a fight');
    if (lv >= 3) out.push(D.REWARD_PICKS + ' reward picks, not 3', 'a boss heals to ' + Math.round(D.BOSS_HEAL[1] * 100) + '%, an elite ' + D.ELITE_HEAL[1]);   // v1.35.0
    if (lv >= 3) out.push('elites hit +' + (D.ELITE_HIT + D.L3_ELITE_HIT) + ', 2 elites a floor');   // v1.89.0: was level 4
    if (lv >= 3) out.push('bosses get up once (' + Math.round(D.PHASE2.hp * 4) + '/4 health, hits +' + D.PHASE2.rage + ')');   // v1.89.0: was level 5
    // v1.31.0 traits (D.TRAIT_N; read when the page asks, after the table is made)
    var tn = function (k) { var x = D.TRAIT_N[k][lv]; return x === 0.5 ? 'half 1' : String(x); };
    out.push('traits: fights ' + tn('fight') + ', elites ' + tn('elite') + ', bosses 1 boss trait' + (D.TRAIT_N.boss[lv] ? ' + ' + tn('boss') : ''));
    if (n === D.ZEN) out.push('you cannot lose');
    return out;
  };
  // The rules level: Zen plays as Normal.
  function L(s) { return s.level === D.ZEN ? 0 : D.lvFix(s.level || 0); }
  D.rulesLevel = L;

  // ---- starting weapons (v1.21.0) ----
  // The code carries the weapon as a letter after the level: RS-48213 Sword, RD- Dual Swords,
  // RL- Long Sword, RF- Fire Sword (R3D-48213 = level 3, Dual Swords). A code with a weapon
  // letter plays the v1.21.0 rules (rules 2: some foe moves also leave you Weak, Clumsy or
  // Frozen). A code with no letter (R-48213, R3-48213: every code made before v1.21.0) is
  // the Sword under the old rules (rules 1), exactly as before.
  // open: the best level won on this phone that opens it (-1 = always).
  D.WEAPONS = [
    { ch: 'S', id: 'sword', name: 'Sword', open: -1, rule: 'Takes any die. Deal it.' },
    { ch: 'D', id: 'dual', name: 'Dual Swords', open: 0, rule: 'Takes 1\u20134. Hits twice for the die. Your Weak cuts each hit.' },   // v1.137.0 wording
    { ch: 'L', id: 'long', name: 'Long Sword', open: 1, rule: 'Takes 1\u20135. Deal the die, block 5 minus it. A 1: throw it for 6 and dodge every hit. It is back 6 turns later.' },
    { ch: 'F', id: 'fire', name: 'Fire Sword', open: 2, kit: ['shield', 'cleaver', 'fan'], rule: 'Takes an even die. Burn half of it. Past 5 burn, it hits instead.' }
  ];
  D.WEAPONS.forEach(function (w) { w.cls = 'warrior'; });
  // ---- classes (v1.23.0) ----
  // A class letter goes before the weapon letter; the Warrior has none, so every older code
  // reads as before. Archer: RA + bow letter (RAS- Short Bow, RAL- Long Bow, RAX- Crossbow,
  // RAA- Acid Bow; R3AX-48213 = level 3, Crossbow). Bow letters are only read after the A,
  // so they never clash with the Warrior's S/D/L/F. A class code plays rules 2.
  // A third class adds { ch, weapons } here and its letter to CODE_RE below.
  D.BOWS = [
    { ch: 'S', id: 'short', cls: 'archer', name: 'Short Bow', open: -1, rule: 'Takes 1\u20134. Deal it \u22122, at least 1. Twice a turn.' },
    { ch: 'L', id: 'longbow', cls: 'archer', name: 'Long Bow', open: 0, rule: 'Takes 1 to 3 dice, one shot. The first deals itself \u22121, each more die +1.' },
    { ch: 'X', id: 'cross', cls: 'archer', name: 'Crossbow', open: 1, rule: 'Takes 4+. Deal it \u22121, straight through the foe\u2019s Guard.' },
    { ch: 'A', id: 'acid', cls: 'archer', name: 'Acid Bow', open: 2, rule: 'Takes odd. Deal half (round down), and the foe gets Corrode: +1 on every hit it takes. Corrode drops 1 each turn.' }
  ];
  // v1.26.0 Mage staffs: M + staff letter (RMO- Oak, RMF- Fire, RMR- Rune, RMS- Storm). Staff letters
  // are only read after the M. Mage codes always play rules 3. Opened by Mage wins only (wonM).
  // v1.30.0: the staff and the Mana Well are one card, the well (ids kept: codes and stats use them). kit: its spells.
  D.STAFFS = [
    { ch: 'O', id: 'oak', cls: 'mage', name: 'Oak Well', open: -1, kit: ['arc', 'lance', 'ward'], rule: 'Each die gives 1 more mana. Arc, Frost Lance and Ward.' },
    { ch: 'F', id: 'firestaff', cls: 'mage', name: 'Fire Well', open: 0, kit: ['fireball', 'flame', 'ward'], rule: 'Fire Coat burns 1 more. Fireball, Fire Coat and Ward.' },
    { ch: 'R', id: 'rune', cls: 'mage', name: 'Rune Well', open: 1, kit: ['chill', 'lance', 'ward'], rule: 'Chill goes up to 4. Cold Hand, Frost Lance and Ward.' },
    { ch: 'S', id: 'storm', cls: 'mage', name: 'Storm Well', open: 2, kit: ['spark', 'arc', 'ward'], rule: 'Jolt and Arc cost 1 less. Comes with Blood Price: each cast costs 1 health. Jolt, Arc and Ward.' }
  ];
  // v1.28.0 Guardian weapons: G + letter (RGT- Tower, RGS- Spiked, RGM- Grudge Mace, RGB- Shove Shield). The
  // letters are only read after the G. Guardian codes always play rules 3. Opened by Guardian wins only (wonG).
  // Shown names after the name check: 'Shove Shield' was the design's Bash Shield (ids stay).
  D.SHIELDS = [
    { ch: 'T', id: 'tower', cls: 'guardian', name: 'Tower Shield', open: -1, rule: 'Takes 4\u20136. Block the die \u22124 (1 at least); a 6 also gives Thorns +1. Comes with Heavy Plate: your attack cards deal 1 less.' },
    { ch: 'S', id: 'spiked', cls: 'guardian', name: 'Spiked Shield', open: 0, rule: 'Takes 1\u20133. Thorns the die \u22121: the first Spiked Shield die each turn only. Later ones block 1 each. Each foe hit your Thorns meet uses up 4 of them.' },   // v1.137.0: later ones block 1 (was 0: they did nothing)
    { ch: 'M', id: 'mace', cls: 'guardian', name: 'Grudge Mace', open: 1, rule: 'Takes 2\u20136. Deal the die, plus all your Grudge and three quarters more (it goes to 0).' },
    { ch: 'B', id: 'bash', cls: 'guardian', name: 'Shove Shield', open: 2, rule: 'Takes 1\u20133. Block the die, then deal your block. Half of the block is used up.' }
  ];
  // v1.58.0 Druid beasts: H + letter (RHB- Bear, RHW- Wolf, RHY- Wyvern, RHO- Owl). Letters are only read after the H.
  // Druid codes always play rules 3. Opened by Druid wins only (wonD). The beast is the run's weapon: its card is the
  // Grove (up to 2 dice a turn, pips add up; at D.GROVE_NEED you transform). One beast a run.
  D.BEASTS = [
    { ch: 'B', id: 'bear', cls: 'druid', name: 'Bear', open: -1, rule: 'Transform: each attack card deals 3 more once; each block card blocks 4 more once.' },
    { ch: 'W', id: 'wolf', cls: 'druid', name: 'Wolf', open: 0, rule: 'Transform: each attack card hits twice, once.' },
    { ch: 'Y', id: 'wyvern', cls: 'druid', name: 'Wyvern', open: 1, rule: 'Transform: each attack card burns 2 once; each block card also makes the next foe hit deal half, once. Burn goes up to 2.' },
    { ch: 'O', id: 'owl', cls: 'druid', name: 'Owl', open: 2, rule: 'Transform: the Owl for the rest of the fight. Cards you used this turn are fresh again, and your Weak, Clumsy, Frozen and Mute are gone. Roll 1 more die, and every card takes 1 more die a turn. The Grove stays shut.' }
  ];
  // v1.70.0 Magician: one subclass, Hands (no letter: RK-12345). Its card is never shown as gear: the fight is two poker
  // hands a turn (D.HAND). + is a path pick (Loaded: no 1s; Wild: a Magic die), then ++ (D.PATHS hands).
  D.HANDS_W = [
    { ch: '', id: 'hands', cls: 'magician', name: 'Cardician', open: -1, rule: 'Roll 10 d10, re-roll up to 2 times a turn, then place them in two zones of 5. Each zone plays its poker hand.' }
  ];
  // v1.94.0 the Armsmaster (offline-apps-design/magician-umbrella/README-v2.1.md): a secret Magician subclass (RKA-12345). No
  // rolled dice: each turn the values 1, 2, 3, 4, one to each of 4 boxes (Sword, Bow, Shield, Spell), each box 4 forms
  // (D.ARMS_BOX) used once a cycle; a box resets when its 4 forms are used. Opened by 16 weapon wins (DiceMeta.armsOpen).
  D.HANDS_W.push({ ch: 'A', id: 'arms', cls: 'magician', name: 'Armsmaster', open: -1, secret: true,
    rule: 'No dice to roll: each turn you get 1, 2, 3 and 4, one for each of your 4 boxes (Sword, Bow, Shield, Spell). Each box has 4 forms; a form is used once, and the box resets when all 4 are used. The Tower Guard blocks 2 every turn.' });
  D.ARMS_BOX = [['sword', 'dual', 'long', 'fire'], ['short', 'longbow', 'cross', 'acid'], ['tower', 'spiked', 'mace', 'bash'], ['ujolt', 'usap', 'uward', 'ucold']];
  D.ARMS_BOXN = ['Sword', 'Bow', 'Shield', 'Spell'];
  // The Armsmaster's own text for forms whose card text speaks of more dice a turn or a timed throw.
  D.ARMS_TEXT = { short: 'Deal {v}', longbow: 'Deal {v}', cross: 'Deal {v}, through Guard', tower: 'Block {v}\u22123, Thorns +1', spiked: 'Block 1, Thorns {v}+1', mace: 'Deal {v} + your Grudge \u00d71.5', long: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 6, dodge all hits, back when the box resets' };
  D.ARMS = { temper: 3, finale: 3, misfire: 1, guard: 2, guardThorns: 1, trapAt: 5, hp: -1 };   // README-v2.1 picks; v1.134.0 hp: the Armsmaster's health against the Magician's
  // v1.134.0 (offline-apps-design/arms-forms/README.md, the user's rulings): each form's + and ++ grow its own thing (was
  // +3 / +6 to every hit and block). [+ text, ++ text]: the card's text once tempered. Sap keeps Weak +1 / +2.
  D.ARMS_UP = {
    sword: ['Deal {v}+3. Ready again once a cycle', 'Deal {v}+5. Ready again once a cycle'],
    dual: ['Hit {v}+1 three times', 'Hit {v}+1 three times; a 1 or 2: four times'],
    long: ['Deal {v}+1, block 8\u2212{v}. A 1: throw it for 8, dodge all hits, back when the box resets', 'Deal {v}+2, block 10\u2212{v}. A 1 or 2: throw it for 10, dodge all hits, back when the box resets'],
    fire: ['Burn half of {v}, round up, +1; past 5, hits instead', 'Burn {v}+1; past 5, hits for double'],
    short: ['Deal {v}+1, foe Dazed 1', 'Deal {v}+3, foe Dazed 1'],
    longbow: ['Deal {v}+2. The 1st Bow form of a cycle: +3', 'Deal {v}+3. The 1st Bow form of a cycle: +5'],
    cross: ['Deal 2\u00d7{v}, through Guard', 'Deal 2\u00d7{v}, through Guard'],
    acid: ['Deal half of {v}, round up. Corrode +1', 'Deal half of {v}, round up, +1. Corrode +2'],
    tower: ['Block {v}+1, Thorns +1', 'Block {v}+2, Thorns +1'],
    spiked: ['Block 3, Thorns {v}+2', 'Block 4, Thorns {v}+2. Thorns stop fading'],
    mace: ['Deal {v}+1 + half the health you lost last foe turn', 'Deal {v}+2 + all the health you lost last foe turn'],
    bash: ['Block {v}+2, then deal your block. You keep it all', 'Block {v}+4, then deal your block +2. You keep it all'],
    ujolt: ['Deal {v}+2, through Guard', 'Deal {v}+4, through Guard. A 4 stuns the foe once a fight'],
    uward: ['Block {v}+3. Up to 3 of it stays to your next turn', 'Block {v}+4. Up to 6 of it stays to your next turn'],
    ucold: ['Chill +2 (a 4: +3)', 'Chill +3 (a 4: +4). Chill up to 4 this fight']
  };
  // The values a tempered form takes, where it takes more ([+, ++]; the rest keep their own).
  D.ARMS_NEED = { cross: [[3, 6], [2, 6]], tower: [[3, 6], [1, 6]], fire: [[1, 6], [1, 6]], acid: [[1, 6], [1, 6]] };
  // v1.132.0: the weapon pass cut the Short Bow shot, the Spiked Shield and the Grudge Mace; the Armsmaster's forms keep
  // their v1.107 numbers (no Magician change): Short Bow +0 a shot, Spiked Shield block 1 and Thorns the die +1, Mace Grudge x1.5.
  D.ARMS_KEEP = { short: 0, spiked: 1, spikedBlock: 1, maceX: 0.5, spikedEvery: 1, tower: -3 };
  D.SPIKED_ONCE = true;   // v1.132.0 (user: try): Thorns from the first Spiked Shield die a turn only
  // Bows open like the Warrior's weapons, but count Archer wins only (wonA on the page, v1.23.0).
  // open: the best level won on this phone that opens the class (-1 = always; 0 = a run won).
  D.CLASSES = [
    // v1.29.0 skillStart / skillMax: the class skill at the start of a fight and its cap (Fury, mana); hero tree nodes add to them.
    { id: 'warrior', ch: '', name: 'Warrior', hp: 24, open: -1, kit: ['shield', 'cleaver', 'torch'], weapons: D.WEAPONS, fury: true, skillStart: 0, skillMax: 3,
      rule: '24 health. Fury: hits you take power your next attack.' },
    { id: 'archer', ch: 'A', name: 'Archer', hp: 20, open: 0, kit: ['dodge', 'trap', 'step', 'nock'], weapons: D.BOWS, aim: true,
      rule: '20 health. A bow, Duck, Trap, Step Back and Nock. Aim: once a turn, keep one die for next turn.' },
    // v1.26.0: opens with a run won on level 2 or higher.
    // v1.30.0: 5 dice of 1-4; the kit comes with the well (D.STAFFS kit), so the class kit is empty.
    { id: 'mage', ch: 'M', name: 'Mage', hp: 20, open: 2, kit: [], weapons: D.STAFFS, mana: true, skillStart: 0, skillMax: 15, auraMax: 12, dice: 5, sides: 4,
      rule: '20 health. 5 dice of 1\u20134. Dice in your well give mana; spells cost mana and take no die. No block: Aura stays between turns.' },
    // v1.28.0: opens with a run won as the Mage (openCls: the class whose wins count; open: the level).
    // grudgeStart, grudgeMax, thornsFade, thornsMax: named here so a later meta tree can change them.
    { id: 'guardian', ch: 'G', name: 'Guardian', hp: 28, open: 0, openCls: 'mage', kit: ['shield', 'taunt', 'sstrike'], weapons: D.SHIELDS, grudge: true,
      grudgeStart: 0, grudgeMax: 10, thornsFade: 1, thornsMax: 5,   // v1.30.1: 4 -> 5 (12 made the Guardian win 80-98%, tools/dice-sim.js)
      rule: '28 health. Grudge: each foe hit gives 1, or 2 if it gets past your block. Thorns hit back each time the foe hits you.' },
    // v1.58.0: opens with a run won as the Guardian. tag: the class's one-line tag (the cover).
    { id: 'druid', ch: 'H', name: 'Druid', tag: 'a shapeshifter', hp: 22, open: 0, openCls: 'guardian', kit: ['claw', 'twig', 'seed'], weapons: D.BEASTS, grove: true,
      rule: '22 health. The Grove takes up to 2 dice a turn and adds up their pips. At 12 you transform: every attack and block card gets your beast\u2019s boost, once. Then the Grove rests 3 turns.' },
    // v1.70.0: opens with a run won as the Druid. No gear. v1.82.0: 10 d10 a turn, two zones of 5 (offline-apps-design/magician-2).
    { id: 'magician', ch: 'K', name: 'Magician', tag: 'poker hands', hp: 13, open: 0, openCls: 'druid', kit: [], weapons: D.HANDS_W, hands: true, dice: 10, sides: 10,
      rule: '13 health. No gear: 10 dice of 1\u201310. Each turn: roll all 10, re-roll the ones not placed up to 2 times, place 5 in Zone A and 5 in Zone B. Each zone plays its poker hand.' }
  ];
  D.cls = function (id) { for (var i = 0; i < D.CLASSES.length; i++) if (D.CLASSES[i].id === id) return D.CLASSES[i]; return D.CLASSES[0]; };
  // A weapon by id (any class), or by letter within a class (default the Warrior).
  D.weapon = function (id, cls) {
    var all = D.WEAPONS.concat(D.BOWS, D.STAFFS, D.SHIELDS, D.BEASTS, D.HANDS_W), i;
    for (i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    var ws = D.cls(cls || 'warrior').weapons;
    for (i = 0; i < ws.length; i++) if (ws[i].ch === id) return ws[i];
    return null;
  };
  function isBlade(id) { return id === 'sword' || id === 'dual' || id === 'long' || id === 'fire'; }
  D.isBlade = isBlade;
  function isBow(id) { return id === 'short' || id === 'longbow' || id === 'cross' || id === 'acid'; }
  D.isBow = isBow;
  function isStaff(id) { return id === 'oak' || id === 'firestaff' || id === 'rune' || id === 'storm'; }
  D.isStaff = isStaff;
  function isShield(id) { return id === 'tower' || id === 'spiked' || id === 'mace' || id === 'bash'; }
  D.isShield = isShield;
  function isBeast(id) { return id === 'bear' || id === 'wolf' || id === 'wyvern' || id === 'owl'; }
  D.isBeast = isBeast;
  function isHands(id) { return id === 'hands'; }
  D.isHands = isHands;
  function arms(s) { return !!s && s.weapon === 'arms'; }   // v1.94.0 the Armsmaster
  D.ARMS_DICE = 4;   // the Armsmaster's values a turn: 1, 2, 3, 4 (v1.132.2: always; nothing adds a die)
  D.isArms = arms;
  // ---- Grudge and Thorns (v1.28.0, the Guardian) ----
  // Grudge max now: the class number, 15 with Old Scar.
  // v1.29.0: + the hero tree (Long Memory, perk grudgeMax).
  D.grudgeMax = function (s) { return (has(s, 'heart') ? D.SCAR_MAX : D.cls('guardian').grudgeMax) + T(s, 'grudgeMax') + W(s, 'grudgeMax'); };   // v1.32.0 + Long Grudge (Mace tree)
  D.hasGrudge = function (s) { return s.cls === 'guardian' && !s.tut; };
  function addGrudge(s, f, n) {
    var a = Math.max(0, Math.min(n, D.grudgeMax(s) - f.grudge)), was = f.grudge; f.grudge += a;
    if (a && s.ach && was < D.SIG_TASK.grudge && f.grudge >= D.SIG_TASK.grudge && s.cls === 'guardian' && (s.ach.g10 = (s.ach.g10 || 0) + 1) >= D.SIG_TASK.grudgeN) sigDone(s, 'p-wild');   // v1.87.0 the Wild Fury task
    return a;
  }
  // v1.32.0: the fight's cap (f.thornsCap: Long Spikes), else the class number.
  function addThorns(f, n) { var a = Math.max(0, Math.min(n, (f.thornsCap || D.cls('guardian').thornsMax) - (f.thorns || 0))); f.thorns = (f.thorns || 0) + a; return a; }
  // Grudge a card can spend now: none while Mute (it stays).
  function grudgeUse(f) { return f.grudge != null && !(f.mute > 0) ? f.grudge : 0; }
  function thornsEv(f, n, ev) { var a = addThorns(f, n); ev.push({ k: 'thorns', n: a, total: f.thorns }); }
  // Fury (v1.25.0): the Warrior's class skill, rules 2 codes only (R-/R3-/RZ- codes play as before).
  // Each foe hit on you gives +1 (v1.37.0: blocked or not), at most 3; your next attack card adds it.
  D.FURY_MAX = 3;
  // v1.29.0 hero tree hooks. s.tree: the run's perks, s.thr: its threats (dice-meta.js); null = none, and then
  // every rule below plays as before. Perks and threats change numbers only: never a map, a foe or a die.
  function T(s, k) { return (s && s.tree && s.tree[k]) || 0; }
  function X(s, k) { return (s && s.thr && s.thr[k]) || 0; }
  // v1.32.0 weapon tree hooks: s.wt, the perks of this run's weapon tree (dice-meta.js M.WT); null = none.
  // v1.56.0: + the weapon path's perks (D.PATHS fx, the run's weapon at + or ++).
  function W(s, k) { var a = (s && s.wt && s.wt[k]) || 0, p = pfx(s); return p && p[k] ? a + p[k] : a; }
  function wOn(s) { return !!(s && (s.wt || pfx(s))); }
  // v1.33.0 pacts: s.pact, the perks of the pacts that fit this run (dice-meta.js M.PACTS); null = none.
  function P(s, k) { return (s && s.pact && s.pact[k]) || 0; }
  // v1.87.0 Sentry Oath (pacts round 2, user's rule): the Mage and the Magician never gain a die (noGain); every other
  // class gains dice as d4s (d4Gain): run dice, one-turn dice (Sling Stone, Early Die, the Owl, Spare Throw) and Chain Roll dice.
  // v1.132.2: the Armsmaster never gains a die either: its turn is 1, 2, 3, 4 (D.ARMS_DICE), whatever it holds.
  function noGain(s) { return arms(s) || (!!P(s, 'noDie') && (s.cls === 'mage' || s.cls === 'magician')); }
  function noGainWhy(s) { return arms(s) ? 'The Armsmaster gets 1, 2, 3 and 4: no extra dice.' : 'Sentry Oath: you never gain a die.'; }
  function d4Gain(s) { return !!P(s, 'noDie') && !noGain(s); }
  D.noGain = noGain; D.d4Gain = d4Gain;
  D.perk = T; D.thrOf = X; D.wperk = W; D.pperk = P;
  // The class skill's start and cap now (class defs + the tree).
  D.skillStart = function (s) { return (D.cls(s.cls).skillStart || 0) + T(s, 'skillStart'); };
  D.skillMax = function (s) { return (D.cls(s.cls).skillMax || 0) + T(s, 'skillMax'); };
  D.furyMax = function (s) { return s.cls === 'warrior' ? D.skillMax(s) : D.FURY_MAX; };
  // The damage the Fury adds now: 1 a stack, 2 with the Battle Drum.
  D.furyDmg = function (s) { var f = s.fight; return f && f.fury > 0 ? f.fury * ((has(s, 'drum') ? 2 : 1) + P(s, 'fury')) : 0; };   // v1.33.0 Wild Fury: +1 a stack
  D.hasFury = function (s) { return s.cls === 'warrior' && (s.rules || 1) >= 2 && !s.tut; };

  // ---- codes: R-12345 (random), R-yymmdd (daily); a level adds its mark: R3-48213, RZ-261204;
  // a weapon adds its letter after the level: RS-48213, R3D-48213 ----
  D.LETTER = 'R';
  D.parseCode = function (str) {
    var m = CODE_RE.exec(String(str || ''));
    if (!m) return null;
    var b = Run.parseCode('R', m[14]);
    if (!b) return null;
    var ch = (m[1] || '').toUpperCase(), lv = ch === 'Z' ? D.ZEN : D.lvFix(+(ch || 0));   // v1.89.0: an old R4 / R5 code plays level 3
    var cl = m[2] ? 'archer' : m[4] ? 'mage' : m[6] ? 'guardian' : m[8] ? 'druid' : m[11] ? 'magician' : 'warrior', w = (m[3] || m[5] || m[7] || m[9] || m[10] || m[12] || '').toUpperCase(), n3 = !!m[13];
    // v1.26.0: N (rules 3) goes after a Warrior or Archer weapon letter only; a Mage or Guardian code is always rules 3.
    var always3 = cl === 'mage' || cl === 'guardian' || cl === 'druid' || cl === 'magician';
    if (n3 && (!w || always3)) return null;
    var wp = w ? D.weapon(w, cl) : cl === 'magician' ? D.HANDS_W[0] : D.WEAPONS[0];
    return { code: 'R' + D.lvl(lv).ch + D.cls(cl).ch + w + (n3 ? 'N' : '') + '-' + m[14], seed: b.seed, daily: b.daily, level: lv, cls: cl, weapon: wp.id,
      rules: always3 || n3 ? 3 : w ? 2 : 1 };
  };
  // R, level, then the Archer's A + bow letter, the Mage's M + staff letter, the Guardian's G + shield letter
  // (v1.28.0) or a Warrior letter, then N for rules 3 (v1.26.0: RSN-48213, R3AXN-48213), a dash, 5 or 6 digits.
  // v1.58.0: + the Druid's H + beast letter (RHB-, R3HO-48213).
  var CODE_RE = /^\s*(?:R(?:([0-5Z])?(?:(A)([SLXA])|(M)([OFRS])|(G)([TSMB])|(H)([BWYO])|([SDLF])|(K)(A)?)?(N)?\s*-|\s*-?))?\s*(\d{5}|\d{6})\s*$/i;
  // wp: a weapon id (Warrior letters work too); none = the old code form (no letter, rules 1).
  // rules: 3 adds the N to a Warrior or Archer code (the page passes D.RULES_NOW); a Mage code needs none.
  function withLevel(code, lv, wp, rules) {
    var w = wp ? D.weapon(wp) : null, n = w && rules >= 3 && w.cls !== 'mage' && w.cls !== 'guardian' && w.cls !== 'druid' && w.cls !== 'magician' ? 'N' : '';
    return code.replace(/^R-/, 'R' + D.lvl(lv || 0).ch + (w ? D.cls(w.cls).ch + w.ch + n : '') + '-');
  }
  D.dailyCode = function (date, lv, wp, rules) { return withLevel(Run.dailyCode('R', date), lv, wp, rules); };
  D.randomCode = function (rand, lv, wp, rules) { return withLevel(Run.randomCode('R', rand), lv, wp, rules); };
  D.rulesOf = function (code) { var c = D.parseCode(code); return c ? c.rules : 1; };
  D.weaponOf = function (code) { var c = D.parseCode(code); return c ? c.weapon : 'sword'; };
  D.clsOf = function (code) { var c = D.parseCode(code); return c ? c.cls : 'warrior'; };
  D.codeDate = function (code) { return D.parseCode(code) ? Run.codeDate(code) : null; };
  D.levelOf = function (code) { var c = D.parseCode(code); return c ? c.level : 0; };

  // ---- gear ----
  // need: [min, max] or 'odd' / 'even'; up: the upgraded card's changes.
  // per: uses a turn; once: once a fight. kind: atk, def or util (the card's main type);
  // types (v1.24.0): every type a card is, when it is more than one (Thorn Shield: def + atk). up.types: the +'s.
  D.FREE = { heal: 2, blk: 3 };   // v1.95.0 Shake Off's heal, Slip Free's block (+: 1 more each; tools/dice-sim.js tunes them)

  var priv = {};
  Object.defineProperty(D, '_p', { value: priv });   // not enumerable: Object.keys(D) and JSON are as before
  priv.L = L; priv.P = P; priv.Run = Run; priv.T = T; priv.W = W; priv.X = X; priv.addGrudge = addGrudge;
  priv.addThorns = addThorns; priv.arms = arms; priv.d4Gain = d4Gain; priv.grudgeUse = grudgeUse;
  priv.isBeast = isBeast; priv.isBlade = isBlade; priv.isBow = isBow; priv.isHands = isHands;
  priv.isShield = isShield; priv.mix = mix; priv.noGain = noGain; priv.noGainWhy = noGainWhy; priv.stream = stream;
  priv.thornsEv = thornsEv; priv.wOn = wOn;

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.Dice = D;
})(typeof window !== 'undefined' ? window : globalThis);
