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
(function (root) {
  'use strict';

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
  D.MIRROR_REST = 1;                   // v1.67.0 Mirror: after it sends a hit back, it rests this many turns (L5 bosses' Raise made it a free kill)
  D.GBIG_AT = 12;                      // v1.48.0 Old Wounds (Guardian tree): a foe hit this big (before block) gives more Grudge
  D.FIRE_MAX = 5;           // the Fire Sword lifts burn to 5 at most (Torch burn can go on top)
  D.WYV_BURN_CUT = 2;       // v1.156.0 a Wyvern run's burn cap is 2 lower (3; Hot Scales 4)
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
  D.GTUNE = { tower: -4, towerThorns: 1, towerThornsAt: 6, hide: 1, spiked: -1, spikedBlock: 0, spikedLate: 1, spikedUse: 4, grudgeHit: 1, grudgePast: 2, bramble: 3, taunt: 1, hold: 3, holdMax: 6, hitback: 3, even: 2, shoveSpend: 0.5, sstrike: 2, maceX: 0.25 };   // v1.37.0 sstrike: Spite Strike's damage a Grudge (Hit Back stays the stronger, 3); maceX: the Grudge Mace deals
  // its Grudge x1.5 (round down), so it stays the best Grudge weapon next to Spite Strike (bot, 200 codes: Mace L0 37 -> 44, Tower 48)
  // Rules versions: 1 = codes with no weapon letter (R-48213), 2 = a weapon letter (v1.21.0),
  // 3 = v1.26.0 (Mute and the Mage). New runs from the page use D.RULES_NOW.
  D.RULES_NOW = 3;

  // Seeded numbers and run codes: js/run.js (shared with the other run-code games).
  var Run = root.Run || (typeof require === 'function' ? require('../../js/run.js') : null);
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
    { ch: 'M', id: 'mace', cls: 'guardian', name: 'Grudge Mace', open: 1, rule: 'Takes 2\u20136. Deal the die, plus all your Grudge and a quarter more (it goes to 0).' },
    { ch: 'B', id: 'bash', cls: 'guardian', name: 'Shove Shield', open: 2, rule: 'Takes 1\u20133. Block the die, then deal your block. Half of the block is used up.' }
  ];
  // v1.58.0 Druid beasts: H + letter (RHB- Bear, RHW- Wolf, RHY- Wyvern, RHO- Owl). Letters are only read after the H.
  // Druid codes always play rules 3. Opened by Druid wins only (wonD). The beast is the run's weapon: its card is the
  // Grove (up to 2 dice a turn, pips add up; at D.GROVE_NEED you transform). One beast a run.
  D.BEASTS = [
    { ch: 'B', id: 'bear', cls: 'druid', name: 'Bear', open: -1, rule: 'Transform: each attack card deals 3 more once; each block card blocks 4 more once.' },
    { ch: 'W', id: 'wolf', cls: 'druid', name: 'Wolf', open: 0, rule: 'Transform: each attack card hits twice, once.' },
    { ch: 'Y', id: 'wyvern', cls: 'druid', name: 'Wyvern', open: 1, rule: 'Transform: each attack card burns 2 once; each block card also makes the next foe hit deal half, once. Burn goes up to 3.' },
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
  var CARDS = {
    sword:    { name: 'Sword', icon: 'sword', kind: 'atk', need: [1, 6], text: 'Deal {v} damage', dn: { add: -1, text: 'Deal {v}\u22121 damage' },  up: { add: 1, text: 'Deal {v}+1 damage' }, up2: { add: 2, text: 'Deal {v}+2 damage' } },
    shield:   { name: 'Shield', icon: 'shield', kind: 'def', need: [1, 3], text: 'Block that much', up: { need: [1, 4] } },
    cleaver:  { name: 'Cleaver', icon: 'split', kind: 'util', need: [2, 6], text: 'Cut a die in two', up: { per: 2, text: 'Cut a die in two, twice a turn' } },
    // v1.39.0: the Fire Sword's kit has the Ember Fan in place of the Torch (its quest: Bellows Mastery, D.QUESTS).
    // Any number of dice a turn, any value: each deals D.FAN_HIT through block and guard, only while the foe burns.
    // quest: a quest item (D.QUESTS): no + (never upgraded: camp, rewards; upLv reads it as plain).
    fan:      { name: 'Ember Fan', icon: 'fan', kind: 'atk', quest: true, need: [1, 6], per: 99, text: 'Foe burning: each die deals 1 through block' },
    torch:    { name: 'Torch', icon: 'fire', kind: 'atk', quest: true, need: [5, 6], once: true, text: 'Burn 3' },   // v1.39.0: was 6 (+: 5-6), Burn 2; a quest item, no +
    // v1.36.0 (#4): not 'deal double' (the Dual Swords' twin): deal it +2 and Fury +1 (Warrior rules 2+).
    daggers:  { name: 'Twin Daggers', icon: 'daggers', kind: 'atk', need: [1, 3], per: 2, text: 'Deal {v}+2, Fury +1, twice a turn', up: { need: [1, 4] } },
    hammer:   { name: 'Hammer', icon: 'hammer', kind: 'atk', need: [5, 6], sx: [1, 5], lines: ['A 5: deal {v}+3', 'A 6: deal 6, foe Dazed 2'], up: { need: [4, 6], lines: ['4\u20135: deal {v}+3', 'A 6: deal 6, foe Dazed 2'] } },
    spear:    { name: 'Spear', icon: 'spear', kind: 'atk', types: ['atk', 'def'], need: 'even', sx: [4, 6], lines: ['4 or 6: deal {v}+2', 'A 2: block 2'], up: { add: 2, lines: ['4 or 6: deal {v}+4', 'A 2: block 4'] } },
    bow:      { name: 'Bow', icon: 'bow', kind: 'atk', types: ['atk', 'def'], need: 'odd', sx: [3, 6], lines: ['3 or 5: deal {v}+2', 'A 1: foe Dazed 1'], up: { add: 2, lines: ['3 or 5: deal {v}+4', 'A 1: foe Dazed 2'] } },
    buckler:  { name: 'Buckler', icon: 'buckler', kind: 'def', need: [4, 6], text: 'Block {v}+1', up: { need: [3, 6] } },
    // v1.31.0: the 1st die a turn (any) heals half of it, round up (Herbs+: +1); a 2nd die heals 1. Every code.
    herbs:    { name: 'Herbs', icon: 'leaf', kind: 'def', need: [1, 6], per: 2, text: 'Heal half of {v}, round up. A 2nd die: heal 1', up: { add: 1, text: 'Heal half of {v}, round up, +1. A 2nd die: heal 1' } },
    coin:     { name: 'Lucky Coin', icon: 'coin', kind: 'util', need: [1, 4], text: 'Roll a low die again', up: { need: [1, 5] } },
    stone:    { name: 'Whetstone', icon: 'stone', kind: 'util', need: [1, 5], text: 'Add 2 to the die', up: { add: 1, text: 'Add 3 to the die' } },
    net:      { name: 'Net', icon: 'net', kind: 'def', need: [4, 6], once: true, text: 'Foe skips its next move', up: { need: [3, 6] } },
    bomb:     { name: 'Bomb', icon: 'bomb', kind: 'atk', need: [6, 6], once: true, text: 'Deal 15 damage', up: { need: [5, 6] } },
    fang:     { name: 'Fang', icon: 'fang', kind: 'atk', types: ['atk', 'def'], need: [4, 6], text: 'Deal {v}, heal 1', up: { add: 1, text: 'Deal {v}, heal 2' } },   // v1.35.0: heal 2 / 4 -> 1 / 2
    thorns:   { name: 'Thorn Shield', icon: 'thorns', kind: 'def', types: ['def', 'atk'], need: [1, 2], text: 'Block {v} and deal {v}', up: { need: [1, 3] } },
    // Starting weapons (v1.21.0), never in the reward pool. A need of 3+ numbers is a list.
    // v1.25.0: the starting weapon is locked in slot 1 and goes + after the floor 1 boss, ++ after the
    // floor 2 boss (up2: the ++'s changes, on top of up). Camps never offer it.
    dual:     { name: 'Dual Swords', icon: 'dual', kind: 'atk', need: [1, 4], text: 'Hit {v} twice', dn: { need: [1, 2] },  up: { types: ['atk', 'def'], text: 'Hit {v} twice. A 1\u20133 also blocks 1' }, up2: { need: [1, 5] } },
    // v1.25.0 Long Sword: the die and the block add up to tot (5; +: 6; ++: 7). A 1 is thrown instead (no block).
    // v1.26.0 tuning: the thrown sword is back 3 turns later (D.THROW_BACK; v1.65.0: 4; v1.86.0: 6, empty L3 with XP 11 -> 3.5).
    long:     { name: 'Long Sword', icon: 'long', kind: 'atk', types: ['atk', 'def'], need: [1, 5], tot: 5, text: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns', dn: { need: [1, 4], tot: 4, text: 'Deal {v}, block 4\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' }, 
      up: { tot: 6, text: 'Deal {v}, block 6\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' }, up2: { tot: 7, text: 'Deal {v}, block 7\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' } },
    fire:     { name: 'Fire Sword', icon: 'firesword', kind: 'atk', need: 'even', text: 'Burn half of {v}; past 5, hits instead', dn: { need: 'even4' },  up: { need: [1, 6], text: 'Burn half of {v} +1; past 5, hits instead' }, up2: { text: 'Burn half of {v} +2; past 5, hits instead' } },
    // Archer (v1.23.0): the bows and the two kit cards, never in the reward pool.
    short:    { name: 'Short Bow', icon: 'shortbow', kind: 'atk', need: [1, 4], per: 2, text: 'Deal {v}\u22122, at least 1, twice a turn', dn: { need: [1, 3] },  up: { per: 3, text: 'Deal {v}\u22122, at least 1, three times a turn' }, up2: { add: 1, text: 'Deal {v}\u22121, at least 1, three times a turn' } },   // v1.132.0: D.BOW_PLUS.short -1; it_f091cdc6: at least 1
    // v1.24.0 Long Bow: dice the same turn make one shot (many). See D.LB_MORE. v1.25.0: 3 dice at most (per),
    // and ++ is the same as + (the v1.25.0 first-die +1 was cut: too strong).
    longbow:  { name: 'Long Bow', icon: 'longbow', kind: 'atk', need: [1, 6], per: 3, many: true, text: 'Deal {v}\u22121. Up to 2 more dice: +1 each', dn: { per: 2, text: 'Deal {v}\u22121. 1 more die: +1' },  up: { text: 'Deal {v}\u22121. Up to 2 more dice: +2 each' }, up2: { text: 'Deal {v}\u22121. Up to 2 more dice: +2 each' } },
    cross:    { name: 'Crossbow', icon: 'crossbow', kind: 'atk', need: [4, 6], text: 'Deal {v}\u22121, through Guard', dn: { need: [5, 6] },  up: { need: [3, 6] }, up2: { add: 1, text: 'Deal {v}, through Guard' } },
    acid:     { name: 'Acid Bow', icon: 'acidbow', kind: 'atk', need: 'odd', text: 'Deal half of {v}, round down. Corrode +1', dn: { low: true, text: 'Deal half of {v}, round down, \u22121. Corrode +1' },  up: { need: [1, 6], text: 'Deal half of {v}. Corrode +2 (odd) or +1 (even)' }, up2: { add: 1, text: 'Deal half of {v} +1. Corrode +2 (odd) or +1 (even)' } },
    dodge:    { name: 'Duck', icon: 'dodge', kind: 'def', need: [6, 6], cool: true, text: 'Dodge one hit of the next move', up: { need: [5, 6], text: 'Dodge one hit of the next move, block 1' } },
    // v1.43.0: Trap, Ward and Taunt are quest items (D.QUESTS Knotted Arrow, Kept Ward, Sore Pride): no + any more.
    trap:     { name: 'Trap', icon: 'trap', kind: 'def', quest: true, need: [1, 2], cool: true, sx: [1, 1], lines: ['A 1: foe Dazed 2 (its hits deal 30% less)', 'A 2: foe Dazed 1, Corrode +1 for 2 turns; rests 1 turn more'] },
    step:     { name: 'Step Back', icon: 'step', kind: 'def', need: [1, 3], text: 'Block that much', up: { need: [1, 4] } },
    // it_84c2660a: Nock is the big one-shot hit (was a split card: odd +1 this turn or next, even +2 now or +1 next turn).
    nock:     { name: 'Nock', icon: 'nock', kind: 'util', need: [1, 6], text: 'Your next bow shot this turn deals half the die more, round up', up: { add: 1, text: 'Your next bow shot this turn deals half the die more, round up, +1' } },   // v1.173.0 (the user: 'divide by 2 and round up'; was the die)
    // Archer rewards (v1.23.0): only in Archer runs (D.APOOL, D.ARARE). Not bow shots (Nock, Oiled Edge: bows only).
    quick:    { name: 'Quick Shot', icon: 'quick', kind: 'atk', need: [1, 2], text: 'Hit {v}+3 twice', up: { need: [1, 3] } },
    cloak:    { name: 'Cloak', icon: 'cloak', kind: 'def', need: [4, 5], text: 'Block {v}+2, foe Dazed 1', up: { need: [3, 5] } },   // v1.36.0 (#4): +3 -> +2, foe Weak 1
    firearrow: { name: 'Fire Arrow', icon: 'firearrow', kind: 'atk', need: 'even', text: 'Deal half of {v} +3, burn 2', up: { add: 1, text: 'Deal half of {v} +3, burn 3' } },
    mark:     { name: 'Mark', icon: 'mark', kind: 'util', need: [4, 6], text: 'Your next hit deals double', up: { need: [3, 6] } },   // v1.36.0 (#4): was Nock's twin (next hit +4 / +2 +2)
    split:    { name: 'Split Arrow', icon: 'splitarrow', kind: 'util', need: [1, 6], cool: true, rest: 1, text: 'Get {v} back, and a copy', up: { add: 1, text: 'Get {v} back, and a copy +1' } },
    sling:    { name: 'Sling Stone', icon: 'sling', kind: 'atk', types: ['atk', 'util'], need: [1, 6], text: 'Deal 1. +1 die next turn', up: { add: 1, text: 'Deal 2. +1 die next turn' } },
    volley:   { name: 'Volley', icon: 'volley', kind: 'atk', need: [1, 6], per: 2, two: true, text: '2 dice, same number: the 2nd hits +4', up: { add: 1, text: '2 dice, same number: the 2nd hits +5' } },
    smoke:    { name: 'Smoke Bomb', icon: 'smoke', kind: 'def', need: [1, 2], cool: true, text: 'Dodge every hit of the next move', up: { need: [1, 3] } },   // v1.36.0 (#4): 5-6 -> 1-2 (Duck takes the 6)
    quiver:   { name: 'Big Quiver', icon: 'quiver', kind: 'util', need: [1, 6], text: 'Keep {v} for next turn (a 2nd Aim)', up: { add: 1, text: 'Keep {v} for next turn, +1' } },
    magic:    { name: 'Magic Quiver', icon: 'magic', kind: 'atk', need: [1, 6], text: 'The die picks the arrow', up: { add: 1, text: 'The die picks the arrow, +1 damage' } },
    // ---- Mage (v1.26.0; v1.30.0 rework) ----
    // The well (v1.30.0: staff and Mana Well in one): the Mage's locked first card. Takes any number of dice a
    // turn (per 99), each adds its number as mana. + after the floor 1 boss, ++ after floor 2. Never at a camp.
    oak:      { name: 'Oak Well', icon: 'oakstaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v}+1 as mana', dn: { text: 'Add {v} as mana' }, 
      up: { text: 'Add {v}+1 as mana; a 4: +2' }, up2: { text: 'Add {v}+1 as mana; a 4: +3' } },
    firestaff: { name: 'Fire Well', icon: 'firestaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v} as mana. Fire Coat burns 1 more', dn: { text: 'Add {v} as mana' }, 
      up: { text: 'Add {v} as mana. Fire Coat burns 1 more. Fireball at 13 mana' }, up2: { text: 'Add {v} as mana. Fire Coat burns 1 more. Fireball at 11 mana' } },
    rune:     { name: 'Rune Well', icon: 'runestaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v} as mana. Chill up to 4', dn: { text: 'Add {v} as mana' }, 
      up: { text: 'Add {v} as mana. Chill up to 4. Sap 1 turn longer' }, up2: { text: 'Add {v} as mana. Chill up to 4. Sap 1 turn longer. Cold Crack leaves 1 Chill' } },
    storm:    { name: 'Storm Well', icon: 'stormstaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v} as mana. Jolt and Arc cost 1 less. Blood Price', dn: { text: 'Add {v} as mana. Jolt costs 1 less. Blood Price' }, 
      up: { text: 'Add {v} as mana. Jolt and Arc cost 1 less. No Blood Price on a turn a 4 went in' }, up2: { text: 'Add {v} as mana. Jolt and Arc cost 1 less. No Blood Price on a turn a 3+ went in' } },
    focus:    { name: 'Focus', icon: 'focus', kind: 'util', types: ['util', 'def'], need: [1, 6], sx: [1, 2], lines: ['1\u20132: add {v}+2 as mana', '3\u20134: add {v}+1 as mana, Aura 1'], up: { lines: ['1\u20132: add {v}+3 as mana', '3\u20134: add {v}+2 as mana, Aura 1'] } },
    // Spells (spell: true): tap to cast, no die. per: casts a turn (none: as often as mana pays). Recast counts too.
    // cost (up.cost: the +'s); {a} {b}: numbers from D.SPELL [base, +]. bolt: a lightning spell (Shock, Storm Well).
    // all: spends all your mana (Overload, Fireball; one of the two a turn).
    spark:    { name: 'Jolt', icon: 'spark', kind: 'atk', spell: true, bolt: true, cost: 3, per: 2, text: 'Shock +1, deal {a}' },
    arc:      { name: 'Arc', icon: 'arc', kind: 'atk', spell: true, bolt: true, cost: 4, per: 4, text: 'Shock +1, then hit twice for your Shock', up: { text: 'Shock +1, then hit twice for your Shock +1' } },
    hex:      { name: 'Sap', icon: 'sap', kind: 'def', spell: true, cost: 3, text: 'Foe Dazed +{a}: its hits deal 30% less' },
    ward:     { name: 'Ward', icon: 'ward', kind: 'def', quest: true, spell: true, cost: 4, text: '+{a} Aura' },
    fireball: { name: 'Fireball', icon: 'fireball', kind: 'atk', spell: true, cost: 0, all: true, full: true, per: 1, text: 'At full mana: spend it all. Deal {a}, burn 5' },
    flame:    { name: 'Fire Coat', icon: 'flameshield', kind: 'def', types: ['def', 'atk'], spell: true, cost: 3, per: 2, text: '+{a} Aura. The foe burns now. If it attacks: burn +1' },
    chill:    { name: 'Cold Hand', icon: 'chill', kind: 'def', spell: true, cost: 3, text: 'Chill +1', up: { cost: 2 } },
    lance:    { name: 'Frost Lance', icon: 'lance', kind: 'atk', spell: true, cost: 6, text: 'Deal {a}, Chill +1' },   // v1.30.0 tuning: 6 (design 5)
    shatter:  { name: 'Cold Crack', icon: 'shatter', kind: 'atk', spell: true, cost: 6, per: 1, text: 'Deal {a} per Chill, then clear Chill' },
    siphon:   { name: 'Siphon', icon: 'siphon', kind: 'atk', types: ['atk', 'def'], spell: true, cost: 4, text: 'Deal {a}, heal {b}' },
    mirror:   { name: 'Mirror', icon: 'mirror', kind: 'def', spell: true, cost: 5, text: 'The foe\u2019s next hit is sent back at it. Then it rests a turn', up: { cost: 4 } },
    overload: { name: 'Overload', icon: 'overload', kind: 'atk', spell: true, cost: 0, all: true, per: 1, text: 'Spend all mana: deal 1.5\u00d7 it', up: { text: 'Spend all mana: deal 1.5\u00d7 it +{a}' } },
    echo:     { name: 'Recast', icon: 'echo', kind: 'util', spell: true, cost: 0, half: true, per: 1, text: 'Cast your last spell again for half its mana', up: { text: 'Cast your last spell again for half its mana \u22121' } },
    // ---- Guardian (v1.28.0) ----
    // Weapons: locked first, + after the floor 1 boss, ++ after floor 2 (tuned with tools/dice-sim.js).
    tower:    { name: 'Tower Shield', icon: 'tower', kind: 'def', types: ['def', 'atk'], need: [4, 6], text: 'Block {v}\u22124. A 6: Thorns +1', dn: { need: [5, 6] },  up: { need: [3, 6] }, up2: { add: 1, text: 'Block {v}\u22123. A 6: Thorns +1' } },
    spiked:   { name: 'Spiked Shield', icon: 'spiked', kind: 'def', types: ['def', 'atk'], need: [1, 3], text: 'Thorns {v}\u22121 (the 1st a turn)', dn: { add: -1, text: 'Thorns {v}\u22122 (the 1st a turn)' },  up: { add: 1, text: 'Thorns {v} (the 1st a turn)' }, up2: { need: [1, 4] } },
    mace:     { name: 'Grudge Mace', icon: 'mace', kind: 'atk', need: [2, 6], text: 'Deal {v} + your Grudge \u00d71.25', dn: { need: [3, 6] },  up: { need: [1, 6] }, up2: { add: 2, text: 'Deal {v}+2 + your Grudge \u00d71.25' } },
    bash:     { name: 'Shove Shield', icon: 'bash', kind: 'atk', types: ['atk', 'def'], need: [1, 3], text: 'Block {v}, then deal your block. Half of it is used up', dn: { add: -1, text: 'Block {v}, then deal your block \u22121. Half of it is used up' },  up: { need: [1, 4] }, up2: { add: 2, text: 'Block {v}, then deal your block +2. Half of it is used up' } },
    // Taunt (kit): the foe's next move is an attack. A Guard, Roar, Brew or Hex turns into its first attack (no status).
    // Rests 2 turns (D.COOL): a Taunt every turn made the Guardian win 80-90% (tools/dice-sim.js).
    taunt:    { name: 'Taunt', icon: 'taunt', kind: 'def', types: ['def', 'atk'], quest: true, need: [1, 3], cool: true, sx: [1, 2], lines: ['1\u20132: the foe must attack next, Thorns +1', 'A 3: the foe must attack next, Grudge +1'] },
    // Guardian rewards (D.GPOOL, D.GRARE). Shown names after the name check: Hide Coat (design: Iron Skin, our own
    // artifact's name), Get Even (design: Spite), Hit Back (design: Retaliate).
    hide:     { name: 'Hide Coat', icon: 'hide', kind: 'def', need: 'odd', text: 'Block {v}+1, Grudge +1', up: { add: 1, text: 'Block {v}+2, Grudge +1' } },   // v1.36.0 (#4): was Buckler's twin (4-6: block +1)
    hold:     { name: 'Hold Fast', icon: 'hold', kind: 'def', need: [4, 6], sx: [1, 5], lines: ['4\u20135: block 3; up to 6 block you keep stays', 'A 6: block 5; up to 3 block you keep stays'], up: { need: [3, 6], lines: ['3\u20135: block 3; up to 6 block you keep stays', 'A 6: block 5; up to 3 block you keep stays'] } },
    spite:    { name: 'Get Even', icon: 'spite', kind: 'atk', need: [1, 4], sx: [1, 2], lines: ['1\u20132: deal {v} + half your Grudge (you keep it)', '3\u20134: deal {v}+2, Grudge +2'], up: { add: 1, lines: ['1\u20132: deal {v}+1 + half your Grudge (you keep it)', '3\u20134: deal {v}+3, Grudge +2'] } },
    // v1.37.0 (issue #5): Spite Strike, the Guardian's kit spender in place of the Cleaver (Hit Back stays the rarer, stronger one).
    sstrike:  { name: 'Spite Strike', icon: 'sstrike', kind: 'atk', need: [1, 4], text: 'Spend all Grudge: deal 2 for each', up: { need: [1, 5] } },
    // v1.37.0 (issue #7) Archer Weak cards. Shown names after the name check: Snag Shot (design: Hamstring, a WoW
    // skill), Wear Down (design: Bleed Out, a Flesh and Blood card), Burr Arrow (design: Pin Down, a Divinity and Guild Wars skill).
    snag:     { name: 'Snag Shot', icon: 'snag', kind: 'atk', types: ['atk', 'def'], need: [1, 3], text: 'Deal {v}+1, foe Dazed +2', up: { add: 1, text: 'Deal {v}+1, foe Dazed +3' } },
    prey:     { name: 'Prey Shot', icon: 'prey', kind: 'atk', need: [4, 6], text: 'Deal {v}+2, 3 more if the foe is Dazed', up: { need: [3, 6] } },
    wear:     { name: 'Wear Down', icon: 'wear', kind: 'atk', need: [1, 6], text: 'Deal {v} + 2 for each foe Dazed, then Dazed \u22122', up: { add: 2, text: 'Deal {v}+2 + 2 for each foe Dazed, then Dazed \u22122' } },
    burr:     { name: 'Burr Arrow', icon: 'burr', kind: 'atk', types: ['atk', 'def'], need: [1, 2], text: 'Deal {v}+1, foe Dazed +1, its next attack hits once fewer', up: { need: [1, 3] } },
    retaliate: { name: 'Hit Back', icon: 'retaliate', kind: 'atk', need: [1, 3], text: 'Spend all Grudge: deal 3 for each', up: { need: [1, 6] } },
    bramble:  { name: 'Bramble Wall', icon: 'bramble', kind: 'def', types: ['def', 'atk'], need: [3, 6], sx: [1, 4], lines: ['3\u20134: block {v}, Thorns +3', '5\u20136: block {v}, Thorns stop fading'], up: { add: 1, lines: ['3\u20134: block {v}, Thorns +4', '5\u20136: block {v}+1, Thorns stop fading'] } },   // v1.36.0 (#4): 5-6 was block it, Thorns +1 (Tower's twin)
    unbreak:  { name: 'Unbreakable', icon: 'unbreak', kind: 'def', need: [4, 6], once: true, text: 'Each hit of the next move deals 1 at most', up: { need: [3, 6] } },
    // ---- v1.33.0 two-dice cards (duo): the 1st die waits on the card, the 2nd must make the pair with it; then the card
    // works with both (a: the 1st, b: the 2nd; {t}: their total). duo k: 'sum' (lo..hi total), 'pair' (same number),
    // 'run' (two in a row). One pair a turn. Shared ones (D.SHARED) are in every class's pool.
    blow2:    { name: 'Heave', icon: 'blow2', kind: 'atk', need: [1, 6], duo: { k: 'any' }, text: 'Any 2 dice: deal the total +1', up: { add: 2, text: 'Any 2 dice: deal the total +3' } },   // v1.73.0 (#15): any total (was 7+)
    luck2:    { name: 'Twin Luck', icon: 'luck2', kind: 'def', need: [1, 6], duo: { k: 'pair' }, text: 'A pair: block the total', up: { add: 1, text: 'A pair: block the total +1, heal 1' } },
    eight:    { name: 'Dead Eight', icon: 'eight', kind: 'atk', need: [1, 6], duo: { k: 'sum', lo: 8, hi: 8 }, cool: true, text: 'Total 8 exactly: deal 15', up: { duo: { k: 'sum', lo: 7, hi: 8 }, text: 'Total 7 or 8: deal 15' } },   // v1.73.0 (#15): then rests 1 turn (D.COOL)
    stair:    { name: 'Stair Cut', icon: 'stair', kind: 'atk', need: [1, 6], duo: { k: 'run' }, text: 'Two in a row: hit the higher +1, twice', up: { add: 1, text: 'Two in a row: hit the higher +2, twice' } },
    ladder:   { name: 'Ladder Shot', icon: 'ladder', kind: 'atk', need: [1, 6], duo: { k: 'run' }, text: 'Two in a row: deal the total +2, through Guard', up: { add: 2, text: 'Two in a row: deal the total +4, through Guard' } },
    higharrow: { name: 'High Arrow', icon: 'higharrow', kind: 'atk', need: [1, 6], duo: { k: 'sum', lo: 9, hi: 12 }, text: 'Total 9+: hit 4, three times', up: { duo: { k: 'sum', lo: 8, hi: 12 }, text: 'Total 8+: hit 4, three times' } },   // v1.36.0 (#4): was Heave's twin (deal the total)
    sigil:    { name: 'Twin Sigil', icon: 'sigil', kind: 'util', need: [1, 6], duo: { k: 'pair' }, text: 'A pair: mana the total \u00d72, Aura 2', up: { add: 2, text: 'A pair: mana the total \u00d72, Aura 4' } },
    lowwall:  { name: 'Low Hedge', icon: 'lowwall', kind: 'def', types: ['def', 'atk'], need: [1, 6], duo: { k: 'sum', lo: 2, hi: 5 }, text: 'Total 5 or less: block 5, Thorns +2', up: { duo: { k: 'sum', lo: 2, hi: 6 }, text: 'Total 6 or less: block 5, Thorns +2' } },
    // ---- v1.58.0 Druid. The Grove card (one id a beast: the run's weapon). grove: takes up to 2 dice a turn, any face;
    // their pips add up (f.grove); at D.groveNeed(s) you transform (D.transform). dn: the '-' beast (weaker boost, D.BOOST).
    bear:     { name: 'Bear', icon: 'bear', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Bear', dn: { text: 'Grove: add {v}. At 12: the Bear-' } },
    wolf:     { name: 'Wolf', icon: 'wolfb', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Wolf', dn: { text: 'Grove: add {v}. At 12: the Wolf-' } },
    wyvern:   { name: 'Wyvern', icon: 'wyvern', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Wyvern', dn: { text: 'Grove: add {v}. At 12: the Wyvern-' } },
    owl:      { name: 'Owl', icon: 'owl', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Owl', dn: { text: 'Grove: add {v}. At 12: the Owl-' } },
    // v1.70.0 Magician: the run's weapon card (never placed: the fight is two zones a turn, D.playHand). dn: Hands- (v1.82.0: Zone B hits 1 less).
    hands:    { name: 'Hands', icon: 'hands', kind: 'atk', need: [1, 6], per: 0, text: 'Two zones of 5 a turn', dn: { text: 'Two zones of 5 a turn; Zone B hits 1 less' } },
    // v1.94.0 the Armsmaster: its card (never placed) and the Spell box (no well, no mana).
    arms:  { name: 'Armsmaster', icon: 'long', kind: 'atk', need: [1, 6], per: 0, text: 'Four boxes of four forms' },
    ujolt: { name: 'Jolt', icon: 'spark', kind: 'atk', need: [1, 6], text: 'Deal {v}+1' },
    usap:  { name: 'Sap', icon: 'sap', kind: 'def', types: ['def', 'atk'], need: [1, 6], text: '1\u20132: foe Dazed 1; 3\u20134: foe Dazed 2' },
    uward: { name: 'Ward', icon: 'ward', kind: 'def', need: [1, 6], text: 'Block {v}+2' },
    ucold: { name: 'Cold Hand', icon: 'chill', kind: 'def', need: [1, 6], text: 'Chill +1 (a 4: +2)' },
    // Druid kit. Seed: a quest item (Ripe Grove), so no +.
    claw:     { name: 'Claw', icon: 'claw', kind: 'atk', need: [4, 6], text: 'Deal {v}', up: { need: [3, 6] } },
    twig:     { name: 'Twig Fence', icon: 'twig', kind: 'def', need: [1, 3], text: 'Block {v}', up: { need: [1, 4] } },
    seed:     { name: 'Seed', icon: 'seed', kind: 'util', need: [1, 6], once: true, quest: true, groveOpen: true, text: 'Add 4 to the Grove (not on turn 1)' },
    // Druid pool (D.DPOOL / D.DRARE). rest: more while the Grove rests; groveOpen: only while it is open.
    roottap:  { name: 'Root Tap', icon: 'roottap', kind: 'atk', need: [1, 3], text: 'Deal {v}+1. Grove open: also add {v} to it', up: { need: [1, 4] } },
    stagram:  { name: 'Stag Ram', icon: 'stagram', kind: 'atk', need: [5, 6], text: 'Deal {v}+2. Grove resting: 2 more', up: { add: 1, text: 'Deal {v}+3. Grove resting: 2 more' } },
    fernwrap: { name: 'Fern Wrap', icon: 'fernwrap', kind: 'def', need: 'odd', text: 'Block {v}+1. Grove resting: 2 more', up: { add: 1, text: 'Block {v}+2. Grove resting: 2 more' } },
    denrest:  { name: 'Den Rest', icon: 'denrest', kind: 'def', need: [1, 3], text: 'Block {v}+2. Grove resting: it opens 1 turn sooner', up: { add: 1, text: 'Block {v}+3. Grove resting: it opens 1 turn sooner' } },
    seedpod:  { name: 'Seed Pod', icon: 'seedpod', kind: 'util', need: [1, 6], duo: { k: 'sum', lo: 2, hi: 12 }, groveOpen: true, text: 'Add both dice +1 to the Grove', up: { add: 2, text: 'Add both dice +3 to the Grove' } },
    nettle:   { name: 'Nettle Lash', icon: 'nettle', kind: 'atk', need: 'even', text: 'Deal {v}, burn 1. Grove resting: burn 2', up: { add: 1, text: 'Deal {v}+1, burn 1. Grove resting: burn 2' } },
    greenmend: { name: 'Green Mend', icon: 'greenmend', kind: 'def', need: [1, 4], groveOpen: true, text: 'Take 3 pips from the Grove: heal 3', up: { add: 1, text: 'Take 3 pips from the Grove: heal 4' } },
    thistle:  { name: 'Thistle Dust', icon: 'thistle', kind: 'def', need: [1, 2], text: 'Foe Dazed 2', up: { add: 1, text: 'Foe Dazed 3' } },
    // v1.77.0 belt items (D.BELT): no gear slot, no die; tap once a fight (D.useItem). The rest is the old card's text.
    shiftstep: { name: 'Shift Step', icon: 'shiftstep', kind: 'util', need: [1, 6], once: true, item: true, text: 'Grove resting: end the rest now. Grove open: add 4 to it', up: { add: 2, text: 'Grove resting: end the rest now. Grove open: add 6 to it' } },
    suddengrove: { name: 'Sudden Grove', icon: 'suddengrove', kind: 'util', need: [1, 6], once: true, item: true, groveOpen: true, text: 'The Grove fills now: transform', up: { add: 4, text: 'The Grove fills now: transform, block 4' } },
    hoofstorm: { name: 'Hoof Storm', icon: 'hoofstorm', kind: 'atk', need: [1, 6], duo: { k: 'run' }, text: 'Two in a row: deal the total +2', up: { add: 2, text: 'Two in a row: deal the total +4' } },
    shapestrike: { name: 'Shape Strike', icon: 'shapestrike', kind: 'atk', need: [1, 6], text: 'Grove open: add {v} to it. Resting: deal {v}+2', up: { add: 1, text: 'Grove open: add {v}+1 to it. Resting: deal {v}+3' } },
    burlguard: { name: 'Burl Guard', icon: 'burlguard', kind: 'def', need: [5, 6], text: 'Block {v}+1. Grove resting: up to 4 block you keep stays', up: { add: 1, text: 'Block {v}+2. Grove resting: up to 4 block you keep stays' } },
    // ---- v1.33.0 split cards: one die, two effects by its value (lines: the two short lines the card shows) ----
    forkaxe:  { name: 'Fork Axe', icon: 'forkaxe', kind: 'atk', types: ['atk', 'def'], need: [1, 4], sx: 'odd', lines: ['Odd: deal {v}+2', 'Even: block {v}+2'], up: { add: 1, lines: ['Odd: deal {v}+3', 'Even: block {v}+3'] } },
    horn:     { name: 'Rally Horn', icon: 'horn', kind: 'util', types: ['util', 'def'], need: [1, 4], sx: [4, 4], lines: ['A 4: Fury +2', '1\u20133: block 3'], up: { add: 1, lines: ['A 4: Fury +3', '1\u20133: block 4'] } },
    // v1.71.0 Fire Sword burn cards (D.FPOOL: only Fire Sword runs, rules 3, draw them). Design names Hot Coals, Ember
    // Strike, Kindling: taken (Hot Coals: a Fire Well tree box; Ember Strike: a Steam game; Kindling: dropped twice).
    // Burn goes through arrowBurn (the fight's cap, the Torch on top); attack cards, so Fury, Mute and Bellows Mastery apply.
    coalspill: { name: 'Coal Spill', icon: 'coals', kind: 'atk', need: [1, 2], text: 'Burn 2, deal 2', up: { add: 1, text: 'Burn 3, deal 2' } },
    flarecut:  { name: 'Flare Cut', icon: 'flarecut', kind: 'atk', need: [5, 6], text: 'Deal {v}, burn 1', up: { add: 1, text: 'Deal {v}+1, burn 1' } },
    hotguard:  { name: 'Hot Guard', icon: 'hotguard', kind: 'atk', types: ['atk', 'def'], need: 'odd', text: 'Burn 1, block {v}', up: { add: 1, text: 'Burn 1, block {v}+1' } },
    forked:   { name: 'Forked Arrow', icon: 'forked', kind: 'atk', need: [1, 4], sx: 'odd', lines: ['Odd: deal {v}+3, through Guard', 'Even: deal {v}, foe Dazed 1'], up: { add: 1, lines: ['Odd: deal {v}+4, through Guard', 'Even: deal {v}+1, foe Dazed 1'] } },   // v1.36.0 (#4): odd was +2, Corrode +1 (the Acid Bow's twin)
    // v1.36.0 (#4): was Focus's twin (odd: mana +2) and Ward's (even: Aura +2). Now one line: deal the die, Shock +1 (bot check: 'make it a 4' was only mana, ~0; Aura or Chill each turn, +20 or more).
    moon:     { name: 'Moon Charm', icon: 'moon', kind: 'atk', need: [1, 4], text: 'Deal {v}, Shock +1', up: { add: 1, text: 'Deal {v}+1, Shock +1' } },
    spikebash: { name: 'Spike Bash', icon: 'spikebash', kind: 'atk', types: ['atk', 'def'], need: [1, 4], sx: [4, 4], lines: ['A 4: deal 4 + your Thorns', '1\u20133: Thorns {v}+1'], up: { add: 1, lines: ['A 4: deal 5 + your Thorns', '1\u20133: Thorns {v}+2'] } },
    // v1.95.0 (the user's ideas): two shared cards that take any die. Shake Off clears your statuses (Weak, Clumsy, Frozen,
    // Mute: the Clean Slate's four, and a card Frozen this turn thaws) and heals D.FREE.heal. Slip Free blocks D.FREE.blk
    // and frees 1 die a foe took or locked (freeDie); none: the die you put on it comes back, rolled again.
    // Design names Clean Slate (the Pip shop item) and Free Hand (Macromedia FreeHand; near Hands, Cold Hand) renamed.
    shake:    { name: 'Shake Off', icon: 'shake', kind: 'def', types: ['def', 'util'], need: [1, 6], text: 'Clear your statuses, heal ' + D.FREE.heal, up: { add: 1, text: 'Clear your statuses, heal ' + (D.FREE.heal + 1) } },
    slip:     { name: 'Slip Free', icon: 'slip', kind: 'def', types: ['def', 'util'], need: [1, 6], text: 'Block ' + D.FREE.blk + '. Free a held die, or roll this one again', up: { add: 1, text: 'Block ' + (D.FREE.blk + 1) + '. Free a held die, or roll this one again' } },
    fieldkit: { name: 'Field Kit', icon: 'fieldkit', kind: 'def', need: [1, 4], sx: 'odd', lines: ['Odd: heal half of {v}, round up', 'Even: block {v}+1'], up: { add: 1, lines: ['Odd: heal half of {v}, round up, +1', 'Even: block {v}+2'] } }   // v1.35.0: heal {v} -> half
  };
  // Mage spell numbers [base, +] (tools/dice-sim.js tunes them). siphon: [deal, heal] each.
  // v1.30.0 tuning (bot, 500 codes, L0): the design's Frost Lance 5 mana put the Oak Well at 56%: 6 now; Blood Price
  // 1 a cast with no cap left the Storm Well 8% at L3: 3 a turn at most now (D.BLOOD_MAX).
  // v1.30.0 Mage rework: Jolt 2 (Shock), Fireball 10 at full mana (+ burn 5), Fire Coat Aura, Frost Lance 4,
  // Cold Crack 4 a Chill, Siphon heal 2 (+: 3).
  D.SPELL = { spark: [3, 4], hex: [2, 3], ward: [4, 6], fireball: [12, 17], lance: [5, 8], flame: [2, 4], shatter: [4, 5],
    siphon: [[3, 1], [3, 2]],   // v1.35.0: heal 2 / 3 -> 1 / 2
    focus: [2, 3], overload: [0, 3] };
  D.CHILL_MAX = 3;          // Chill on a foe (the Rune Well: 4)
  D.FIREBALL_BURN = 5;      // Fireball's burn (the cap D.FIRE_MAX holds it)
  D.FIRE_AT = [0, 13, 11];  // Fire Well + / ++: Fireball at this much mana (base: full mana)
  // Magic Quiver: the die picks the arrow. dmg: base damage (null = half the die, round up).
  D.MAGIC = [
    { lo: 1, hi: 2, name: 'Steel Arrow', dmg: 5, text: 'Deal 5 through Guard' },
    { lo: 3, hi: 4, name: 'Fire Arrow', dmg: null, plus: 2, burn: 2, text: 'Deal half +2, burn 2' },
    { lo: 5, hi: 6, name: 'Acid Arrow', dmg: 2, corrode: 2, text: 'Deal 2, Corrode +2' }   // v1.33.0: deal 5 -> 2 (too strong)
  ];
  // v1.33.0 two-dice card numbers (tools/dice-sim.js tunes them): Dead Eight's hit, Low Hedge's block, Twin Luck's heal.
  D.DUO = { eight: 15, lowwall: 5, luckHeal: 0, high: 4 };   // v1.36.0 high: High Arrow's 3 hits   // bot check: Low Hedge 7 and Twin Luck heal 2 lifted empty-tree L0 wins ~3 pts
  D.magicRow = function (v) { for (var i = 0; i < D.MAGIC.length; i++) if (v >= D.MAGIC[i].lo && v <= D.MAGIC[i].hi) return i; return -1; };
  D.CARDS = CARDS;
  // ---- v1.56.0 weapon paths: the base -> + step of a starting weapon is a pick of two paths (D.pickPath). ----
  // Path A follows the weapon tree's branch A theme, Path B its branch B (dice-meta.js M.WT). The run's g.path ('A' or
  // 'B'; none: the weapon's old path, CARDS[id].oldPath or 'A') picks up / up2 below in place of the card's old up / up2.
  // up / up2: card fields (need, per, add, tot, types, text) and fx: perks read with W(s, key) like the weapon tree's
  // (they add to it). ++ is up + up2. Caps: per never past 3 dice a turn from a path; need stays in 1-6 (cardOf); a
  // path's fx keys never use a key of its weapon tree's exclusive pair (tests/logic-dice.test.js).
  D.PATHS = {
    sword: { A: { name: 'Swing Again', up: { per: 2, fx: { swing2: 2 }, text: 'Deal {v}. A 2nd die a turn: deal it \u22122' }, up2: { fx: { swing2: -1 }, text: 'Deal {v}. A 2nd die a turn: deal it \u22121' } },
             B: { name: 'Six Smash', up: { fx: { six: 1 }, text: 'Deal {v}. A 6 deals 1 more' }, up2: { fx: { six: 1 }, text: 'Deal {v}. A 6 deals 2 more' } } },
    dual: { A: { name: 'Keen Pair', up: { fx: { keen: 1 }, text: 'Hit {v} twice. A 1: the 2nd hit +1' }, up2: { fx: { add: 1 }, text: 'Hit {v}+1, then {v}. A 1: the 2nd hit +1' } },   // v1.132.0: ++ keeps its +1 (every path step changes something)
            B: { name: 'Low Guard', up: { types: ['atk', 'def'], fx: { dlowAt: 2, dlowBlk: 1 }, text: 'Hit {v} twice. A 1 or 2 also blocks 1' }, up2: { fx: { dlowBlk: 1 }, text: 'Hit {v} twice. A 1 or 2 also blocks 2' } } },   // v1.132.0: ++ keeps its +1 block
    // v1.61.0 (issue #14): Long Toss throws harder (was: foe Weak 1, which the throw's dodge made useless).
    long: { A: { name: 'Long Toss', up: { fx: { pthrow: 3 }, text: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 9, dodge all hits, back in 6 turns' }, up2: { fx: { pthrow: 1 }, text: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 10, dodge all hits, back in 6 turns' } },
            B: { name: 'Square Stance', up: { add: 1, text: 'Deal {v}+1, block 5\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' }, up2: { tot: 6, text: 'Deal {v}+1, block 6\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' } } },
    // v1.69.0: Wide Flame's + is the need (any die, not even only), so its text says so (it read like the base card).
    fire: { A: { name: 'Wide Flame', up: { need: [1, 6], text: 'Any die, burn half of {v}; past 5, hits instead' }, up2: { fx: { fireUp: 1 }, text: 'Any die, burn half of {v}, round up; past 5, hits instead' } },
            B: { name: 'Singe Cut', up: { fx: { hit: 1 }, text: 'Burn half of {v} and hit 1; past 5, hits instead' }, up2: { fx: { hit: 1 }, text: 'Burn half of {v} and hit 2; past 5, hits instead' } } },
    // Archer, Mage, Guardian: each path is a new way to use dice or a new effect.
    short: { A: { name: 'Spill Shot', up: { need: [1, 2, 3, 4, 6], fx: { bounce: 6, bounceAdd: -1 }, text: 'Deal {v}\u22122, at least 1, twice a turn. Takes a 6 too: it spills, hits of 1 and 2' }, up2: { need: [1, 6], fx: { bounceUp: 0 }, text: 'Deal {v}\u22122, at least 1, twice a turn. Takes a 5 too. A 6 spills: hits of 1 and 2' } },   // it_84c2660a: hits of 1 and 3 -> 1 and 2 (bounceAdd -1)
             B: { name: 'Fresh Pull', up: { fx: { back12: 1 }, text: 'Deal {v}\u22122, at least 1, twice a turn. A 1 or 2 shot gives the die back, rolled again (once a turn)' }, up2: { fx: { back12: 1 }, text: 'Deal {v}\u22122, at least 1, twice a turn. A 1 or 2 shot gives the die back, rolled again (twice a turn)' } } },
    longbow: { A: { name: 'Weighted Draw', up: { fx: { moreHalf: 1 }, text: 'Deal {v}\u22121. Up to 2 more dice: each adds half itself (1 at least)' }, up2: { fx: { moreUp: 1 }, text: 'Deal {v}\u22121. Up to 2 more dice: each adds half itself, round up' } },
               B: { name: 'Stall Shot', up: { fx: { snare: 8 }, text: 'Deal {v}\u22121. Up to 2 more dice: +1 each. Once a fight, a shot of 8+ holds the foe\u2019s next move a turn' }, up2: { fx: { snare: -1 }, text: 'Deal {v}\u22121. Up to 2 more dice: +1 each. Once a fight, a shot of 7+ holds the foe\u2019s next move a turn' } } },
    cross: { A: { name: 'Spare Bolt', up: { fx: { reload: 3 }, text: 'Deal {v}\u22121, through Guard. A 6 gives you a 3 back (a new die, once a turn)' }, up2: { fx: { reload: 1 }, text: 'Deal {v}\u22121, through Guard. A 6 gives you a 4 back (a new die, once a turn)' } },
             B: { name: 'Nick Bolt', up: { fx: { bleed: 1, bleedMax: 1 }, text: 'Deal {v}\u22121, through Guard. Bleed 1: the foe takes its Bleed each time it attacks' }, up2: { fx: { bleedMax: 1 }, text: 'Deal {v}\u22121, through Guard. Bleed +1 (2 at most): the foe takes its Bleed each time it attacks' } } },
    acid: { A: { name: 'Etch Drip', up: { need: [1, 6], fx: { drip: 2 }, text: 'Odd: deal half of {v}, round down, Corrode +1. Even: Corrode +2' }, up2: { fx: { corMax: 2 }, text: 'Odd: deal half of {v}, round down, Corrode +1. Even: Corrode +2. Corrode up to 7' } },
            B: { name: 'Dull Sting', up: { fx: { numb: 5 }, text: 'Deal half of {v}, round down, Corrode +1. A 5: the foe\u2019s next attack deals 1 less a hit' }, up2: { fx: { numb: -2 }, text: 'Deal half of {v}, round down, Corrode +1. A 3 or 5: the foe\u2019s next attack deals 1 less a hit' } } },   // v1.132.0: ++ keeps the 3
    oak: { A: { name: 'Slow Root', up: { fx: { root: 1 }, text: 'Add {v}+1 as mana. The 1st die each turn gives its number as mana again next turn' }, up2: { fx: { rootAdd: 1 }, text: 'Add {v}+1 as mana. The 1st die each turn gives its number +1 as mana again next turn' } },
           B: { name: 'Ice Sprout', up: { fx: { seed4: 2 }, text: 'Add {v}+1 as mana. A 4 also gives the foe Chill +1 (twice a turn)' }, up2: { fx: { seed4: 1 }, text: 'Add {v}+1 as mana. A 4 also gives the foe Chill +1 (3 times a turn)' } } },
    firestaff: { A: { name: 'Low Embers', up: { fx: { kindle: 2 }, text: 'Add {v} as mana. Fire Coat burns 1 more. A 1 or 2 also burns the foe 1' }, up2: { fx: { kindle: 1 }, text: 'Add {v} as mana. Fire Coat burns 1 more. A 1, 2 or 3 also burns the foe 1' } },
                 B: { name: 'Scald Skin', up: { fx: { heat: 2 }, text: 'Add {v} as mana. Fire Coat burns 1 more. Aura a hit takes burns the foe: 1 for each 2' }, up2: { fx: { heat: -1 }, text: 'Add {v} as mana. Fire Coat burns 1 more. Aura a hit takes burns the foe: 1 for each 1' } } },
    rune: { A: { name: 'Rime Bite', up: { fx: { frost: 2 }, text: 'Add {v} as mana. Chill up to 4. Each attack Chill stops costs the foe 2' }, up2: { fx: { frost: 1 }, text: 'Add {v} as mana. Chill up to 4. Each attack Chill stops costs the foe 3' } },
            B: { name: 'Rune Hoard', up: { fx: { store: 2 }, text: 'Add {v} as mana. Chill up to 4. At the end of your turn, 1 Aura for each 2 mana you kept' }, up2: { fx: { store: -1 }, text: 'Add {v} as mana. Chill up to 4. At the end of your turn, 1 Aura for each mana you kept' } } },
    storm: { A: { name: 'Echo Jolt', up: { fx: { echo: 1 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Jolt each turn strikes again for half. Blood Price' }, up2: { fx: { echoUp: 1 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Jolt each turn strikes again for half, round up. Blood Price' } },
             B: { name: 'Blood Static', up: { fx: { bpHit: 2 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Blood Price each turn also hits the foe for 2. Blood Price' }, up2: { fx: { bpHit: 1 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Blood Price each turn also hits the foe for 3. Blood Price' } } },
    tower: { A: { name: 'Wall Back', up: { fx: { wallBack: 4 }, text: 'Block {v}\u22124. A 6: Thorns +1. Block left after the foe\u2019s move hits it: 1 for each 4' }, up2: { fx: { wallBack: -1 }, text: 'Block {v}\u22124. A 6: Thorns +1. Block left after the foe\u2019s move hits it: 1 for each 3' } },
             B: { name: 'Root Thorns', up: { fx: { gthorn: 1 }, text: 'Block {v}\u22124. A 6: Thorns +1. A foe move that gives you Grudge also gives Thorns +1' }, up2: { fx: { gthorn: 1 }, text: 'Block {v}\u22124. A 6: Thorns +1. A foe move that gives you Grudge also gives Thorns +2' } } },   // v1.69.0: ++ said +1 (gthorn 1 + 1)
    spiked: { A: { name: 'Thorn Store', up: { fx: { tstore: 1 }, text: 'Thorns {v}\u22121 (the 1st a turn). Thorns past the cap: half of them (round up) become block' }, up2: { fx: { tstoreG: 1 }, text: 'Thorns {v}\u22121 (the 1st a turn). Thorns past the cap: half of them (round up) become block and Grudge' } },
              B: { name: 'Set Shield', up: { fx: { brace: 1, braceBlk: 2 }, text: 'Thorns {v}\u22121 (the 1st a turn). A 1 blocks 2 instead (no Thorns)' }, up2: { fx: { brace: 1, braceBlk: 3 }, text: 'Thorns {v}\u22121 (the 1st a turn). A 1 or 2 blocks 5 instead (no Thorns)' } } },   // v1.132.0: + blocks 2 (was 3); ++ stays 5 (the user's v1.83.1 pick): braceBlk 2 + 3
    mace: { A: { name: 'Spite Mend', up: { fx: { gheal: 5 }, text: 'Deal {v} + your Grudge \u00d71.25. Heal 1 for each 5 Grudge it spends' }, up2: { fx: { gheal: -1 }, text: 'Deal {v} + your Grudge \u00d71.25. Heal 1 for each 4 Grudge it spends' } },
            B: { name: 'Grudge Guard', up: { fx: { gblk: 3 }, text: 'Deal {v} + your Grudge \u00d71.25. Block 1 for each 3 Grudge it spends' }, up2: { fx: { gblk: -1 }, text: 'Deal {v} + your Grudge \u00d71.25. Block 1 for each 2 Grudge it spends' } } },
    bash: { A: { name: 'Spike Shove', up: { fx: { shoveT: 3 }, text: 'Block {v}, then deal your block. Half of it is used up: Thorns 1 for each 3 used' }, up2: { fx: { shoveT: -1 }, text: 'Block {v}, then deal your block. Half of it is used up: Thorns 1 for each 2 used' } },
            B: { name: 'Shove Stack', up: { fx: { stack: 1 }, text: 'Block {v}, then deal your block. Half of it is used up. Each shove: later shoves this fight +1 (5 at most)' }, up2: { fx: { stack: 1 }, text: 'Block {v}, then deal your block. Half of it is used up. Each shove: later shoves this fight +2 (6 at most)' } } },
    // v1.58.0 Druid beasts: each path adds an on-transform effect (read when you transform, D.transform).
    // otDie: block for each die put in the Grove since it opened; otCor / otWeak / otBurn: the foe's Corrode / Weak / burn;
    // otImm: no Weak or Clumsy on you (1: until the Grove opens again, 2: the rest of the fight); otImmAtk: attacks +n then.
    bear: { A: { name: 'Fur Wall', up: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Bear, and block 1 for each die put in' }, up2: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Bear, and block 2 for each die put in' } },
            B: { name: 'Mauler', up: { fx: { otCor: 3 }, text: 'Grove: add {v}. At 12: the Bear, and the foe gets Corrode 3' }, up2: { fx: { otCor: 1 }, text: 'Grove: add {v}. At 12: the Bear, and the foe gets Corrode 4' } } },
    wolf: { A: { name: 'Pack Bite', up: { fx: { otWeak: 3 }, text: 'Grove: add {v}. At 12: the Wolf, and the foe is Dazed 3' }, up2: { fx: { otWeak: 2 }, text: 'Grove: add {v}. At 12: the Wolf, and the foe is Dazed 5' } },
            B: { name: 'Run Down', up: { fx: { otImm: 1 }, text: 'Grove: add {v}. At 12: the Wolf; no Weak or Clumsy on you until the Grove opens' }, up2: { fx: { otImmAtk: 1 }, text: 'Grove: add {v}. At 12: the Wolf; until the Grove opens, no Weak or Clumsy and attacks +1' } } },
    wyvern: { A: { name: 'Breath', up: { fx: { otBurn: 3 }, text: 'Grove: add {v}. At 12: the Wyvern, and the foe burns 3' }, up2: { fx: { otBurn: 2, fireMax: 2 }, text: 'Grove: add {v}. At 12: the Wyvern, and the foe burns 5 (burn up to 5)' } },
              B: { name: 'Dive', up: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Wyvern, and block 1 for each die put in' }, up2: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Wyvern, and block 2 for each die put in' } } },
    owl: { A: { name: 'Far Sight', up: { fx: { otImm: 2 }, text: 'Grove: add {v}. At 12: the Owl; no Weak or Clumsy on you this fight' }, up2: { fx: { otCoal: 1 }, text: 'Grove: add {v}. At 12: the Owl; no Weak, Clumsy or Frozen on you this fight' } },
           B: { name: 'Night Hunt', up: { fx: { otWeak: 3 }, text: 'Grove: add {v}. At 12: the Owl, and the foe is Dazed 3' }, up2: { fx: { otWeak: 2 }, text: 'Grove: add {v}. At 12: the Owl, and the foe is Dazed 5' } } },
    // v1.70.0 Magician (user): Loaded, your dice never roll a 1 (++: 1 or 2); Wild, once a turn a Magic die of any face (++: twice).
    hands: { A: { name: 'Loaded', up: { fx: { kLo: 1 }, text: 'Two zones of 5 a turn. Your dice never roll a 1' }, up2: { fx: { kLo: 1 }, text: 'Two zones of 5 a turn. Your dice never roll a 1 or 2' } },
             B: { name: 'Wild', up: { fx: { kWild: 1 }, text: 'Two zones of 5 a turn. Once a turn, set one die to any number (a Magic die)' }, up2: { fx: { kWild: 1 }, text: 'Two zones of 5 a turn. Twice a turn, set one die to any number (a Magic die)' } } }
  };
  D.STACK_MAX = [0, 5, 6];   // Shove Stack: the most a shove gets (+, ++)
  D.NUMB = 1;                // Dull Sting: each hit of the next attack deals this much less
  // The old + of these weapons is closest to their Path B (an old save's + / ++ with no g.path plays B).
  D.OLD_PATH = { dual: 'B', long: 'B' };
  Object.keys(D.PATHS).forEach(function (id) {
    CARDS[id].paths = D.PATHS[id];
    delete CARDS[id].up; delete CARDS[id].up2;   // the old flat + / ++ are gone
    ['A', 'B'].forEach(function (k) {
      var p = D.PATHS[id][k], f1 = p.up.fx || {}, f2 = {}, x;
      for (x in f1) f2[x] = f1[x];
      for (x in (p.up2.fx || {})) f2[x] = (f2[x] || 0) + p.up2.fx[x];
      p.fx1 = f1; p.fx2 = f2;
    });
  });
  // The path a starting weapon plays ('A' / 'B'), or null (no + yet, not a path weapon).
  function pathOf(g) { var c = CARDS[g.id]; return c.paths && g.up && !g.dn ? (g.path === 'A' || g.path === 'B' ? g.path : D.OLD_PATH[g.id] || 'A') : null; }
  D.pathOf = pathOf;
  // The path perks of the run's weapon now (null: none).
  function pfx(s) {
    var g = s && s.gear && s.gear[0];
    if (!g || g.id !== s.weapon) return null;
    var k = pathOf(g);
    return k ? (upLv(g) === 2 ? CARDS[g.id].paths[k].fx2 : CARDS[g.id].paths[k].fx1) : null;
  }
  D.pathFx = pfx;
  D.START_GEAR = ['sword', 'shield', 'cleaver', 'torch'];
  // Reward pool, in this order for every code (APPEND ONLY).
  D.POOL = ['daggers', 'hammer', 'spear', 'bow', 'buckler', 'herbs', 'coin', 'stone', 'net', 'bomb', 'fang', 'thorns', 'blow2', 'luck2', 'fieldkit', 'stair', 'forkaxe', 'horn'];   // v1.33.0: + two-dice and split cards
  // v1.71.0 Fire Sword runs (rules 3) draw from the Warrior pool plus its three burn cards (APPEND ONLY). Other
  // Warrior weapons and older codes keep D.POOL. D.FTUNE: Coal Spill's burn, Flare Cut's burn, Hot Guard's burn and block.
  D.FPOOL = D.POOL.concat(['coalspill', 'flarecut', 'hotguard']);
  D.FTUNE = { coal: 2, coalHit: 2, flare: 1, gburn: 1, gblk: 0 };
  D.warPool = function (s) { return s.weapon === 'fire' && (s.rules || 1) >= 3 ? D.FPOOL : D.POOL; };
  // Rare gear: what an elite drops, already upgraded (+).
  D.RARE = ['daggers', 'hammer', 'bomb', 'fang', 'net', 'thorns', 'eight'];
  // Archer runs (v1.23.0) draw from their own pools instead (APPEND ONLY). A keyed chest gives
  // the Archer rare gear (not upgraded); an elite gives it upgraded. Warrior runs are unchanged.
  // Archer reward numbers (tuned with tools/dice-sim.js): extra damage a hit (Quick Shot, Fire Arrow),
  // extra block (Cloak), Mark's bonus, Sling Stone's damage.
  D.TUNE = { quick: 3, fire: 3, cloak: 2, mark: 4, sling: 1, volley: 4, dagger: 2, moon: 0, snag: 2, snagAdd: 1, prey: 3, preyAdd: 2, wear: 2, wearCut: 2, burrAdd: 1, lens: 1 };   // v1.36.0 dagger: Twin Daggers' +; moon: Moon Charm's hit +
  // v1.37.0 Weak cards (issue #7): Snag Shot Weak +snag, deals the die +snagAdd; Prey Shot the die +preyAdd, +prey more on a Weak foe; Wear Down
  // the die + wear a Weak turn, then Weak -wearCut; Burr Arrow the die +burrAdd. Bot tuning (200 codes): with Weak alone (the design) the
  // four were duds for the bot and the Archer fell 7-17 points (L0 empty), so each one hits too.
  D.WEAK_MAX = 6;           // v1.37.0: foe Weak stacks in turns up to this
  // Weak bands (your Weak): Weak N takes N/2 (round up) off each of your hits: 1-2 -1, 3-4 -2, 5-6 -3. It adds up, D.WEAK_MAX at most.
  D.weakCut = function (n) { return n > 0 ? Math.ceil(Math.min(n, D.WEAK_MAX) / 2) : 0; };
  // v1.92.0 foe Weak (the user's rule): each hit of a Weak foe deals D.FOE_WEAK % less, the cut rounded to the nearest
  // (a half rounds up), 1 at least on a hit of 2 or more (a 1 stays 1). Its Weak number is only the moves it lasts (D.WEAK_MAX at most).
  D.FOE_WEAK = 30;
  D.foeWeakCut = function (n) { return n >= 2 ? Math.max(1, Math.round(n * D.FOE_WEAK / 100)) : 0; };
  D.foeWeakSay = ' (hits \u2212' + D.FOE_WEAK + '%)';   // the previews' words for it
  // Your Weak: adds up to D.WEAK_MAX (was: the longer of the two).
  function youWeak(f, n) { f.weak = Math.min(D.WEAK_MAX, (f.weak || 0) + n); }
  D.APOOL = ['quick', 'cloak', 'firearrow', 'mark', 'herbs', 'split', 'sling', 'blow2', 'luck2', 'fieldkit', 'ladder', 'forked', 'snag', 'prey', 'wear', 'burr'];   // v1.37.0: + the Weak cards
  D.ARARE = ['volley', 'smoke', 'quiver', 'magic', 'higharrow'];
  // Mage runs (v1.26.0, APPEND ONLY): their own pools, like the Archer's (a keyed chest: rare, not upgraded).
  // v1.30.0: Barrier gone, Fire Coat and Cold Crack in; Jolt and Sap too (each well starts with other spells).
  D.MPOOL = ['chill', 'lance', 'arc', 'flame', 'focus', 'siphon', 'herbs', 'shatter', 'spark', 'hex', 'luck2', 'fieldkit', 'sigil', 'moon'];   // v1.33.0: no Heave (d4: a 7+ total is rare)
  D.MRARE = ['fireball', 'mirror', 'overload', 'echo'];
  // Guardian runs (v1.28.0, APPEND ONLY): their own pools (a keyed chest: rare, not upgraded). Buckler is shared.
  D.GPOOL = ['hide', 'hold', 'spite', 'herbs', 'buckler', 'blow2', 'luck2', 'fieldkit', 'lowwall', 'spikebash'];
  D.GRARE = ['retaliate', 'bramble', 'unbreak'];
  // v1.58.0 Druid runs (APPEND ONLY): their own pools (a keyed chest: rare, not upgraded). Buckler is shared.
  D.DPOOL = ['roottap', 'stagram', 'fernwrap', 'denrest', 'seedpod', 'nettle', 'greenmend', 'thistle', 'shiftstep', 'herbs', 'buckler', 'blow2', 'luck2', 'fieldkit'];
  D.DRARE = ['suddengrove', 'hoofstorm', 'shapestrike', 'burlguard'];
  // Which class a card belongs to (v1.23.0, for the icon tint): '' = shared (Herbs).
  // v1.33.0: shared cards (every class's pool), shown untinted like Herbs.
  D.SHARED = ['herbs', 'blow2', 'luck2', 'fieldkit', 'shake', 'slip'];
  D.cardCls = function (id) {
    if (D.SHARED.indexOf(id) >= 0 || !CARDS[id]) return '';
    if (id === 'eight' || id === 'stair' || id === 'forkaxe' || id === 'horn') return 'warrior';
    if (isHands(id)) return 'magician';
    if (isBeast(id) || D.CLASSES[4].kit.indexOf(id) >= 0 || D.DPOOL.indexOf(id) >= 0 && id !== 'buckler' || D.DRARE.indexOf(id) >= 0) return 'druid';
    if (isShield(id) || id === 'taunt' || id === 'sstrike' || D.GPOOL.indexOf(id) >= 0 && id !== 'buckler' || D.GRARE.indexOf(id) >= 0) return 'guardian';
    if (id === 'sigil' || id === 'moon') return 'mage';
    if (isBow(id) || D.CLASSES[1].kit.indexOf(id) >= 0 || D.APOOL.indexOf(id) >= 0 || D.ARARE.indexOf(id) >= 0) return 'archer';
    if (CARDS[id].spell || CARDS[id].well || id === 'focus') return 'mage';
    return 'warrior';
  };

  // g.up: false, true (+) or 2 (++, v1.25.0: only a starting weapon, after the floor 2 boss).
  // v1.33.0 g.dn: the starting weapon's '-' (Sword-): CARDS[id].dn changes, level 0. A boss beaten lifts it to base.
  function upLv(g) { return g.dn || CARDS[g.id].quest ? 0 : g.up === 2 && (CARDS[g.id].up2 || CARDS[g.id].paths) ? 2 : g.up ? 1 : 0; }
  D.upLv = upLv;
  // s (optional): the run, for the hero tree's card text.
  function cardOf(g, s) {
    var c = CARDS[g.id], lv = upLv(g), u = {}, k, dn = !!(g.dn && c.dn);
    if (dn) for (k in c.dn) u[k] = c.dn[k];
    // v1.56.0: a path weapon's + and ++ come from its path (D.PATHS), not c.up / c.up2.
    var pk = lv ? pathOf(g) : null, pth = pk ? c.paths[pk] : null, per0 = u.per || c.per || 1;
    if (lv) for (k in (pth ? pth.up : c.up)) if (k !== 'fx') u[k] = (pth ? pth.up : c.up)[k];
    if (lv === 2) for (k in (pth ? pth.up2 : c.up2)) if (k !== 'fx') u[k] = k === 'add' && pth ? (u.add || 0) + pth.up2.add : (pth ? pth.up2 : c.up2)[k];
    var need = u.need || c.need, per = u.per || c.per || (c.spell ? 99 : 1);
    if (pth && per > per0) per = Math.max(per0, Math.min(3, per));   // a path never makes more than 3 dice a turn (with the tree: below)
    // v1.32.0 trees: the weapon tree widens the run's weapon (lo, hi) and adds uses a turn (per); Quick Draw caps a
    // Long Bow shot at 2 dice; Coat of Flames; Big Shield (class tree).
    if (wOn(s) && g.id === s.weapon) {
      if (Array.isArray(need) && need.length === 2) need = [Math.max(1, need[0] - W(s, 'lo')), Math.min(6, need[1] + W(s, 'hi'))];
      per += W(s, 'per') - (W(s, 'perOff') && s.fight && s.fight.turn % 2 === 0 ? W(s, 'perOff') : 0);   // v1.132.0 perOff: that many uses fewer on even turns (Twin Vials: every other turn)
      if (pth && per > per0 + W(s, 'per')) per = Math.max(per0 + W(s, 'per'), Math.min(3, per));   // v1.56.0 cap: 3 dice a turn
    }
    if (s && g.id === 'flame') per += W(s, 'coatPer');
    // v1.58.0 Druid: Wide Grove (the Grove takes 1 more die a turn), the Owl (every card 1 more die a turn), Long Claw.
    if (s && isBeast(g.id)) per = D.GROVE_DICE + T(s, 'gdice');
    else if (s && s.fight && s.fight.owl && s.phase === 'fight' && !c.spell) per += D.boostOf(s).per || 0;
    if (s && g.id === 'claw' && T(s, 'claw3')) need = [Math.max(1, need[0] - 1), need[1]];
    if (s && g.id === 'shield' && T(s, 'shieldHi')) need = [need[0], Math.min(6, need[1] + T(s, 'shieldHi'))];
    if (s && c.well && P(s, 'wellPer')) per = Math.min(per, P(s, 'wellPer'));   // v1.33.0 Lean Spells: the well takes 2 dice a turn
    // v1.62.0 notches (D.NOTCHES, g.n): Wide / Fever Edge take one more number (low end -1, or high end +1 when the low end
    // is 1; never past 1-6); Twice / Odd Twin one more die a turn (a starting weapon: 3 dice a turn at most).
    var nt = g.n && D.NOTCHES[g.n] ? D.NOTCHES[g.n] : null;
    if (nt && nt.wide && Array.isArray(need) && need.length === 2) need = need[0] > 1 ? [need[0] - 1, need[1]] : [need[0], Math.min(6, need[1] + 1)];
    if (nt && nt.per && per < 99) per = D.weapon(g.id) ? Math.max(per, Math.min(per + nt.per, D.NOTCH_PER)) : per + nt.per;
    var lines = u.lines || c.lines, text = u.text || c.text || (lines ? lines.join('. ') : '');
    if (lines && g.id === 'trap' && T(s, 'trap')) lines = lines.map(function (l) { return treeText('trap', lv, s, l); });   // v1.137.1 Long Trap: the fight card's line said Dazed 2
    if (g.id === 'long' && wOn(s) && g.id === s.weapon) text = longText(s, text, u.add || 0);
    if (wOn(s) && g.id === s.weapon) text = capText(s, text, pth ? (lv === 2 ? pth.fx2 : pth.fx1) : null);   // v1.161.0 (#94): the real caps (tree + this card's path add up)
    if (pth) text = pth.name + ': ' + text.charAt(0).toLowerCase() + text.slice(1);   // v1.56.0: the path's name leads the text
    return { id: g.id, up: !!g.up && !dn && !c.quest, dn: dn, low: !!u.low, lv: lv, path: pk, pathName: pth ? pth.name : '', name: c.name + (dn ? '-' : lv === 2 ? '++' : lv ? '+' : ''), duo: u.duo || c.duo || null, lines: lines || null, icon: c.icon, kind: c.kind, types: (u.types || c.types || [c.kind]).slice(),
      need: need, per: per, once: !!c.once, add: u.add || 0, tot: u.tot || c.tot || 0, two: !!c.two, many: !!c.many, cool: c.cool ? D.COOL[g.id] - coolCut(s, g.id) : 0,
      rest: c.cool ? (c.rest || D.COOL[g.id] - 1) - coolCut(s, g.id) : 0,   // shown 'rests N': the turns it cannot be used (cool 3 = rests 2)
      // v1.26.0 Mage: a spell (cost, all: all mana), the well. v1.30.0: bolt (lightning), full (Fireball), half (Recast).
      grove: !!c.grove, groveOpen: !!c.groveOpen, spell: !!c.spell, cost: u.cost != null ? u.cost : c.cost || 0, all: !!c.all, well: !!c.well, bolt: !!c.bolt, full: !!c.full, half: !!c.half, sp: spellNums(g.id, lv),
      notch: nt ? g.n : null,   // v1.62.0
      text: treeText(g.id, lv, s, spellText(g.id, lv, text)) };
  }
  // v1.88.1: the run's Long Sword text with its tree in it (the card said 'block 5-X' with a full tree that blocks 9-X):
  // deal +add (High Guard, Low Cut, Two Stances; Square Stance's own +1), block + tot + blk (Wide Stance, High Guard),
  // throw + throw (Heavy Tip, Long Throw, Daze) + the tree's add. The same sums as the Long Sword in D.place.
  function longText(s, t, add) {
    var a = add + W(s, 'add'), b = W(s, 'tot') + W(s, 'blk'), th = W(s, 'throw') + W(s, 'add');   // the tree's add is on the throw too (edge)
    return t.replace(/eal \{v\}(\+\d+)?/, 'eal {v}' + (a ? '+' + a : ''))
      .replace(/block (\d+)\u2212\{v\}/, function (m, n) { return 'block ' + (+n + b) + '\u2212{v}'; })
      .replace(/throw it for (\d+)/, function (m, n) { return 'throw it for ' + (+n + th); });
  }
  // v1.161.0 issue #94: the weapon card said its path's cap ('Corrode up to 7') while the tree's boxes add to it (Strong
  // Acid I + II and Etch Drip++: 9). The run's weapon shows the cap it really has: Corrode, burn (Fire Sword 'past N',
  // the Wyvern's 'burn up to N') and Chill. The same sums as startFight (corCap, fireCap) and D.chillMax.
  // pf: the path perks of the card shown (a ++ preview at + shows the ++ cap), not the run's weapon now.
  function capText(s, t, pf) {
    var wt = s.wt || {}, pv = function (k) { return (wt[k] || 0) + ((pf && pf[k]) || 0); };
    var cor = D.CORRODE_MAX + pv('corMax'), fire = D.FIRE_MAX + pv('fireMax'), chill = D.chillMax(s) - W(s, 'chillMax') + pv('chillMax');
    if (s.weapon === 'wyvern') fire = Math.max(1, fire - D.WYV_BURN_CUT);
    return t.replace(/Corrode up to \d+/, 'Corrode up to ' + cor).replace(/burn up to \d+/, 'burn up to ' + fire)
      .replace(/past \d+, hits/, 'past ' + fire + ', hits').replace(/Chill up to \d+/, 'Chill up to ' + chill);
  }
  // v1.32.0 class trees: Quick Duck, Quick Trap, Quick Taunt rest 1 turn less.
  function coolCut(s, id) { return id === 'dodge' ? T(s, 'duckCool') : id === 'trap' ? T(s, 'trapCool') : id === 'taunt' ? T(s, 'tauntCool') : 0; }
  // v1.29.0: card text with the run's hero tree perks in it (Hot Torch, Long Trap, Low Duck).
  function treeText(id, lv, s, t) {
    if (!s || (!s.tree && !(id === 'torch' && has(s, 'lantern')))) return t;
    if (id === 'torch' && (T(s, 'torch') || has(s, 'lantern'))) return 'Burn ' + (D.TORCH_BURN + T(s, 'torch') + (has(s, 'lantern') ? 1 : 0));   // v1.161.0 Lantern +1
    if (id === 'trap' && T(s, 'trap')) return t.replace('Dazed 2', 'Dazed ' + (2 + T(s, 'trap')));
    if (id === 'dodge' && T(s, 'duck')) return 'Dodge one hit of the next move, block ' + ((lv ? 1 : 0) + T(s, 'duck'));
    return t;
  }
  function spellNums(id, lv) { var n = D.SPELL[id]; return n ? n[lv ? 1 : 0] : null; }
  function spellText(id, lv, t) {
    var n = spellNums(id, lv);
    if (n == null) return t;
    return t.replace(/\{a\}/g, String(Array.isArray(n) ? n[0] : n)).replace(/\{b\}/g, String(Array.isArray(n) ? n[1] : ''));
  }
  D.card = cardOf;
  // Herbs (v1.31.0): what die v heals as the n-th die on it this turn (1: half, round up, + its add; 2: 1).
  D.herbsHeal = function (cd, v, n) { return n === 1 ? Math.ceil(v / 2) + cd.add : 1; };
  // Card types (v1.24.0): the strip and tags on every gear card. A card can be two.
  D.TYPES = { atk: { name: 'Attack' }, def: { name: 'Defense' }, util: { name: 'Utility' } };
  D.cardTypes = function (g) { return cardOf(typeof g === 'string' ? { id: g } : g).types; };
  D.typesText = function (g) { return D.cardTypes(g).map(function (t) { return D.TYPES[t].name; }).join(' and '); };
  D.needText = function (need) {
    if (!need) return '';   // a spell (v1.26.0) takes no die
    if (Array.isArray(need) && need.length > 2) return need[0] === 1 && need[1] === 3 ? '1,3+' : need.join() === '1,2,3,4,6' ? '1\u20134,6' : need.join(',');   // v1.56.0 Spill Shot
    if (need === 'odd') return 'odd';
    if (need === 'even') return 'even';
    if (need === 'even4') return '4,6';   // v1.33.0 Fire Sword-
    if (need[0] === 1 && need[1] === 6) return 'any';
    if (need[0] === need[1]) return String(need[0]);
    if (need[1] === 6) return need[0] + '+';
    return need[0] + '\u2013' + need[1];
  };
  D.fits = function (need, v) {
    if (!need) return false;
    if (need === 'odd') return v % 2 === 1;
    if (need === 'even') return v % 2 === 0;
    if (need === 'even4') return v === 4 || v === 6;
    if (Array.isArray(need) && need.length > 2) return need.indexOf(v) >= 0;
    return v >= need[0] && v <= need[1];
  };
  // What a card says now: {v} becomes the die on it, or stays as the letter.
  D.cardText = function (g, v, s) {
    var c = cardOf(g, s), t = c.text.replace(/\{v\}/g, v == null ? 'X' : String(v));
    return t + (s && s.gear && s.gear.indexOf(g) >= 0 ? D.cardExtra(s, g) : '');
  };
  // v1.39.0: a held card's quest line ('. Quest: Floor 2 elite: lights your weapon', or '. Quest failed') and, on the
  // starting weapon, its weapon mods ('. Lit: each use first breaks 2 of the foe\u2019s guard').
  D.cardExtra = function (s, g) {
    var out = '', q = D.questOfGear(s, g.id);
    if (q) out += '. ' + D.questLine(q);
    if (g === s.gear[0] && D.locked(s, 0)) (s.wmod || []).forEach(function (m) { if (D.WMODS[m]) out += '. ' + D.WMODS[m].name + ': ' + D.WMODS[m].text.charAt(0).toLowerCase() + D.WMODS[m].text.slice(1); });
    if (g.n && D.NOTCHES[g.n]) out += '. ' + D.notchLine(g.n);   // v1.62.0
    return out;
  };
  // v1.33.0 split cards: the two short lines ({v}: X), or null.
  D.cardLines = function (g, s) {
    var c = cardOf(g, s);
    return c.lines ? c.lines.map(function (t) { return t.replace(/\{v\}/g, 'X'); }) : null;
  };
  // v1.33.0: what a weapon's '-' takes away, in words (How to play, the glossary).
  D.MINUS = { bear: 'Boosts +2, not +3 / +4.', wolf: 'Boosts: attacks +2, not twice.', wyvern: 'Boosts: burn 1; a block card blocks 1 more (no half hit).', owl: 'The Owl: 1 free re-roll a turn only.', sword: 'Deals the die \u22121.', dual: 'Takes 1\u20132, not 1\u20134.', long: 'Takes 1\u20134; blocks 4 minus the die.', fire: 'Takes 4 or 6 (no 2).',
    short: 'Takes 1\u20133, not 1\u20134.', longbow: 'Up to 2 dice a shot, not 3.', cross: 'Takes 5+, not 4+.', acid: 'Deals half, round down, \u22121.',
    oak: 'No +1 mana a die.', firestaff: 'Fire Coat burns no more.', rune: 'Chill up to 3, not 4.', storm: 'Only Jolt costs 1 less (not Arc).',
    tower: 'Takes 5\u20136, not 4\u20136.', spiked: 'Thorns the die \u22122, not \u22121.', mace: 'Takes 3\u20136, not 2\u20136.', bash: 'Deals your block \u22121.', hands: 'Zone B hits 1 less.' };
  D.minusText = function (id) { return D.MINUS[id] || ''; };
  // Which line of split card id a die v uses (0: the 1st, 1: the 2nd).
  // sx: 'odd' (odd: line 1) or [lo, hi] (in it: line 1). g: a card or its id.
  D.splitLine = function (g, v) { var x = CARDS[typeof g === 'string' ? g : g.id].sx; return (x === 'odd' ? v % 2 === 1 : v >= x[0] && v <= x[1]) ? 0 : 1; };
  // The run's dice in words: '4 dice', or '4 d6 + 1 d4' once they differ.
  D.diceWords = function (s) {
    var ds = D.diceSides(s), n4 = ds.filter(function (x) { return x === 4; }).length, n6 = ds.length - n4;
    if (!n4 || !n6) return ds.length + (ds.length === 1 ? ' die' : ' dice') + (n4 && D.sides(s) !== 4 ? ' (d4)' : '');
    return n6 + ' d6 + ' + n4 + ' d4';
  };
  // v1.33.0 two-dice cards: the cost box ('9+ total', 'pair', 'in a row', '8 total', '5\u2212 total', 'any 2').
  D.duoText = function (duo) {
    if (!duo) return '';
    if (duo.k === 'pair') return 'pair';
    if (duo.k === 'run') return 'in a row';
    if (duo.k === 'any') return 'any 2';
    if (duo.lo === duo.hi) return duo.lo + ' total';
    if (duo.hi >= 12) return duo.lo + '+ total';
    if (duo.lo <= 2) return duo.hi + '\u2212 total';
    return duo.lo + '\u2013' + duo.hi + ' total';
  };
  // Do dice a and b make two-dice condition duo?
  D.duoWords = function (duo) {
    if (duo.k === 'pair') return 'a pair (two of the same)';
    if (duo.k === 'run') return 'two in a row (like 3 and 4)';
    if (duo.k === 'any') return 'any two dice';
    if (duo.lo === duo.hi) return 'a total of ' + duo.lo;
    if (duo.hi >= 12) return 'a total of ' + duo.lo + ' or more';
    if (duo.lo <= 2) return 'a total of ' + duo.hi + ' or less';
    return 'a total of ' + duo.lo + ' to ' + duo.hi;
  };
  // Take back the die waiting on two-dice card c (v1.33.0). Returns the die index, or -1.
  D.unwait = function (s, c) {
    var f = s.fight, d = f && f.wait ? f.wait[c] : null;
    if (d == null || !f.dice[d]) return -1;
    f.dice[d].on = -1; delete f.wait[c];
    return d;
  };
  D.waiting = function (f, c) { return f && f.wait && f.wait[c] != null ? f.wait[c] : -1; };
  D.duoFits = function (duo, a, b) {
    if (duo.k === 'pair') return a === b;
    if (duo.k === 'run') return Math.abs(a - b) === 1;
    if (duo.k === 'any') return true;   // v1.73.0 Heave
    return a + b >= duo.lo && a + b <= duo.hi;
  };

  // ---- artifacts: passive, no gear slot, up to 5. From elites, bosses and keyed chests. ----
  var ARTS = {
    rabbit:   { name: 'Rabbit Foot', text: 'Your first die each turn is 1 higher.' },
    boots:    { name: 'Thick Boots', text: 'Block 1 at the start of each turn.' },
    spare:    { name: 'Spare Die', text: 'A re-rolled die is never below ' + D.SPARE_MIN + ' (works at level 3 too).' },   // v1.39.0 (#8): was one more re-roll
    // v1.32.0: 'your weapon' (was: sword or bow): the Fire Sword's burn + hits, the Grudge Mace and the Shove Shield count too.
    wolf:     { name: 'Wolf Tooth', text: 'Heal 1 when your weapon deals 6 or more, once a turn.' },
    goldtooth: { name: 'Gold Tooth', text: '40% more gold from battles.' },
    spyglass: { name: 'Spyglass', text: 'See the foe\u2019s move after next.' },
    edge:     { name: 'Oiled Edge', text: 'Your sword or bow deals 1 more (a Fire Sword burns 1 more).' },
    lantern:  { name: 'Lantern', text: 'Torch takes a die one lower (4\u20136) and burns 1 more.' },
    iron:     { name: 'Iron Skin', text: 'Block 3 on the first turn of each fight.' },
    keyring:  { name: 'Key Ring', text: 'Gives 2 keys when you take it.' },
    campkit:  { name: 'Camp Kit', text: 'Sleeping at a camp heals 6 more.' },
    // v1.39.0 quest artifact (D.QUESTS Bellows Mastery; not in any draw).
    mastery:  { name: 'Bellows Mastery', quest: true, text: 'Attacks that add burn deal 1 more on each hit (no hit: they hit for 1).' },
    bone:     { name: 'Bone Charm', text: 'Once a run, a hit that would drop you to 0 leaves you at 1.' },
    // v1.25.0 class artifacts (not in D.ART_IDS, so the seeded draws stay the same): see D.CLASS_ART.
    drum:     { name: 'Battle Drum', cls: 'warrior', text: 'Fury hits twice as hard: each stack is +2 (up to +6).' },
    prism:    { name: 'Prism Quiver', cls: 'archer', text: 'Your aimed die can go 1 up or 1 down when you use it.' },
    // v1.37.0 (issue #7): only Archer runs (rules 3) draw it, in the Lantern's place (D.AART_IDS3). Design name Hunter's Eye
    // (a Borderlands 3 skill).
    lens:     { name: 'Scout\u2019s Lens', archer: true, text: 'Archer: your bow and Archer attack cards deal 1 more on each hit to a Dazed foe.' },
    // v1.26.0 Mage: its class artifact (D.CLASS_ART) and two artifacts only Mage runs draw (D.MART_IDS).
    gem:      { name: 'Mana Pearl', cls: 'mage', text: 'Up to 7 mana you did not use carries on to the next fight.' },
    ink:      { name: 'Spell Ink', mage: true, text: 'Your first spell in each fight costs 1 less.' },
    calm:     { name: 'Still Mind', mage: true, text: 'Your Aura can go up to 18, not 12.' },
    // v1.26.0 rules 3 only (D.ART_IDS3): a shared artifact for every class.
    brace:    { name: 'Brace', text: 'When you end your turn, each die you did not use gives 1 block for the foe\u2019s move (the Mage: 1 Aura for every 2).' },
    // v1.28.0 Guardian: its class artifact (D.CLASS_ART; design name Iron Heart, renamed: Marvel's Ironheart),
    // Bark Plate (only Guardian runs draw it, D.GART_IDS) and the Tower Shield's curse.
    // v1.58.0 Druid: the class artifact and the two draws (the Oiled Edge's and the Lantern's places).
    acorn:    { name: 'Pocket Acorn', cls: 'druid', text: 'Up to 6 Grove pips you did not use carry on to the next fight.' },
    moult:    { name: 'Moult Charm', druid: true, text: 'Grove resting: block 1 at the start of each of your turns.' },
    rainbowl: { name: 'Rain Bowl', druid: true, text: 'When the Grove opens again after its rest, heal 2.' },
    // v1.70.0 Magician: its class artifact and the two artifacts only Magician runs draw (D.KART_IDS3).
    chip:     { name: 'Worn Chip', cls: 'magician', text: '1 more re-roll each turn.' },
    glove:    { name: 'Felt Glove', magician: true, text: 'Your High Card and Pair hands deal 2 more.' },
    scarf:    { name: 'Silk Scarf', magician: true, text: 'Zone A also blocks 2.' },
    // v1.82.0 (the user): Five of a Kind works twice a fight. Rare: it shows in a dud artifact pick once Worn Chip is held (offer()).
    encore:   { name: 'Encore', magician: true, text: 'Five of a Kind works twice a fight, not once.' },
    heart:    { name: 'Old Scar', cls: 'guardian', text: 'Your Grudge can go up to 15, not 10, and half of it (round down) carries on to the next fight.' },
    bark:     { name: 'Bark Plate', guardian: true, text: 'Thorns +1 at the start of each of your turns.' },
    plate:    { name: 'Heavy Plate', curse: true, text: 'Curse: your attack cards deal 1 less on each hit. Comes with the Tower Shield.' },
    // A curse on every Storm Well run.
    blood:    { name: 'Blood Price', curse: true, text: 'Curse: each spell you cast costs 1 health (3 a turn at most). Comes with the Storm Well.' },
    // v1.23.1: a curse on every Crossbow run (any level).
    crank:    { name: 'Slow Crank', curse: true, text: 'Curse: you roll 1 fewer die on the first turn of each fight. Comes with the Crossbow.' },
    // v1.33.0 dice artifacts (D.ART_IDS3, D.MART_IDS3, D.GART_IDS3: every class, rules 3).
    pebble:   { name: 'Pebble Pouch', text: 'Roll one more d4 (1\u20134) each turn.' },
    early:    { name: 'Early Die', text: 'Roll one more d6 on the first turn of each fight.' },
    // v1.41.0 (rules 3, every class): status charms (D.WARDS), Oak Wedge, Trait Breaker, Sly Die, Snail Shell.
    // Design names after the name check: Clear Charm (Pokemon's Clear Amulet is 'Clear Charm' in Japanese), Loud Bell
    // (a Lost Odyssey item), Ward Knot (a Book of Travels item), Pry Bar (a Guild Wars 2 skill), Loaded Die (a Slay the
    // Spire board game relic), Turtle Shell (a Rogue Hex relic).
    steady:   { name: 'Steady Charm', text: 'You cannot get Weak or Clumsy (Hex Touch too).' },
    coal:     { name: 'Warm Coal', text: 'Your cards cannot be Frozen.' },
    bell:     { name: 'Clang Bell', text: 'You cannot be Muted or Hexed (the Witch\u2019s Hex: one die less).' },
    knot:     { name: 'Catch Knot', text: 'The first status put on you each fight does nothing.' },
    wedge:    { name: 'Oak Wedge', text: 'Each foe\u2019s guard is ' + D.WEDGE + ' less.' },
    breaker:  { name: 'Trait Breaker', text: 'Each foe\u2019s first trait does not work.' },
    sly:      { name: 'Sly Die', text: 'Once a fight, tap a die to turn it to its top face (6, or 4 on a d4).' },
    shell:    { name: 'Snail Shell', text: 'Up to ' + D.SHELL + ' block you did not use carries on to your next turn.' },
    // v1.59.0 (rules 3, every class): see D.restFace. Design names Fresh Toss (Fresh Pull, Long Toss are ours) and New Face
    // (adding faces is the main idea of dice-builder games) dropped.
    // Foe dice (level 2+ draws only, so levels 0-1 draw as before): a die dropped on a foe die counts 2 more, once a turn.
    lancet:   { name: 'Lancet', text: 'Once a turn, a die you drop on a foe die counts 2 more.' },
    // v1.95.0 (the user's idea; every rules 3 draw, last): once a fight, a die a foe takes or locks is yours again (freeDie).
    loose:    { name: 'Loose Knot', text: 'Once a fight, the first die a foe takes or locks (Dice Thief, Sticky, Doubles, Hex, Cobweb, Bone Splinter, Swift) is yours again.' },
    restless: { name: 'Restless Die', text: 'A re-rolled die never lands on the number it had (a d4 has 3 left, a d6 5).' }
  };
  D.ARTS = ARTS;
  D.ART_IDS = ['rabbit', 'boots', 'spare', 'wolf', 'goldtooth', 'spyglass', 'edge', 'lantern', 'iron', 'keyring', 'campkit', 'bone'];
  // v1.25.0: each class has one rare artifact, offered only to it (rules 2 codes), in place of an artifact
  // pick that would show as +5 health (one you already have, or the Lantern for the Archer). See offer().
  D.CLASS_ART = { warrior: 'drum', archer: 'prism', mage: 'gem', guardian: 'heart', druid: 'acorn', magician: 'chip' };
  // v1.26.0 Mage artifact draws: the same 12 places, the Lantern and the Oiled Edge (no use to a Mage) swapped
  // for Spell Ink and Still Mind. Wolf Tooth (sword or bow) is the Mage's +5-health pick, so it shows the Mana Pearl.
  D.MART_IDS = D.ART_IDS.map(function (id) { return id === 'lantern' ? 'ink' : id === 'edge' ? 'calm' : id; });
  // v1.26.0 rules 3 draws add Brace at the end (APPEND ONLY), so rules 1 and 2 codes draw as before.
  D.ART_IDS3 = D.ART_IDS.concat(['brace', 'pebble', 'early']);   // v1.33.0 + the dice artifacts
  D.MART_IDS3 = D.MART_IDS.concat(['brace', 'pebble', 'early']);
  // v1.37.0 Archer draws (rules 3): the Lantern (no Torch, a dud) swapped for Scout's Lens, so the draws keep their places.
  D.AART_IDS3 = D.ART_IDS3.map(function (id) { return id === 'lantern' ? 'lens' : id; });
  // v1.28.0 Guardian draws (always rules 3): the Lantern (no Torch) swapped for Bark Plate. Wolf Tooth and the
  // Oiled Edge (sword or bow) are its +5-health picks, so they show Old Scar until it is held.
  D.GART_IDS3 = D.ART_IDS.map(function (id) { return id === 'lantern' ? 'bark' : id; }).concat(['brace', 'pebble', 'early']);
  // v1.41.0: 8 more for every rules 3 draw (Mute and the Witch's Hex happen in all of them). The Mage gets no Snail
  // Shell (its Aura stays between turns already, and it has no block).
  D.ARTS41 = ['steady', 'coal', 'bell', 'knot', 'wedge', 'breaker', 'sly', 'shell'];
  // v1.58.0 Druid draws (always rules 3): the Oiled Edge -> Moult Charm, the Lantern -> Rain Bowl. Wolf Tooth (the Grove
  // deals nothing) is its +5-health pick, so it shows Pocket Acorn until it is held.
  D.DART_IDS3 = D.ART_IDS.map(function (id) { return id === 'lantern' ? 'rainbowl' : id === 'edge' ? 'moult' : id; }).concat(['brace', 'pebble', 'early']);
  [D.ART_IDS3, D.AART_IDS3, D.GART_IDS3, D.DART_IDS3].forEach(function (a) { a.push.apply(a, D.ARTS41); });
  D.MART_IDS3.push.apply(D.MART_IDS3, D.ARTS41.filter(function (id) { return id !== 'shell'; }));
  // v1.59.0: the Restless Die, last in every rules 3 draw (APPEND ONLY).
  [D.ART_IDS3, D.AART_IDS3, D.GART_IDS3, D.MART_IDS3, D.DART_IDS3].forEach(function (a) { a.push('restless'); });
  // v1.70.0 Magician draws (always rules 3): the Oiled Edge -> Felt Glove, the Lantern -> Silk Scarf; the rest as every class.
  // Brace, Pebble Pouch and Early Die do nothing for it (no unused dice, always 5): duds (kDud), like Wolf Tooth for the Druid.
  D.KART_IDS3 = D.ART_IDS3.map(function (id) { return id === 'lantern' ? 'scarf' : id === 'edge' ? 'glove' : id; });
  function kDud(id) { return id === 'brace' || id === 'pebble' || id === 'early'; }
  // v1.94.0 the Armsmaster: no die to gain or re-roll, no hands.
  function aDud(id) { return id === 'pebble' || id === 'early' || id === 'spare' || id === 'chip' || id === 'encore' || id === 'glove' || id === 'scarf'; }
  // Guardian duds: picks no use to it. v1.32.0: Wolf Tooth works with the Grudge Mace and the Shove Shield (they deal damage).
  function gDud(id, s) { return (id === 'wolf' && !(s && (s.weapon === 'mace' || s.weapon === 'bash'))) || id === 'edge'; }
  function has(s, id) { return !!(s.arts && s.arts.indexOf(id) >= 0); }
  D.has = has;
  // v1.69.0: an artifact that would do nothing in this run (every reward and Bold Detour ask here): one you hold, the
  // Pebble at the dice cap, the Lantern with no Torch in your gear (the Fire Sword's kit has the Ember Fan, which takes
  // any die already; a Torch a quest used up), Wolf Tooth for a weapon that deals nothing (Mage, Druid, a Guardian
  // without the Grudge Mace or Shove Shield), the Oiled Edge for a Guardian.
  D.artDud = function (s, id) {
    return has(s, id) || (id === 'pebble' && s.dice >= D.MAX_DICE) || (id === 'lantern' && !s.gear.some(function (g) { return g.id === 'torch'; })) ||
      (id === 'wolf' && (s.cls === 'mage' || s.cls === 'druid')) || (s.cls === 'guardian' && gDud(id, s)) || (s.cls === 'magician' && !arms(s) && kDud(id)) || (arms(s) && aDud(id));   // v1.70.0 the Magician: Brace, Pebble Pouch, Early Die
  };
  // What a card takes now (the Lantern lowers the Torch by one).
  D.needOf = function (s, c) {
    var g = s.gear[c], n = cardOf(g, s).need;   // v1.32.0: s for the trees (weapon tree, Big Shield)
    if (g.id === 'torch' && has(s, 'lantern')) return [n[0] - 1, 6];
    if (arms(s) && g.box != null && g.t && D.ARMS_NEED[g.id]) return D.ARMS_NEED[g.id][g.t - 1];   // v1.134.0
    return n;
  };
  // v1.76.0 reward hints (UI only, no rule reads it): the die faces card g takes in run s, and which of them the rest of
  // your gear of the same type takes too (a block card is held against your block cards: Buckler 4-6 on Twig Fence 1-3
  // fills 4-6). skip: a gear index left out (an event's own card, or the held card an upgrade replaces).
  // The Grove and the wells take any die (a sink), so they never cover a face. A two-dice card takes a face that can
  // make its pair with some other face. null: no strip (a spell takes no die, nor the Grove or a well itself; the
  // Magician has no gear).
  function takesOf(s, g, cd, n) {
    var need = cd.need, duo = cd.duo;
    if (g.id === 'torch' && has(s, 'lantern')) need = [need[0] - 1, 6];
    return function (v) {
      if (!D.fits(need, v)) return false;
      if (!duo) return true;
      for (var w = 1; w <= n; w++) if (D.duoFits(duo, v, w)) return true;
      return false;
    };
  }
  D.faceCover = function (s, g, skip) {
    if (s.cls === 'magician') return null;
    var cd = cardOf(g, s);
    if (!cd.need || cd.grove || cd.well) return null;
    var n = Math.max.apply(null, D.diceSides(s).concat([D.sides(s)])), me = takesOf(s, g, cd, n), rest = [], faces = [];
    s.gear.forEach(function (h, i) {
      var hc = cardOf(h, s);
      var same = hc.types.some(function (x) { return cd.types.indexOf(x) >= 0; });
      if (i !== skip && same && hc.need && !hc.grove && !hc.well) rest.push(takesOf(s, h, hc, n));
    });
    for (var v = 1; v <= n; v++) faces.push({ v: v, me: me(v), gear: rest.some(function (f) { return f(v); }) });
    return { n: n, duo: cd.duo ? cd.duo.k : '', faces: faces, fills: faces.filter(function (x) { return x.me && !x.gear; }).map(function (x) { return x.v; }) };
  };

  // ---- foes ----
  // Moves: hit n (x times), guard n (block until its next move), rage n (+n to every hit),
  // heal n, hex (you roll one die less next turn). Bosses: last foe of each floor.
  function hit(n, x, name) { return { k: 'hit', n: n, x: x || 1, name: name || 'Hit' }; }
  function guard(n) { return { k: 'guard', n: n, name: 'Guard' }; }
  // Foe dice: Revive (a small guard or hit) also brings back the last summon die you cleared (D.fdRevive).
  function rev(m) { m.rev = true; if (m.k === 'guard') m.name = 'Revive'; return m; }
  // Foe dice round 2: Plant (a Time Bomb with the move), Drink (your damage this turn splits, D.drinkSplit).
  function plant(m) { m.fd = 'bomb'; m.name = 'Plant'; return m; }
  function drink(m) { m.drink = true; return m; }
  var FOES = {
    rat:      { name: 'Bog Rat', hp: 14, moves: [hit(4, 1, 'Bite'), hit(3, 1, 'Bite'), hit(5, 1, 'Bite')] },
    slime:    { name: 'Mud Slime', hp: 18, moves: [hit(3, 1, 'Slap'), guard(4), hit(5, 1, 'Slap')] },
    bat:      { name: 'Cave Bat', hp: 11, moves: [hit(2, 2, 'Bite'), hit(4, 1, 'Bite'), hit(2, 2, 'Bite')] },
    goblin:   { name: 'Goblin', hp: 16, moves: [hit(5, 1, 'Stab'), guard(3), hit(4, 1, 'Stab')] },
    toad:     { name: 'Big Toad', hp: 38, boss: true, moves: [hit(6, 1, 'Tongue'), guard(6), hit(3, 2, 'Kick'), hit(9, 1, 'Belly flop')] },
    skeleton: { name: 'Skeleton', hp: 24, moves: [hit(6, 1, 'Slash'), guard(5), hit(7, 1, 'Slash')] },
    spider:   { name: 'Cave Spider', hp: 20, moves: [hit(3, 2, 'Bite'), hit(8, 1, 'Pounce'), guard(3)] },
    ghost:    { name: 'Ghost', hp: 22, moves: [guard(7), hit(7, 1, 'Wail'), guard(5), hit(6, 1, 'Wail')] },
    orc:      { name: 'Orc', hp: 28, moves: [hit(7, 1, 'Smash'), { k: 'rage', n: 2, name: 'Roar' }, hit(6, 1, 'Smash')] },
    golem:    { name: 'Stone Golem', hp: 60, boss: true, moves: [guard(9), hit(11, 1, 'Slam'), hit(5, 2, 'Punch'), hit(7, 1, 'Stomp')] },
    knight:   { name: 'Dark Knight', hp: 38, moves: [hit(9, 1, 'Slash'), guard(8), hit(10, 1, 'Slash')] },
    witch:    { name: 'Witch', hp: 32, moves: [{ k: 'hex', name: 'Hex' }, hit(8, 1, 'Zap'), { k: 'heal', n: 7, name: 'Brew' }, hit(7, 1, 'Zap')] },
    wolf:     { name: 'Grey Wolf', hp: 30, moves: [hit(5, 2, 'Bite'), { k: 'rage', n: 1, name: 'Howl' }, hit(5, 2, 'Bite')] },
    wyrm:     { name: 'Small Wyrm', hp: 40, moves: [hit(11, 1, 'Fire'), guard(6), hit(7, 1, 'Bite')] },
    king:     { name: 'Bone King', hp: 84, boss: true, moves: [hit(7, 2, 'Strike'), guard(10), { k: 'rage', n: 2, name: 'Raise' }, hit(14, 1, 'Crush')] },
    // Foe dice (design offline-apps-design/curse-dice, 'New foes'): new foes that bring foe dice (D.FD_MOVES), from level 2
    // (D.NEW_FOES: floorMap swaps some rooms on stream 20). elite: elite rooms only. The 15 foes above keep their moves.
    blob:     { name: 'Mire Blob', hp: 19, moves: [hit(3, 1, 'Splash'), hit(5, 1, 'Slap'), guard(3)] },
    wisp:     { name: 'Frost Wisp', hp: 23, moves: [hit(6, 1, 'Chill'), guard(5), hit(7, 1, 'Chill')] },
    beetle:   { name: 'Rust Beetle', hp: 26, moves: [hit(6, 1, 'Gnaw'), guard(5), hit(7, 1, 'Gnaw')] },
    weaver:   { name: 'Web Weaver', hp: 23, moves: [hit(3, 2, 'Spin'), hit(8, 1, 'Bite'), guard(3)] },
    moth:     { name: 'Pox Moth', hp: 35, moves: [hit(8, 1, 'Dust'), guard(6), hit(10, 1, 'Dust')] },
    picker:   { name: 'Bone Picker', hp: 37, moves: [hit(6, 2, 'Peck'), hit(10, 1, 'Jab'), guard(7)] },
    hag:      { name: 'Marsh Hag', hp: 35, moves: [hit(8, 1, 'Curse'), { k: 'call', n: 0, name: 'Bog Call' }, hit(7, 1, 'Curse')] },
    herald:   { name: 'Burrow Herald', hp: 24, elite: true, moves: [{ k: 'call', n: 0, name: 'Horn' }, hit(6, 1, 'Stab'), guard(3), rev(guard(3))] },
    fweaver:  { name: 'Frost Weaver', hp: 29, elite: true, moves: [hit(4, 2, 'Web Lash'), hit(7, 1, 'Rime'), guard(5)] },
    warden:   { name: 'Rust Warden', hp: 33, elite: true, moves: [hit(7, 1, 'Grind'), hit(10, 1, 'Slam'), guard(6)] },
    matron:   { name: 'Pox Matron', hp: 44, elite: true, moves: [hit(8, 1, 'Pox'), { k: 'call', n: 0, name: 'Brew' }, { k: 'fester', n: 1, name: 'Fester' }, rev(hit(4, 1, 'Revive'))] },
    queen:    { name: 'Wasp Queen', hp: 50, boss: true, moves: [{ k: 'call', n: 0, name: 'Call' }, hit(9, 1, 'Sting'), rev(guard(4)), hit(4, 2, 'Swarm')] },
    cairn:    { name: 'Cairn Mother', hp: 62, boss: true, moves: [guard(9), hit(11, 1, 'Slam'), hit(7, 1, 'Stomp'), hit(5, 2, 'Punch')] },
    caller:   { name: 'Grave Caller', hp: 92, boss: true, moves: [{ k: 'rage', n: 2, name: 'Raise' }, hit(8, 2, 'Strike'), rev(guard(4)), hit(15, 1, 'Crush')] },
    // Foe dice round 2 (design offline-apps-design/foe-dice-2): the secret floor 4 boss (level 3 with a threat; v1.89.0, was level 5). Waste Not
    // (startFight), Time Bombs (fd on a move), Drink (drink: your damage that turn splits, D.drinkSplit). moves2: after the get-up.
    // Tuned (tools/dice-sim.js, 124 full-tree L5 + all threats runs that reached it): 37-39% win it (design aim 20-40%).
    maw:      { name: 'Drain Maw', hp: 120, boss: true, deep: true, moves: [plant(guard(10)), drink(hit(12, 1, 'Lap')), hit(28, 1, 'Bite'), drink(hit(14, 2, 'Crush'))],
                moves2: [drink(hit(12, 1, 'Lap')), plant(guard(10)), drink(hit(14, 2, 'Crush')), hit(32, 1, 'Bite')] },
    // v1.93.0 bosses-3 (design offline-apps-design/bosses-3): one more boss a floor, each with its own trait (tr, startFight adds
    // it after the drawn ones, so Trait Breaker never breaks it). In the floor's pool from level B3_LV (D.floorMap, stream 24).
    // The Pale Hour (id doom): floor 4, half the runs (D.deepMap). It never attacks: Wane drains your max health; its moves
    // block (g: block on a move that is not a guard) and put statuses and foe dice on you.
    boar:     { name: 'Bramble Boar', hp: 40, boss: true, tr: ['scorn'], moves: [hit(7, 1, 'Gore'), hit(4, 2, 'Charge'), { k: 'guard', n: 6, name: 'Root' }, hit(9, 1, 'Stomp')] },
    tortoise: { name: 'Moss Tortoise', hp: 60, boss: true, tr: ['shrug'], moves: [{ k: 'guard', n: 8, name: 'Shell up' }, hit(10, 1, 'Snap'), hit(6, 1, 'Bite'), hit(4, 2, 'Claw')] },
    kiln:     { name: 'Kiln Giant', hp: 70, boss: true, tr: ['fuse'], moves: [hit(8, 1, 'Slam'), { k: 'guard', n: 10, name: 'Bank' }, hit(5, 2, 'Swipe'), hit(12, 1, 'Crush')] },
    doom:     { name: 'The Pale Hour', hp: 110, boss: true, deep: true, tr: ['wane'], moves: [{ k: 'guard', n: 14, name: 'Veil' }, { k: 'hex', name: 'Hush', g: 8 }, { k: 'guard', n: 10, name: 'Gloom' }, { k: 'heal', n: 10, name: 'Mend', g: 6 }] },
    // The practice fight only (never in a run).
    dummy:    { name: 'Straw Dummy', hp: 12, tut: true, moves: [hit(3, 1, 'Swing'), hit(2, 1, 'Swing')] }
  };
  D.FOES = FOES;
  // v1.21.0 (rules 2 only, codes with a weapon letter): some moves also leave you a status.
  // fx[i] goes with moves[i]; the move lists and their lengths are unchanged, so maps are too.
  // weak: your hits deal 1 less; clumsy: your cards block 1 less; freeze: one card frozen
  // next turn. The number is your turns it lasts.
  D.FX = {
    rat:      [null, null, { weak: 2 }],
    slime:    [{ clumsy: 2 }, null, null],
    bat:      [null, { weak: 2 }, null],
    goblin:   [null, null, { weak: 2 }],
    toad:     [{ freeze: 1 }, null, { weak: 2 }, null],
    skeleton: [{ clumsy: 2 }, null, { weak: 2 }],
    spider:   [{ weak: 2 }, null, null],
    orc:      [null, { weak: 2 }, null],
    ghost:    [null, { freeze: 1 }, null, null],
    golem:    [null, null, { weak: 2 }, { clumsy: 2 }],
    knight:   [{ weak: 2 }, null, null],
    witch:    [null, null, null, { freeze: 1 }],
    wolf:     [null, { weak: 2 }, null],
    wyrm:     [null, null, { clumsy: 2 }],
    king:     [{ weak: 2 }, null, null, { freeze: 1 }],
    boar:     [null, { clumsy: 2 }, null, null],
    tortoise: [null, { weak: 2 }, null, null],
    kiln:     [null, null, { clumsy: 2 }, { weak: 2 }],
    doom:     [null, { weak: 2 }, null, { freeze: 1 }]
  };
  // v1.26.0 rules 3 (Mage codes, and Warrior and Archer codes with N): some floor 2 and 3 foes also Mute you
  // (one turn), and so does an elite's first hit move. Added on top of D.FX; the move lists are unchanged.
  D.FX3 = {
    spider:   [null, { mute: 1 }, null],
    ghost:    [null, null, null, { mute: 1 }],
    orc:      [null, null, { mute: 1 }],
    knight:   [null, null, { mute: 1 }],
    witch:    [null, { mute: 1 }, null, null],
    wyrm:     [{ mute: 1 }, null, null]
  };
  D.STATUS = {
    weak:   { name: 'Weak', text: 'Your hits deal less each: Weak 1\u20132 \u22121, 3\u20134 \u22122, 5\u20136 \u22123. It adds up (6 at most) and drops 1 a turn.' },
    clumsy: { name: 'Clumsy', text: 'Your cards block 1 less.' },
    freeze: { name: 'Frozen', text: 'One card is frozen this turn (the Magician: 1 re-roll fewer this turn).' },
    mute:   { name: 'Mute', text: 'For a turn: the Warrior gets and uses no Fury, the Archer cannot Aim, the Mage\u2019s well gives half mana (round up), the Guardian gets and spends no Grudge, the Magician\u2019s zones put no Burn, Chill or Dazed on the foe.' }
  };
  // The status a foe move leaves (rules 2: D.FX; rules 3: + D.FX3 and the elite's Mute), or null.
  function firstHit(id) { var mv = FOES[id].moves; for (var i = 0; i < mv.length; i++) if (mv[i].k === 'hit') return i; return -1; }
  D.fxOf = function (f, i) {
    if (fdOf(f, i)) return null;   // foe dice: the foe die instead of the status
    var a = f.fx && D.FX[f.foe] && D.FX[f.foe][i];
    if (!f.r3) return a || null;
    var o = {}, k, b = D.FX3[f.foe] && D.FX3[f.foe][i], any = false;
    if (a) for (k in a) { o[k] = a[k]; any = true; }
    if (b) for (k in b) { o[k] = b[k]; any = true; }
    if (f.elite && i === firstHit(f.foe)) { o.mute = 1; any = true; }
    return any ? o : null;
  };
  // v1.41.0 status charms: the artifact that stops each status on you. hex: the Witch's Hex move (one die less next
  // turn); Hex Touch's Weak is Weak. Catch Knot stops the first status of a fight that no charm stopped. Bitter Crown
  // (threat): a boss's statuses get past every charm and the knot. Tired Legs (threat) is a rule of the run, not a
  // status a foe puts on you: no charm stops it.
  D.WARDS = { weak: 'steady', clumsy: 'steady', freeze: 'coal', mute: 'bell', hex: 'bell' };
  // The artifact that stops status sk now ('' = none; a Catch Knot is used up).
  function ward(s, f, sk) {
    if (f.immTo >= f.turn && (sk === 'weak' || sk === 'clumsy' || (sk === 'freeze' && f.noFreeze))) { (f.warded = f.warded || []).push({ s: sk, by: 'beast' }); return 'beast'; }   // v1.58.0 Run Down, Far Sight, Flame Burst
    if (f.imm5 && (f.imm5 === 'next' || f.imm5 === sk)) { f.imm5 = sk; (f.warded = f.warded || []).push({ s: sk, by: 'showman' }); return 'showman'; }   // v1.82.0 Showman: immune
    if (f.crown) return '';
    var a = D.WARDS[sk];
    var by = a && has(s, a) ? a : has(s, 'knot') && !f.knotUsed ? 'knot' : '';
    if (by === 'knot') f.knotUsed = true;
    if (by) (f.warded = f.warded || []).push({ s: sk, by: by });   // the page's 'blocked' chips (the last foe move)
    return by;
  }
  D.ward = ward;
  D.FLOOR_FOES = [['rat', 'slime', 'bat', 'goblin'], ['skeleton', 'spider', 'ghost', 'orc'], ['knight', 'witch', 'wolf', 'wyrm']];
  D.BOSSES = ['toad', 'golem', 'king'];

  // ---- foe guard and traits (v1.31.0, every code; drawn at the start of each fight on stream 13) ----
  // Guard: block a foe gets back at the start of each of its turns (your hits break it first; the Crossbow goes
  // through it). [min, max] by floor, for a fight, an elite and a boss.
  D.GUARD = { fight: [[0, 0], [0, 1], [0, 2], [0, 2]], elite: [[0, 1], [0, 2], [1, 3], [1, 3]], boss: [[0, 1], [1, 2], [1, 2], [1, 2]] };
  // Traits: the floor (stage) picks WHICH can show, the level HOW MANY. boss: a boss trait (bosses get one, always).
  // Shown names after the name check: Bitter End (design: Last Gasp, a Magic card), Nettle Skin (design: Mirror Skin,
  // a Diablo III rune). ids stay.
  D.TRAITS = {
    dull:    { stage: 1, name: 'Dull', text: 'Your dice that show 1 do 1 less.' },
    swift:   { stage: 1, name: 'Swift', text: 'Your first turn: you roll half your dice (round down, 1 at least). The Magician: 5 of the 10 are locked.' },   // v1.91.1 issue #16 (was: it moved once before your first turn)
    greedy:  { stage: 1, name: 'Greedy', text: 'Each hit that gets past your block steals 2 gold.' },
    spiked:  { stage: 1, name: 'Spiked', text: 'Hit it with a 6 and you lose 1 health.' },
    thick:   { stage: 2, name: 'Thick', text: 'Your block from dice is 1 less.' },
    hungry:  { stage: 2, name: 'Hungry', text: 'It heals 2 after a turn you did not hurt it.' },
    grows:   { stage: 2, name: 'Grows', text: 'Its hits deal 1 more every 2 turns.' },
    hextouch: { stage: 2, name: 'Hex Touch', text: 'The first hit that gets past your block makes you Weak 1.' },
    sticky:  { stage: 3, name: 'Sticky', text: 'One die is stuck each turn: you cannot use it.' },
    doubles: { stage: 3, name: 'Doubles', text: 'Roll a pair and one of the two is lost this turn.' },
    sting:   { stage: 3, name: 'Sting', text: 'Each die you leave unused at the end of your turn costs you 1 health.' },
    gasp:    { stage: 3, name: 'Bitter End', text: 'When it dies, you lose 3 health (never below 1).' },
    tide:    { stage: 1, boss: true, name: 'Rising Tide', text: 'Its guard goes up by 1 each turn, 2 more at most.' },
    mskin:   { stage: 1, boss: true, name: 'Nettle Skin', text: 'Your first card each turn also costs you 1 health.' },
    oddeven: { stage: 2, boss: true, name: 'Odd or Even', text: 'Odd turns: your odd dice block 1 less. Even turns: your even dice deal 1 less.' },
    help:    { stage: 2, boss: true, name: 'Call Help', text: 'At half health: 6 block once, and its hits deal 1 more.' },
    rage:    { stage: 2, boss: true, name: 'Rage', text: 'Each time one of your hits deals 8 or more, its hits deal 1 more.' },
    phase:   { stage: 3, boss: true, name: 'Two Phase', text: 'At half health: guard +2, and its hits deal 1 more.' },
    thief:   { stage: 3, boss: true, name: 'Dice Thief', text: 'Every 2nd turn it takes your highest die.' },
    // Foe dice round 2: only the Grave Caller (level 3; was 4+) and the Drain Maw have it (startFight); stage 9: never drawn.
    waste:   { stage: 9, boss: true, name: 'Waste Not', text: 'Each die you could have used and left at End turn becomes a Mote (a foe die at 2) next turn. Each Mote: Guard +1 and heal 1 at the foe\u2019s move.' }
  };
  // v1.93.0 bosses-3 (design offline-apps-design/bosses-3). Signature traits (stage 9: never drawn) of the new bosses (FOES[id].tr),
  // also drawn for elites from level 2 (D.ELITE_TR, stream 13 after the old draws). Slick Hide: a floor 2 boss trait from level 2
  // (lv; on floor 3 too it walled the Magician: 4-8% beat that boss). Wind-Up: a floor 2 boss trait from level 2 (on floor 3 it took
  // turns off the Dice Thief and Two Phase draws: the Druid beat floor 3 far more). Numbers: D.B3 (boss / elite).
  D.TRAITS.scorn = { stage: 9, boss: true, name: 'Scorn', text: 'Each block card you play this turn: its hits deal 1 more on its next move (5 at most; an elite 3). Back to 0 each turn. A card that blocks and also deals damage does not count.' };
  D.TRAITS.shrug = { stage: 9, boss: true, name: 'Shrug', text: 'Only your first 3 hits each turn hurt it (an elite: 2). Each hit of a card that hits twice counts. Later hits do nothing. Burn, Thorns and bombs are not hits.' };
  D.TRAITS.fuse = { stage: 9, boss: true, name: 'Fuse', text: 'Its fuse grows 2 at each of its moves (an elite: 1). When it falls, you take the fuse, past your block: it can kill you. A boss that gets up blows it then too, and the fuse keeps burning: when it falls again you take it all.' };
  D.TRAITS.wane = { stage: 9, boss: true, name: 'Wane', text: 'It never attacks. At each of its moves your max health drops 1 (health over it goes too); Fury and Grudge get 1. Once you are at 1 health, its every move is End: a hit of 99. Heals help only up to your max health now.' };
  D.TRAITS.slick = { stage: 2, lv: 2, boss: true, name: 'Slick Hide', text: 'Its first 3 hits each fight hurt it 1 at most (after its block). It gets 2 more when it gets up.' };
  D.TRAITS.windup = { stage: 2, lv: 2, boss: true, name: 'Wind-Up', text: 'Every 4th move it also winds up: its next move is a Blow (double its biggest hit). Deal 20 damage in your turn while it winds up (burn too) and it is stunned: no Blow.' };
  D.B3 = { scorn: [5, 3], shrug: [3, 2], fuse: [2, 1], fuseKeep: true, wane: 1, end: 99, touch: 4, slick: 3, slickUp: 2, windEvery: 4, windNeed: 20, windX: 2 };
  // Elite traits (one each, level 2+): floor 1 none, floor 2 Scorn, floor 3 Fuse or Shrug.
  D.ELITE_TR = { 1: [], 2: ['scorn'], 3: ['fuse', 'shrug'] };
  D.B3_LV = { boar: 1, tortoise: 2, kiln: 3 };   // the level each new boss joins its floor's pool
  D.B3_BOSS = { 1: 'boar', 2: 'tortoise', 3: 'kiln' };
  D.TRAIT_IDS = Object.keys(D.TRAITS);
  // Traits a fight, elite and boss get at levels 0-5 (0.5: half the fights get 1). A boss also gets 1 boss trait.
  D.TRAIT_N = { fight: [0, 0.5, 1, 2], elite: [1, 1, 1, 2], boss: [0, 0, 0, 2] };   // v1.89.0: level 3 has the old level 5's (was [.., 1, 1, 2], [.., 2, 2, 2], [.., 1, 1, 2])
  D.HELP = { block: 6, rage: 1 };      // Call Help (one foe at a time in this game: a one-time block and +1 hits)
  D.PHASE_T = { guard: 2, rage: 1 };   // Two Phase (design: guard +5, hits +2: the bot lost 70-100% of those fights)
  D.RAGE_AT = 8;                       // Rage: a hit this big
  D.GASP = 3;
  D.THIEF_EVERY = 2;                   // Dice Thief: on every 2nd turn (each turn: the bot lost 85-100% of these fights)
  D.TIDE_MAX = 2;                      // Rising Tide: guard +1 a turn, this much more at most (no cap: a fight never ended; 4: Short Bow,
                                       // Acid Bow and Rune Well fights with the Big Toad ran 50+ turns)
  D.HUNGRY = 2;
  D.GREEDY = 2;
  // A fight's guard and traits (the code's own stream 13; the threats add after the draws).
  D.foeTraits = function (s, kind) {
    var r = stream(mix(s.seed, 13, s.floor, s.at)), g = D.GUARD[kind][s.floor - 1], out = { guard: 0, traits: [] };
    out.guard = g[0] + Math.floor(r() * (g[1] - g[0] + 1)) + X(s, 'guard');
    var n = D.TRAIT_N[kind][L(s)];
    if (n === 0.5) n = r() < 0.5 ? 1 : 0;
    n += X(s, 'trait');
    function pick(boss) {
      var can = D.TRAIT_IDS.filter(function (id) { var x = D.TRAITS[id]; return (x.stages ? x.stages.indexOf(s.floor) >= 0 : x.stage === s.floor) && !(x.lv > L(s)) && !!x.boss === boss && out.traits.indexOf(id) < 0; });
      if (can.length) out.traits.push(can[Math.floor(r() * can.length)]);
    }
    if (kind === 'boss') pick(true);
    for (var i = 0; i < n; i++) pick(false);
    // v1.93.0 bosses-3: an elite's own trait (level 2+), drawn after the old draws.
    var et = kind === 'elite' && L(s) >= 2 ? D.ELITE_TR[s.floor] || [] : [];
    if (et.length) out.traits.push(et[Math.floor(r() * et.length)]);
    return out;
  };
  // v1.41.0 Trait Breaker: f.off is the trait it breaks (the foe's first): it shows, struck through, and does nothing.
  function tr(f, id) { return !!(f && f.traits && f.traits.indexOf(id) >= 0 && f.off !== id); }
  D.hasTrait = tr;
  // A trait that costs you health outside the foe's move (Spiked, Nettle Skin, Bitter End): never below 1.
  function traitHurt(s, n, id, ev) { var h = Math.max(0, Math.min(n, s.hp - 1)); s.hp -= h; ouch(s, h); ev.push({ k: 'trait', id: id, n: h }); }
  // v1.38.0: health lost on floor 1 or 2 (Thorn Oath's challenge).
  function ouch(s, n) { if (n > 0 && s.ach && s.floor <= 2) s.ach.hurt = 1; }
  // v1.87.0 signature box tasks (dice-meta.js M.SIGS): s.ach.sig[box id] once done in this run; s.sigNew: done since the
  // page last said so (dice-ui pops it). DiceMeta.achRun opens the box when the run ends. None in the tutorial or Zen.
  D.SIG_TASK = { grudge: 10, grudgeN: 3, hits: 8, spellHits: 5, forms: 2, heal: 10 };
  function sigDone(s, id) {
    if (!s.ach || s.tut || s.level === D.ZEN || (s.fight && s.fight.fixed)) return;
    s.ach.sig = s.ach.sig || {};
    if (s.ach.sig[id]) return;
    s.ach.sig[id] = 1; s.sigNew = (s.sigNew || []).concat(id);
  }
  D.sigDone = sigDone;
  D.grudgeAdd = function (s, n) { return addGrudge(s, s.fight, n); };   // for tests
  D.healBy = function (s, n) { return heal(s, n); };   // for tests
  // Call Help, Two Phase: once, when the foe drops to half health or less.
  function halfway(s, f, ev) {
    if (f.half || f.hp <= 0 || f.hp > f.max / 2) return;
    if (tr(f, 'help')) { f.half = true; f.block += D.HELP.block; f.rage += D.HELP.rage; ev.push({ k: 'trait', id: 'help', n: D.HELP.block }); }
    if (tr(f, 'phase')) { f.half = true; f.guard += D.PHASE_T.guard; f.rage += D.PHASE_T.rage; ev.push({ k: 'trait', id: 'phase', n: D.PHASE_T.guard }); }
  }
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

  // ---- floor map ----
  // v1.40.0: a branching map on every floor, from the seed (Slay the Spire style). v1.47.0: always 6 rows:
  // row 0 the start (1 room, a fight), rows 1-4 have 2 or 3 rooms each, row 5 the boss (1 room).
  // Every way up is 6 rooms. Room ids go row by row, left to right: 0 is the start, the boss the last.
  // Links: the start to every row 1 room, every row 4 room to the boss. Between middle rows each room
  // links to 1 or 2 rooms of the next row, straight ahead or one step to the side (by drawn place,
  // rows centred), lines never cross, every room has a way in. A shape whose middle rows fall into
  // two lanes that never meet is drawn again (D.oneLane).
  D.MAP_V = 4;              // s.mapV: the map a save was made on (none: the v1.39 diamond; 2: the v1.40 5-row map; 3: v1.47-v1.169, kept)
  D.MAP_W = 300;            // the map's drawing box (index.html viewBox 0 0 300 400)
  D.MAP_H = 400;
  D.ROW_Y = [360, 295, 230, 165, 97, 30];
  D.MID = [1, 2, 3, 4];     // the middle rows (2 or 3 rooms each)
  D.ROW_GAP = { 1: 0, 2: 130, 3: 95 };   // room spacing in a row of 1, 2, 3 rooms
  D.MAP_BATTLES = 4;        // some way up has this many battles (floorMap)
  D.MAP_JITTER = 5;         // v1.47.0 (issue #12): a room's seeded offset from its grid place, -5..5 on x and y
  // Every legal link set from a row of x rooms to a row of y rooms: [[i, j], ...] (i in the row below).
  function linkSets(x, y) {
    var px = function (i, k) { return i - (k - 1) / 2; }, cand = [], out = [];
    for (var i = 0; i < x; i++) for (var j = 0; j < y; j++) if (Math.abs(px(i, x) - px(j, y)) <= 1.5) cand.push([i, j]);
    for (var mask = 1; mask < (1 << cand.length); mask++) {
      var e = cand.filter(function (_, k) { return (mask >> k) & 1; }), od = [], id = [], ok = true;
      e.forEach(function (l) { od[l[0]] = (od[l[0]] || 0) + 1; id[l[1]] = (id[l[1]] || 0) + 1; });
      for (i = 0; i < x; i++) if (!(od[i] >= 1 && od[i] <= 2)) ok = false;
      for (j = 0; j < y; j++) if (!(id[j] >= 1)) ok = false;
      e.forEach(function (p) { e.forEach(function (q) { if (p[0] < q[0] && p[1] > q[1]) ok = false; }); });
      if (ok) out.push(e);
    }
    return out;
  }
  D.LINKS = { 22: linkSets(2, 2), 23: linkSets(2, 3), 32: linkSets(3, 2), 33: linkSets(3, 3) };   // 3, 3, 5, 10
  // True if the middle rows (1-4) are one piece: no two lanes that never meet.
  function oneLane(rows, edges) {
    var mid = [].concat.apply([], D.MID.map(function (k) { return rows[k]; })), up = {};
    mid.forEach(function (n) { up[n] = n; });
    var f = function (n) { while (up[n] !== n) n = up[n]; return n; };
    edges.forEach(function (e) { if (up[e[0]] != null && up[e[1]] != null) up[f(e[0])] = f(e[1]); });
    return mid.every(function (n) { return f(n) === f(mid[0]); });
  }
  D.oneLane = oneLane;
  // { rows: [[ids]] x6, edges: [[from, to]], boss: id, pos: [[x, y]] by id }. Same seed and floor, same shape.
  D.floorShape = function (seed, floor, v) {
    if ((v || D.MAP_V) >= 4) return shape4(seed, floor);
    var r = stream(mix(seed, 15, floor)), rows, edges, B = D.ROW_Y.length - 1;
    for (var tries = 0; tries < 60; tries++) {
      var size = [1], id = 0, last = tries === 59;
      D.MID.forEach(function () { size.push(r() < 0.5 ? 2 : 3); });
      size.push(1);
      if (last) size = [1, 2, 3, 3, 2, 1];   // shortcut: never seen (a split 60 times running); a plain diamond
      rows = size.map(function (k) { var row = []; for (var i = 0; i < k; i++) row.push(id++); return row; });
      edges = [];
      rows[1].forEach(function (n) { edges.push([0, n]); });
      for (var row = 1; row < B - 1; row++) {
        var sets = D.LINKS[size[row] * 10 + size[row + 1]], set = last ? sets[sets.length - 1] : sets[Math.floor(r() * sets.length)];
        set.forEach(function (l) { edges.push([rows[row][l[0]], rows[row + 1][l[1]]]); });
      }
      rows[B - 1].forEach(function (n) { edges.push([n, rows[B][0]]); });
      if (oneLane(rows, edges)) break;
    }
    edges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return { rows: rows, edges: edges, boss: rows[B][0], pos: placeRooms(seed, floor, rows) };
  };
  function placeRooms(seed, floor, rows) {
    var pos = [];
    // v1.47.0 (issue #12): each room sits a seeded -5..5 off its grid place on x and y (its own stream 18, so the
    // shape draw above is unchanged), so the map looks less like a grid. Rooms stay 55+ apart; tap boxes do not overlap.
    var jr = stream(mix(seed, 18, floor)), J = D.MAP_JITTER;
    rows.forEach(function (ids, k) {
      ids.forEach(function (n, i) {
        var dx = Math.floor(jr() * (2 * J + 1)) - J, dy = Math.floor(jr() * (2 * J + 1)) - J;
        pos[n] = [D.MAP_W / 2 + (i - (ids.length - 1) / 2) * D.ROW_GAP[ids.length] + dx, D.ROW_Y[k] + dy];
      });
    });
    return pos;
  }
  // v1.173.0 map 4 (richer forks): the same 6 rows, but each pair of rows takes a link set with the most links
  // (x + y - 1: every room that can fork does), and the shape is drawn again until at least D.FORK_MIN of the
  // rooms in rows 1-3 (the ones with a row of 2-3 rooms ahead) lead to 2 next rooms. Its own stream (30).
  D.FORK_MIN = 0.6;
  D.LINKS_MAX = {};
  Object.keys(D.LINKS).forEach(function (k) {
    var most = Math.max.apply(null, D.LINKS[k].map(function (e) { return e.length; }));
    D.LINKS_MAX[k] = D.LINKS[k].filter(function (e) { return e.length === most; });
  });
  // Share of rooms in rows 1-3 that lead to 2+ next rooms.
  D.forkShare = function (sh) {
    var ids = [].concat(sh.rows[1], sh.rows[2], sh.rows[3]);
    return ids.filter(function (n) { return D.next(sh, n).length >= 2; }).length / ids.length;
  };
  function shape4(seed, floor) {
    var r = stream(mix(seed, 30, floor)), rows, edges, B = D.ROW_Y.length - 1;
    for (var tries = 0; tries < 60; tries++) {
      var size = [1], id = 0;
      D.MID.forEach(function () { size.push(r() < 0.5 ? 2 : 3); });
      size.push(1);
      if (tries === 59) size = [1, 2, 3, 3, 3, 1];   // shortcut: a fallback never seen in 2,000 floors; 7 of 9 rooms fork
      rows = size.map(function (k) { var row = []; for (var i = 0; i < k; i++) row.push(id++); return row; });
      edges = [];
      rows[1].forEach(function (n) { edges.push([0, n]); });
      for (var row = 1; row < B - 1; row++) {
        var sets = D.LINKS_MAX[size[row] * 10 + size[row + 1]], set = sets[Math.floor(r() * sets.length)];
        set.forEach(function (l) { edges.push([rows[row][l[0]], rows[row + 1][l[1]]]); });
      }
      rows[B - 1].forEach(function (n) { edges.push([n, rows[B][0]]); });
      if (D.forkShare({ rows: rows, edges: edges }) >= D.FORK_MIN - 1e-9) break;
    }
    edges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return { rows: rows, edges: edges, boss: rows[B][0], pos: placeRooms(seed, floor, rows) };
  };
  // The rooms a link leads to from room `node` of map m (a floorMap or floorShape).
  D.next = function (m, node) {
    return m.edges.filter(function (e) { return e[0] === node; }).map(function (e) { return e[1]; });
  };
  // The rooms that link into room `node`.
  D.prev = function (m, node) {
    return m.edges.filter(function (e) { return e[1] === node; }).map(function (e) { return e[0]; });
  };

  // { rows, edges, boss, pos (floorShape), types, foes (foe id or null), starts (foe offsets), keys (a foe carries a key) }, by room id.
  // Types: fight, elite (one a floor, in rows 2-4), chest (needs a key), rest, event (v1.47.0), boss.
  // v1.47.0 rows: row 1 fight or chest; rows 2-3 fight, chest or camp (1 camp at most); row 4 at least one camp;
  // a fight in every middle row. Then the events (D.eventRooms, their own stream), then the elite.
  // v1.173.0 map 4 room types. Drawn as map 3 (same kinds and row rules, then the events), up to 40 times, keeping the
  // first draw with no faults (else the one with fewest). Faults: a fork whose next rooms are all one kind; on floor 1,
  // a way that opens with 3 battles; no safe lane (a way up with a camp and no elite). The first elite is the risk lane:
  // a fight or chest in row 2 or 3 with a chest ahead (its key opens it). Level 3: the 2nd elite as map 3 (rows 1-3).
  function battle(t) { return t === 'fight' || t === 'elite'; }
  D.mapFaults = function (sh, types, floor) {
    var bad = 0, B = sh.boss;
    [0].concat(sh.rows[1], sh.rows[2], sh.rows[3]).forEach(function (n) {
      var nx = D.next(sh, n);
      if (nx.length >= 2 && nx.every(function (x) { return types[x] === types[nx[0]]; })) bad++;
    });
    if (floor === 1) sh.rows[1].forEach(function (n) {
      if (battle(types[n]) && D.next(sh, n).some(function (x) { return battle(types[x]); })) bad += 10;
    });
    var safe = function (n, camp) {
      if (types[n] === 'elite') return false;
      if (n === B) return camp;
      return D.next(sh, n).some(function (x) { return safe(x, camp || types[n] === 'rest'); });
    };
    if (!safe(0, false)) bad += 10;
    // Loot: no way up passes more than D.CHESTS_A_WAY chests (map 3: 83% of floors had 1 at most), so more forks
    // mean more choice, not more gear.
    var chests = function (n) { return n === B ? 0 : (types[n] === 'chest' ? 1 : 0) + Math.max.apply(null, D.next(sh, n).map(chests)); };
    bad += 5 * Math.max(0, chests(0) - D.CHESTS_A_WAY);
    return bad;
  };
  var T4_CACHE = new Map();
  // Map 4 odds: row 1 fight / chest; rows 2-4 fight / chest / camp (the rest); a calm floor-1 room camp / chest. Fewer
  // chests than map 3's draw (0.6, then 0.5 / 0.25 / 0.25), as the 2-kind forks and the risk lane add chests (sims: PR.md).
  // v1.173.0 Nock (the user: 'divide by 2 and round up'): what a die on Nock adds to the next bow shot, before Nock+'s +1.
  // The one place for it (the user may still pick half +1, or the die capped at +4: { div: 1, add: 0, cap: 4 }); the card
  // text (CARDS.nock), tools/dice-words.txt and How to play name it in words, so change them with it.
  D.NOCK = { div: 2, add: 0, cap: 99 };
  D.nockOf = function (v) { return Math.min(D.NOCK.cap, Math.ceil(v / D.NOCK.div) + D.NOCK.add); };
  D.ELITE_HP4 = 1.2;   // map 4: an elite has 20% more health (the risk lane pays; sims: offline-apps-design/pip-map-forks/PR.md)
  D.KEY4 = 0.4;   // a fight carries a key 2 times in 5, as on map 3 (0.25 and 0 screened: no change, PR.md)
  D.CHESTS_A_WAY = 1;
  D.MAP4_P = { row1: 0.75, fight: 0.55, chest: 0.12, calmRest: 0.7 };
  function types4(seed, floor, level, sh, r) {
    var top = D.MID[D.MID.length - 1], best = null, P = D.MAP4_P;
    function pickType(row) {
      var x = r();
      if (row === 1) return x < P.row1 ? 'fight' : 'chest';
      return x < P.fight ? 'fight' : x < P.fight + P.chest ? 'chest' : 'rest';
    }
    for (var pass = 0; pass < 40; pass++) {
      var types = ['fight'];
      D.MID.forEach(function (row) {
        var ids = sh.rows[row], t;
        // Floor 1, row 2: a room after a row-1 fight is no fight (the start, a fight, a fight is the most in a row).
        var calm = ids.map(function (n) { return floor === 1 && row === 2 && D.prev(sh, n).some(function (x) { return types[x] === 'fight'; }); });
        for (var tries = 0; tries < 50; tries++) {
          t = ids.map(function (n, i) { var x = pickType(row); return calm[i] && x === 'fight' ? (r() < P.calmRest ? 'rest' : 'chest') : x; });
          var fights = t.filter(function (x) { return x === 'fight'; }).length, rests = t.filter(function (x) { return x === 'rest'; }).length;
          if ((fights < 1 && calm.indexOf(false) >= 0) || (row < top && rests > 1) || (row === top && rests < 1)) continue;
          break;
        }
        if (tries === 50) t = ids.map(function (_, i) { return i === 0 ? 'fight' : row === top ? 'rest' : 'chest'; });
        ids.forEach(function (id, i) { types[id] = t[i]; });
      });
      types[sh.boss] = 'boss';
      if (mostFrom({ edges: sh.edges, boss: sh.boss, types: types }, 0) < D.MAP_BATTLES) continue;
      var evs = D.eventRooms(seed, floor, sh, types);
      if (!Object.keys(evs).length) continue;
      // Floor 1: no elite that makes a way open with 3 battles.
      var calm3 = function (n) {
        if (floor !== 1) return true;
        if (sh.rows[1].indexOf(n) >= 0) return !D.next(sh, n).some(function (x) { return battle(types[x]); });
        return sh.rows[2].indexOf(n) < 0 || !D.prev(sh, n).some(function (x) { return battle(types[x]); });
      };
      var lane = sh.rows[2].concat(sh.rows[3]).filter(function (n) {
        return (types[n] === 'fight' || types[n] === 'chest') && calm3(n) && D.next(sh, n).some(function (x) { return types[x] === 'chest'; });
      }), bad = lane.length ? 0 : 100;
      if (!lane.length) lane = [].concat(sh.rows[2], sh.rows[3], sh.rows[4]).filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
      var el = lane[Math.floor(r() * lane.length)];
      types[el] = 'elite';
      if (D.lvFix(level || 0) >= 3 && level !== D.ZEN) {   // the 2nd elite never takes the lane's chest
        var can = sh.rows[1].concat(sh.rows[2], sh.rows[3]).filter(function (n) { return (types[n] === 'fight' || types[n] === 'chest') && calm3(n) && D.next(sh, el).indexOf(n) < 0; });
        if (can.length) types[can[Math.floor(r() * can.length)]] = 'elite';
      }
      bad += D.mapFaults(sh, types, floor);
      if (!best || bad < best.bad) best = { types: types, evs: evs, bad: bad };
      if (!bad) break;
    }
    return best;
  }
  D.floorMap = function (seed, floor, level, road, v) {
    v = v || D.MAP_V;
    var sh = D.floorShape(seed, floor, v), N = sh.boss + 1, top = D.MID[D.MID.length - 1];
    var r = stream(mix(seed, v >= 4 ? 31 : 1, floor)), types = [], foes = [], starts = [], keys = [], evs;
    if (v >= 4) {
      // shortcut: map 4 types take ~7 draws, and a run asks for its map many times, so the last 64 are kept (types4 reads
      // only the seed, floor, the level 3 elite and the map rules); then r is moved on as the draws did.
      var two = D.lvFix(level || 0) >= 3 && level !== D.ZEN, ck = seed + '|' + floor + '|' + two, t4 = T4_CACHE.get(ck);
      if (!t4) { var cnt = 0; t4 = types4(seed, floor, level, sh, function () { cnt++; return r(); }); t4.n = cnt; T4_CACHE.set(ck, t4); if (T4_CACHE.size > 64) T4_CACHE.delete(T4_CACHE.keys().next().value); }
      else for (var skip = 0; skip < t4.n; skip++) r();
      types = t4.types.slice(); evs = Object.assign({}, t4.evs);
    }
    else {
    function pickType(row) {
      var x = r();
      if (row === 1) return x < 0.6 ? 'fight' : 'chest';
      return x < 0.5 ? 'fight' : x < 0.75 ? 'chest' : 'rest';
    }
    // v1.40.0: drawn again until some way up has D.MAP_BATTLES battles (the start fight counts), so the
    // boss door (D.GATE, 4 at most) always fits. A fixed number, not D.GATE: the map never moves with the door.
    for (var pass = 0; pass < 20; pass++) {
      types = ['fight'];
      D.MID.forEach(function (row) {
        var ids = sh.rows[row], t;
        for (var tries = 0; tries < 50; tries++) {
          t = ids.map(function () { return pickType(row); });
          var fights = t.filter(function (x) { return x === 'fight'; }).length;
          var rests = t.filter(function (x) { return x === 'rest'; }).length;
          if (fights < 1) continue;
          if (row < top && rests > 1) continue;
          if (row === top && rests < 1) continue;
          break;
        }
        if (tries === 50) t = ids.map(function (_, i) { return i === 0 ? 'fight' : row === top ? 'rest' : 'chest'; });
        ids.forEach(function (id, i) { types[id] = t[i]; });
      });
      types[sh.boss] = 'boss';
      if (mostFrom({ edges: sh.edges, boss: sh.boss, types: types }, 0) < D.MAP_BATTLES) continue;
      // v1.47.0: and until an event room fits (D.eventRooms turns fights or chests into events).
      evs = D.eventRooms(seed, floor, sh, types);
      if (Object.keys(evs).length) break;
    }
    // One elite a floor: a fight or chest in rows 2-4 turns into it (never a camp or an event; each row has a fight).
    var can = [].concat(sh.rows[2], sh.rows[3], sh.rows[4]).filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
    types[can[Math.floor(r() * can.length)]] = 'elite';
    // Level 3 (v1.89.0; was 4+): one more elite (rules level, so Zen is as Normal).
    if (D.lvFix(level || 0) >= 3 && level !== D.ZEN) {
      can = sh.rows[1].concat(sh.rows[2], sh.rows[3]).filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
      if (can.length) types[can[Math.floor(r() * can.length)]] = 'elite';
    }
    }   // map 3 types
    // Foes: the floor's four in a seeded order, round and round; the start room gets the
    // first, the weakest pair (index 0-1 of the order are drawn from the easier half).
    var pool = D.FLOOR_FOES[floor - 1].slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var k = 0;
    for (var n = 0; n < N; n++) {
      if (types[n] === 'fight' || types[n] === 'elite') foes[n] = pool[k++ % pool.length];
      else if (types[n] === 'boss') foes[n] = D.BOSSES[floor - 1];
      else foes[n] = null;
      starts[n] = foes[n] ? Math.floor(r() * FOES[foes[n]].moves.length) : 0;
    }
    // Keys: an elite always carries one, a fight 2 times in 5, a boss never.
    // v1.173.0: D.KEY4 for map 4 (the same 2 in 5).
    var kOdds = v >= 4 ? D.KEY4 : 0.4;
    for (n = 0; n < N; n++) keys[n] = types[n] === 'elite' || (types[n] === 'fight' && r() < kOdds);
    // Foe dice: level 2+, the new foes (D.NEW_FOES) take some battle rooms, on their own stream (20) after all of the
    // map's draws, so levels 0-1 and every room they do not take stay the same. The start room keeps its foe.
    var lv = level === D.ZEN ? 0 : D.lvFix(level || 0);
    if (lv >= 2) {
      var nr = stream(mix(seed, 20, floor, 99));
      for (n = 1; n < N; n++) {
        var nk = types[n] === 'fight' || types[n] === 'elite' || types[n] === 'boss' ? types[n] : null;
        if (!nk) continue;
        var nx = nr(), ny = nr(), nl = D.NEW_FOES[nk][floor].filter(function (id) { return lv >= D.NEW_LV[id]; });
        if (!nl.length || nx >= D.NEW_ODDS[nk]) continue;
        foes[n] = nl[Math.floor(ny * nl.length)]; starts[n] = Math.floor(nr() * FOES[foes[n]].moves.length);
      }
    }
    // v1.93.0 bosses-3: the floor's new boss (D.B3_BOSS) from level D.B3_LV, 1 in as many bosses as the pool has at this
    // level; its own stream (24), after every other draw, so the rest of the map stays the same.
    var b3 = D.B3_BOSS[floor];
    if (b3 && lv >= D.B3_LV[b3]) {
      var br = stream(mix(seed, 24, floor, 99)), bn = 2 + D.NEW_FOES.boss[floor].filter(function (id) { return lv >= 2 && lv >= D.NEW_LV[id]; }).length;
      if (br() < 1 / bn) { foes[sh.boss] = b3; starts[sh.boss] = Math.floor(br() * FOES[b3].moves.length); }
    }
    // v1.63.0 Bold Detour (gift): one fight in row 2 or 3 turns elite, on its own stream (19), after all the map's draws,
    // so the rest of the floor is the same. It keeps its foe and carries a key, as elites do.
    if (road) {
      var rf = sh.rows[2].concat(sh.rows[3]).filter(function (x) { return types[x] === 'fight'; });
      if (rf.length) { var rn = rf[Math.floor(stream(mix(seed, 19, floor))() * rf.length)]; types[rn] = 'elite'; keys[rn] = true; }
    }
    return { rows: sh.rows, edges: sh.edges, boss: sh.boss, pos: sh.pos, types: types, foes: foes, starts: starts, keys: keys, events: evs };
  };
  // v1.47.0 event rooms: floor 1 has 1, floors 2-3 have 1 or 2 (seeded), in rows 2-4. A fight or chest turns
  // into one; each row keeps a fight, two events never link to each other, and some way up still has
  // D.MAP_BATTLES battles. Their own stream (17), so events never move the room types, fights or rewards.
  // Which event: one seeded order for the whole run (no event twice in a run). Changes types; returns
  // { room id: event id }.
  D.EVENTS_A_FLOOR = [1, 2, 2];   // most events a floor (floor 2-3: 1 or 2)
  D.eventRooms = function (seed, floor, sh, types) {
    var r = stream(mix(seed, 17, floor)), want = floor === 1 ? 1 : 1 + (r() < 0.5 ? 1 : 0), out = {}, put = [];
    var ids = D.eventIds(), order = stream(mix(seed, 17, 0)), list = ids.slice();
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(order() * (i + 1)), tmp = list[i]; list[i] = list[j]; list[j] = tmp; }
    var at = [0, 1, 3][floor - 1] || 0;
    var m = { edges: sh.edges, boss: sh.boss, types: types };
    for (var tries = 0; tries < 30 && put.length < want; tries++) {
      var can = [].concat(sh.rows[2], sh.rows[3], sh.rows[4]).filter(function (n) {
        if (types[n] !== 'fight' && types[n] !== 'chest') return false;
        if (put.some(function (p) { return D.next(m, p).indexOf(n) >= 0 || D.next(m, n).indexOf(p) >= 0; })) return false;
        var row = sh.rows.filter(function (rw) { return rw.indexOf(n) >= 0; })[0];
        return types[n] !== 'fight' || row.filter(function (x) { return types[x] === 'fight'; }).length > 1;
      });
      if (!can.length) break;
      var n = can[Math.floor(r() * can.length)], was = types[n];
      types[n] = 'event';
      if (mostFrom(m, 0) < D.MAP_BATTLES) { types[n] = was; continue; }
      put.push(n);
    }
    put.sort(function (a, b) { return a - b; }).forEach(function (n, k) { out[n] = list[(at + k) % list.length]; });
    return out;
  };

  // ---- a run ----
  // A foe's health on this floor (an elite has more).
  D.foeHp = function (floor, id, elite, level) {
    var lv = level === D.ZEN ? 0 : (level || 0);
    var h = Math.round(FOES[id].hp * (FOES[id].tut ? 1 : D.HP_MUL[floor - 1] * (lv >= 1 ? 1.2 : 1) * (FOES[id].boss ? D.BOSS_HP : 1)));
    return elite ? Math.ceil(h * D.ELITE_HP) : h;
  };
  // v1.29.0: the health a run's foe has (threats: foes +10% a rank, bosses +20% a rank on top). Round up.
  D.foeHpOf = function (s, id, elite) {
    var h = D.foeHp(s.floor, id, elite, s.level);
    if (elite && s.mapV !== 3 && s.floor !== D.DEEP && D.ELITE_HP4 !== 1) h = Math.ceil(h * D.ELITE_HP4);   // v1.173.0 map 4: the risk lane pays
    var a = X(s, 'hp') + (FOES[id].boss ? X(s, 'boss') : 0) + (G(s, 'load') ? D.GIFT_LOAD_HP : 0);   // v1.63.0 Laden Pack
    return a ? Math.ceil(h * (1 + a) - 1e-9) : h;
  };
  D.newRun = function (code, now) {
    var c = D.parseCode(code);
    if (!c) return null;
    var k = D.cls(c.cls), kit = (D.weapon(c.weapon).kit || k.kit).slice();   // v1.30.0: a Mage's kit comes with its well
    var run = {
      v: D.SAVE_V, code: c.code, seed: c.seed, daily: c.daily, level: c.level, cls: c.cls, weapon: c.weapon, rules: c.rules,
      floor: 1, at: -1, path: [[]], phase: 'map', mapV: D.MAP_V,   // v1.40.0: branching maps (D.floorShape)
      hp: k.hp, maxHp: k.hp, dice: k.dice || D.START_DICE,   // v1.25.0: 4 dice at every level (level 3 was 3 dice); v1.30.0 the Mage 5
      ds: dsOf(k.dice || D.START_DICE, k.sides || 6),          // v1.33.0: the sides of each die (a d4 reward, pacts)
      // v1.39.0 (#10): no Heavy Hilt curse on Dual Swords (the swords block 1 less instead).
      arts: c.weapon === 'cross' ? ['crank'] : c.weapon === 'storm' ? ['blood'] : c.weapon === 'tower' ? ['plate'] : [], boneUsed: false,
      // v1.33.0: the starting weapon begins at '-' (Sword-); bosses lift it to base, then + (D.wupStep).
      gear: [c.weapon].concat(kit).map(function (id, i) { return i === 0 ? { id: id, up: false, dn: true } : { id: id, up: false }; }),
      order: [c.weapon].concat(kit).map(function (id, i) { return i; }),   // v1.24.0: gear indexes in the order you see them
      belt: [],   // v1.77.0 belt items [{ id, up }] (D.BELT): Shift Step, Sudden Grove
      herbs: D.HERB.uses, herbUp: false,   // v1.35.0 the Herbs potion: uses left this floor; Herbs+ (3 a floor)
      pearl: 0,   // v1.26.0 Mana Pearl: mana carried to the next fight
      scar: 0,    // v1.28.0 Old Scar: Grudge carried to the next fight
      gold: 0, keys: 0, rerolls: D.lvl(c.level).rr, restarts: 0,
      rooms: 0, foes: 0, fights: 0, elites: 0, bosses: 0, other: 0, fast: 0, turns: 0, cleared: [[]], xp: 0, xpN: 0,   // v1.86.0 XP, the XP_AT marks passed
      fight: null, offer: null, over: null, elapsed: 0, started: now || 0,
      quests: {}, wmod: [],   // v1.39.0 quests (D.QUESTS) and weapon mods (D.WMODS)
      gifts: [],   // v1.63.0 Trail Gifts (D.GIFTS), in the order taken
      ach: {}   // v1.38.0: what this run did, for the pact challenges (DiceMeta.ACH); a run from before has none and counts for none
    };
    if (c.weapon === 'arms') {   // v1.94.0 the Armsmaster: the 16 forms are its gear (g.box), 4 values a turn
      run.gear = []; D.ARMS_BOX.forEach(function (b, bx) { b.forEach(function (id) { run.gear.push({ id: id, up: false, box: bx }); }); });
      run.order = run.gear.map(function (g, i) { return i; });
      run.dice = D.ARMS_DICE; run.ds = dsOf(D.ARMS_DICE, 4); run.rerolls = 0;
      run.hp = run.maxHp = k.hp + D.ARMS.hp;   // v1.134.0: 12 health (the Cardician 13): the new forms, tuned
    }
    D.questCheck(run);   // v1.39.0: the kit's quest item starts its quest
    return run;
  };
  D.mapOf = function (s) { return s.floor === D.DEEP ? D.deepMap(s.seed) : D.floorMap(s.seed, s.floor, s.level, s.roadFloor === s.floor, s.mapV === 3 ? 3 : D.MAP_V); };   // v1.173.0: a map-3 run keeps its map
  // ---- secret floor 4 (foe dice round 2) ----
  // Opens after the floor 3 boss at level 3 (v1.89.0; was 5) with any threat (1+ threat point): 'A dark stair' (phase 'stair'). The run is
  // won already. A straight line: Gold Camp (camp gold spends, as many as you can pay) -> Camp -> the Drain Maw.
  // Win: +D.DEEP_PIPS base Pips and a Deep mark. Lose: the run still counts as won.
  D.DEEP = 4;
  D.DEEP_PIPS = 15;
  D.deepOk = function (s) { return !s.tut && s.level === D.TOP && !!s.thrPick && Object.keys(s.thrPick).some(function (k) { return (D.THREAT_PTS[k] || 0) * s.thrPick[k] > 0; }); };
  D.deepMap = function (seed) {
    var Y = D.ROW_Y, x = D.MAP_W / 2;
    return { rows: [[0], [1], [2]], edges: [[0, 1], [1, 2]], boss: 2, pos: [[x, Y[0]], [x, Math.round((Y[2] + Y[3]) / 2)], [x, Y[4]]], deep: true,
      types: ['gold', 'rest', 'boss'], foes: [null, null, D.deepBoss(seed)], starts: [0, 0, Math.floor(stream(mix(seed, 20, D.DEEP, 99))() * FOES.maw.moves.length)], keys: [false, false, false], events: {} };
  };
  // v1.93.0: the floor 4 boss: the Drain Maw or The Pale Hour, half and half (stream 24). Both have 4 moves.
  D.deepBoss = function (seed) { return stream(mix(seed, 24, D.DEEP, 98))() < 0.5 ? 'maw' : 'doom'; };
  // Go down the stair (down true) or end the run.
  D.stair = function (s, down) {
    if (!s || s.phase !== 'stair') return false;
    if (!down) { endRun(s, true); return true; }
    s.deep = 1;
    nextFloor(s);
    return true;
  };
  // The Gold Camp's buys: every upgrade, notch or hone your gold could pay for (no sleep, no Train).
  function goldOffer(s) {
    var out = [], cost = D.upCost(s);
    if (arms(s)) { if (temperCan(s).length) out.push({ t: 'temper', n: 1, cost: cost }); return out; }   // v1.94.0
    if (s.cls === 'magician') { honeCan(s).forEach(function (id) { out.push({ t: 'hone', id: id, n: 1, cost: cost }); }); return out; }
    var lock = D.locked(s, 0) ? s.gear[0].id : null;
    D.gearOrder(s).forEach(function (i) { var g = s.gear[i]; if (!g.up && g.id !== lock && !CARDS[g.id].quest) out.push({ t: 'up', id: g.id, cost: cost }); });
    if (T(s, 'notch') && D.notchOn(s) && D.notchLeft(s)) out.push({ t: 'notch', cost: D.notchCost(s) });
    return out;
  };
  D._goldOffer = goldOffer;   // v1.63.0 Bold Detour: one more elite
  // v1.40.0: true in the floor's boss room (its id differs per floor).
  // A chest opens: a key, or Fog Path's free chest on this floor (v1.63.0).
  D.chestOpen = function (s) { return s.keys > 0 || (s.freeChest > 0 && s.freeChest === s.floor); };
  D.atBoss = function (s) { return s.at >= 0 && s.at === D.mapOf(s).boss; };
  function dsOf(n, sides) { var a = []; for (var i = 0; i < n; i++) a.push(sides); return a; }
  // v1.33.0: the sides of each die the run rolls (s.ds; an old save: s.dice of the class's sides).
  D.diceSides = function (s) {
    if (!Array.isArray(s.ds) || s.ds.length !== s.dice) s.ds = dsOf(s.dice, D.sides(s));
    return s.ds;
  };
  // Add a die of this many sides (a reward, an artifact); false at the cap.
  D.addDie = function (s, sides) {
    var ds = D.diceSides(s);
    if (ds.length >= D.MAX_DICE || noGain(s)) return false;   // Sentry Oath: the Mage and the Magician never gain a die
    if (d4Gain(s)) sides = 4;   // the others: as a d4
    ds.push(sides); s.dice = ds.length;
    return true;
  };
  // v1.33.0: one step up for the starting weapon (a boss beaten): '-' -> base -> + -> ++. Returns true if it moved.
  D.wupStep = function (g) {
    if (g.dn) { delete g.dn; return true; }
    if (!g.up) { g.up = true; if (CARDS[g.id].paths) delete g.path; return true; }
    if (g.up === true && (CARDS[g.id].up2 || CARDS[g.id].paths)) { g.up = 2; return true; }   // v1.56.0: a path weapon has ++
    return false;
  };
  // v1.86.0 XP: add n; each XP_AT mark passed is one step for the locked weapon. Returns null, or what moved
  // { from, to, id, g, pick } (pick: base -> + on a path weapon, so a path pick comes next). An old save (no s.xp)
  // starts with XP = its battles won and the marks its bosses already paid (D.xpFix).
  D.xpFix = function (s) {
    if (typeof s.xp !== 'number' || !(s.xp >= 0)) s.xp = (s.fights || 0) + (s.elites || 0) + (s.bosses || 0);
    if (!(s.xpN === (s.xpN | 0) && s.xpN >= 0 && s.xpN <= D.XP_AT.length)) s.xpN = Math.min(D.XP_AT.length, s.bosses || 0);
  };
  D.xpAdd = function (s, n) {
    D.xpFix(s);
    s.xp += n || 0;
    var g = D.locked(s, 0) ? s.gear[0] : null, from = g ? cardOf(g).name : '', moved = false;
    while (s.xpN < D.XP_AT.length && s.xp >= D.XP_AT[s.xpN]) { s.xpN++; if (g && D.wupStep(g)) moved = true; }
    return moved ? D.xpMoved(s, from) : null;
  };
  D.xpMoved = function (s, from) {
    var g = s.gear[0], o = { from: from, to: cardOf(g).name, id: g.id, g: { id: g.id, up: g.up, dn: !!g.dn }, pick: g.up === true && !!CARDS[g.id].paths && !g.path };
    if (g.path) { o.path = g.path; o.pathName = CARDS[g.id].paths[g.path].name; o.g.path = g.path; }
    return o;
  };
  // The next XP step: null (no locked weapon, or no step left), else { at, xp, left, to: the weapon's name then }.
  D.xpNext = function (s) {
    if (!s || s.tut || !D.locked(s, 0)) return null;
    D.xpFix(s);
    var g = s.gear[0], c = { id: g.id, up: g.up, dn: g.dn, path: g.path };
    if (s.xpN >= D.XP_AT.length || !D.wupStep(c)) return null;
    var at = D.XP_AT[s.xpN];
    return { at: at, xp: s.xp, left: Math.max(0, at - s.xp), to: cardOf(c).name, prev: s.xpN ? D.XP_AT[s.xpN - 1] : 0 };
  };
  // v1.56.0 the path pick (phase 'path', after the boss that made the weapon +): k 'A' or 'B'. Then the reward.
  // v1.86.0: the step can come from any battle's XP, or a ? event's (s.pathTo 'map': back to the map, not a reward).
  D.pickPath = function (s, k) {
    if (!s || s.phase !== 'path' || (k !== 'A' && k !== 'B')) return false;
    var g = s.gear[0];
    g.path = k;
    var w = s.pathTo ? s.xpUp : s.won && s.won.wup;
    if (w) { w.to = cardOf(g).name; w.path = k; w.pathName = CARDS[g.id].paths[k].name; w.g.path = k; }
    s.phase = s.pathTo || 'reward';
    if (s.pathTo === 'stair') s.phase = 'stair';
    delete s.pathTo;
    return true;
  };
  // The two path cards to pick from (phase 'path'): [{ k, name, text, card }].
  D.pathChoices = function (s) {
    var g = s && s.gear[0], c = g && CARDS[g.id];
    if (!c || !c.paths) return [];
    return ['A', 'B'].map(function (k) { var x = { id: g.id, up: g.up, path: k }; return { k: k, name: c.paths[k].name, text: D.cardText(x, null, s), card: x, branch: k }; });
  };

  // ---- gear order (v1.24.0) ----
  // s.gear stays in the order you got the cards (camp upgrades and the frozen card are picked
  // from it, so a code gives the same offers whatever order you like). s.order is the order you
  // see them in (map, camp, fight): indexes into s.gear. Missing or broken: the order you got them.
  D.gearOrder = function (s) {
    var n = s.gear.length, out = [];
    (Array.isArray(s.order) ? s.order : []).forEach(function (i) { if (i === (i | 0) && i >= 0 && i < n && out.indexOf(i) < 0) out.push(i); });
    for (var i = 0; i < n; i++) if (out.indexOf(i) < 0) out.push(i);
    if (D.locked(s, 0) && out[0] !== 0) { out.splice(out.indexOf(0), 1); out.unshift(0); }   // v1.25.0: the locked weapon is always first
    return out;
  };
  // v1.25.0: the starting weapon is locked in the first gear slot (s.gear[0]; it was put there by
  // newRun and nothing goes before it). It cannot be moved, dropped or swapped, and camps never offer it.
  // A v1.24 save that dropped it has no lock.
  D.locked = function (s, i) { return i === 0 && !!s.gear && !!s.gear[0] && s.gear[0].id === s.weapon; };
  // '' or why the gear cannot be moved now (not in a fight).
  D.cantMoveGear = function (s) {
    if (!s || s.tut || ['map', 'reward', 'chest', 'rest', 'event'].indexOf(s.phase) < 0) return 'Not in a fight.';
    return '';
  };
  // Move the card shown at place `from` to place `to` (0 = first).
  D.moveGear = function (s, from, to) {
    if (D.cantMoveGear(s)) return false;
    var o = D.gearOrder(s);
    if (!(from >= 0 && from < o.length && to >= 0 && to < o.length) || from === to) return false;
    if (D.locked(s, 0) && (from === 0 || to === 0)) return false;   // the locked weapon stays first
    o.splice(to, 0, o.splice(from, 1)[0]);
    s.order = o;
    return true;
  };

  // ---- the boss door (v1.19.2) ----
  // The boss lets you in only after this many battles won on the floor (fights and
  // elites; the start fight counts). Rooms that would leave too few battles before the
  // boss are shut, and a locked chest is shut while another way is open. The map itself
  // is unchanged (codes make the same rooms); only which next room you may take.
  D.GATE = [0, 0, 0, 0];   // v1.47.0 (6 rows): was 2, 3, 3; v1.86.0 XP: no boss door (was 3, 4, 4)
  function isBattle(t) { return t === 'fight' || t === 'elite'; }
  // Most battles on a way up from room n (n counted, the boss not).
  function mostFrom(m, n) {
    if (n === m.boss) return 0;
    var best = 0;
    D.next(m, n).forEach(function (x) { best = Math.max(best, mostFrom(m, x)); });
    return (isBattle(m.types[n]) ? 1 : 0) + best;
  }
  D.mostFrom = mostFrom;
  // Battles the boss wants on this floor (never more than the map can give).
  D.gateNeed = function (s, m) { m = m || D.mapOf(s); return Math.min(D.GATE[s.floor - 1], mostFrom(m, 0)); };
  D.wonHere = function (s, m) {
    m = m || D.mapOf(s);
    return (s.cleared[s.floor - 1] || []).filter(function (n) { return n >= 0 && isBattle(m.types[n]); }).length;
  };
  // Battles still to win before the boss lets you in.
  D.gateLeft = function (s, m) { m = m || D.mapOf(s); return Math.max(0, D.gateNeed(s, m) - D.wonHere(s, m)); };
  // '' or why next room n is shut now.
  function shutWhy(s, m, n) {
    var left = D.gateLeft(s, m);
    if (n === m.boss) return left ? 'The boss wants ' + left + ' more ' + (left === 1 ? 'fight' : 'fights') + ' won first.' : '';
    if (D.wonHere(s, m) + mostFrom(m, n) < D.gateNeed(s, m)) return 'Too few fights that way. The boss wants ' + left + ' more.';
    return '';
  }
  // Rooms you may walk into now.
  D.choices = function (s) {
    if (s.phase !== 'map') return [];
    var m = D.mapOf(s), nx = s.at < 0 ? [0] : D.next(m, s.at);
    var ok = nx.filter(function (n) { return !shutWhy(s, m, n); });
    if (!ok.length) return nx;   // a run saved before v1.19.2 on a short way up: let it on
    var open = ok.filter(function (n) { return m.types[n] !== 'chest' || D.chestOpen(s); });
    return open.length ? open : ok;
  };
  // '' or why a next room (one a path leads to) is shut.
  D.shut = function (s, n) {
    if (s.phase !== 'map' || D.choices(s).indexOf(n) >= 0) return '';
    var m = D.mapOf(s);
    if ((s.at < 0 ? [0] : D.next(m, s.at)).indexOf(n) < 0) return '';
    return shutWhy(s, m, n) || (m.types[n] === 'chest' && !D.chestOpen(s) ? 'A locked chest. You need a key.' : '');
  };

  D.enter = function (s, node) {
    if (D.choices(s).indexOf(node) < 0) return false;
    var m = D.mapOf(s), t = m.types[node];
    s.at = node;
    s.path[s.floor - 1].push(node);
    if (t === 'chest' && s.ach) s.ach.chest = 1;   // v1.38.0: a chest room taken (Glass Heart's challenge)
    if (t === 'fight' || t === 'boss' || t === 'elite') startFight(s, m.foes[node], m.starts[node], t === 'elite', m.keys[node]);
    else if (t === 'rest') { s.phase = 'rest'; s.offer = restOffer(s); }
    else if (t === 'gold') { s.phase = 'rest'; s.gc = true; s.offer = goldOffer(s); }   // floor 4: the Gold Camp
    else if (t === 'event') { s.phase = 'event'; s.ev = { id: m.events[node], step: '' }; }
    else {
      // A chest needs a key: with one, the key is used and you pick; without, it stays shut.
      s.phase = 'chest';
      s.locked = !D.chestOpen(s);
      if (s.locked) s.offer = [];
      else { if (s.freeChest === s.floor) s.freeChest = 0; else s.keys--; s.offer = offer(s, 'chest'); }   // v1.63.0 Fog Path: the first chest is free
    }
    return true;
  };

  // ---- event rooms (v1.47.0) ----
  // A short scene and 2-3 choices. Data: { name, scene, lines(s) -> [{ say, sub, why }], pick(s, i, r) }.
  // pick returns the result line, or { step } to pick a card next (D.eventLines shows the cards, then Back).
  // r: the room's own draws (stream 17). Costs lean on gold, keys, block and the next fight, not health.
  // s.nx: what the next battle starts with (any battle, the boss too): hole (block below 0), hit (foe hits +),
  // swift (the foe is Swift: half dice on turn 1), weak (you are Weak), fweak (the foe is Weak), pack (fights left with 1 die
  // fewer on turn 1), pick (the next battle reward shows more picks).
  D.BONE = { win: 15, hole: 3 };
  D.GOBLIN = { gold: 12, hit: 1 };
  D.BRIDGE_HP = 4;
  D.MUSH_HP = 4;
  D.BURY_HP = 2;
  D.PRAY = 5;
  D.TOLL = { gold: 15, hp: 5 };
  D.SHOUT = 2;
  function evCards(s, test) { var out = []; D.gearOrder(s).forEach(function (i) { if (!D.locked(s, i) && test(s.gear[i], i)) out.push(i); }); return out; }
  function plain(g) { return !CARDS[g.id].quest; }
  function classPool(s) { return (s.cls === 'magician' ? [] : s.cls === 'archer' ? D.APOOL : s.cls === 'mage' ? D.MPOOL : s.cls === 'guardian' ? D.GPOOL : s.cls === 'druid' ? D.DPOOL : D.warPool(s)).filter(function (id) { return id !== 'herbs' && !(CARDS[id] && CARDS[id].item) && indexOfGear(s, id) < 0; }); }
  function nx(s) { s.nx = s.nx || {}; return s.nx; }
  // v1.86.0 ? lines that trade for XP (D.XP_EV) or quest steps (D.XP_QUEST; quests that count XP, held now).
  function evXp(s) { var m = D.xpAdd(s, D.XP_EV); s.xpUp = m; return ' +' + D.XP_EV + ' XP.' + (m ? ' Your ' + m.from + ' is now ' + m.to + '!' : ''); }
  function xpQuests(s) { return D.questsActive(s).filter(function (q) { return q.on.ev === 'win'; }); }
  D.xpQuests = xpQuests;
  function evQuest(s) {
    var names = xpQuests(s).map(function (q) { return q.name; }), done = D.questEvent(s, { ev: 'win', n: D.XP_QUEST });
    if (done.length) { s.evQuests = done; return ' ' + done.map(function (q) { return q.msg; }).join(' '); }
    return ' ' + names.map(function (nm) { var q = D.QUESTS.filter(function (x) { return x.name === nm; })[0]; return nm + ' ' + D.questState(s, q.id) + '/' + q.on.count; }).join(', ') + '.';
  }
  function xpWhy(s) { return D.xpNext(s) ? '' : 'Your weapon is as high as it goes.'; }
  // v1.70.0 the Magician's hands that can still be honed (KPOOL order).
  // v1.94.0 Temper (the Armsmaster): the forms that can still step (base -> + -> ++), in gear order; one step on g.
  function temperCan(s) { return D.gearOrder(s).filter(function (i) { var g = s.gear[i]; return g.box != null && (g.t || 0) < 2; }); }
  D.temperCan = temperCan;
  function temperStep(g) { g.t = Math.min(2, (g.t || 0) + 1); }   // g.t: the form's Temper (0, + 1, ++ 2)
  // The Temper screen (phase 'temper', s.tOffer { n, cost, from }): pick a form (gear index c). n 2: two steps.
  D.temperForm = function (s, c) {
    var t = s.tOffer;
    if (s.phase !== 'temper' || !t || temperCan(s).indexOf(c) < 0) return false;
    for (var k = 0; k < (t.n || 1); k++) temperStep(s.gear[c]);
    if (t.cost) { s.gold -= t.cost; if (s.ach) s.ach.buy = 1; }
    s.phase = t.from; s.tOffer = null; s.tempered = c;
    if (s.gc) { s.offer = goldOffer(s); return true; }
    leaveRoom(s);
    return true;
  };
  D.temperBack = function (s) { if (s.phase !== 'temper' || !s.tOffer) return false; s.phase = s.tOffer.from; s.tOffer = null; return true; };
  // What one Temper step does to form c: { name, now, next } (the card text, then +3 to its hits and blocks a step).
  D.temperText = function (s, c, n) {
    var g = s.gear[c], t = Math.min(2, (g.t || 0) + (n || 1));
    return { name: cardOf(g).name + (t === 2 ? '++' : '+'), now: D.armsName(g) + ': ' + (g.t && D.ARMS_UP[g.id] ? D.temperLine(g.id, g.t) : D.cardText(g, null, s) + (g.t ? '. ' + D.temperLine(g.id, g.t) : '')), next: D.temperLine(g.id, t) };
  };
  // What Temper t gives form id: Sap and Cold Hand +t Weak / Chill, the Fire Sword +t burn, the rest +3t to each hit and block.
  // v1.134.0: a form's + or ++ text (D.ARMS_UP); Sap: Weak +t.
  D.temperLine = function (id, t) { return id === 'usap' ? 'Dazed +' + t : D.ARMS_UP[id] ? D.ARMS_UP[id][t - 1].replace(/\{v\}/g, 'X') : ''; };
  D.armsName = function (g) { return cardOf(g).name + (g.t === 2 ? '++' : g.t ? '+' : ''); };
  function honeCan(s) { return D.KPOOL.filter(function (id) { return D.HONE[id] && D.honeLv(s, id) < D.HONE_MAX; }); }
  D.EVENTS = {
    bones: { name: 'Bone Dice Game', scene: 'Two skeletons rattle dice on a drum. \u201cOne roll, climber. High wins.\u201d',
      lines: function (s) { return [{ say: 'Roll a die', sub: '4\u20136: ' + D.BONE.win + ' gold \u00b7 1\u20133: next fight, block \u2212' + D.BONE.hole }, { say: 'Watch them play', sub: '+' + D.XP_EV + ' XP', why: xpWhy(s) }, { say: 'Walk on' }]; },
      pick: function (s, i, r) {
        if (i === 1) return 'You watch the old bones play. You learn a trick or two.' + evXp(s);   // v1.86.0
        if (i !== 0) return 'You walk on.';
        var v = 1 + Math.floor(r() * 6);
        if (v >= 4) { s.gold += D.BONE.win; return 'You rolled ' + v + '. You win ' + D.BONE.win + ' gold.'; }
        nx(s).hole = D.BONE.hole; return 'You rolled ' + v + '. Your next fight starts with block \u2212' + D.BONE.hole + '.';
      } },
    shrine: { name: 'Mossy Shrine', scene: 'A small stone shrine, green with moss. A bowl waits for a gift.',
      lines: function (s) {
        var kn = { say: 'Kneel and train', sub: '+' + D.XP_EV + ' XP', why: xpWhy(s) };   // v1.86.0
        if (arms(s)) return [{ say: 'Temper a form', sub: 'a random form, one step', why: temperCan(s).length ? '' : 'Every form is ++.' }, { say: 'Pray', sub: 'heal ' + D.PRAY }, kn];   // v1.94.0
        if (s.cls === 'magician') return [{ say: 'Hone a hand', sub: 'a random hand, +1', why: honeCan(s).length ? '' : 'Every hand is ++.' }, { say: 'Pray', sub: 'heal ' + D.PRAY }, kn];   // v1.70.0
        return [{ say: 'Swap a card', sub: 'a random card of its type, already +', why: evCards(s, plain).length ? '' : 'No card to swap.' }, { say: 'Pray', sub: 'heal ' + D.PRAY }, kn];
      },
      pick: function (s, i, r) {
        if (i === 2) return 'You kneel by the moss and practise until dark.' + evXp(s);   // v1.86.0
        if (i === 0 && arms(s)) { var tc = temperCan(s), tg = s.gear[tc[Math.floor(r() * tc.length)]]; temperStep(tg); return 'The moss glows. Your ' + cardOf(tg).name + ' is tempered: ' + D.armsName(tg) + '.'; }
        if (i === 0 && s.cls === 'magician') { var hc = honeCan(s), hid = hc[Math.floor(r() * hc.length)]; s.hone = s.hone || {}; s.hone[hid] = D.honeLv(s, hid) + 1; return 'The moss glows. Your ' + D.HAND_NAME[hid] + ' is honed: ' + D.HAND_NAME[hid] + (s.hone[hid] === 2 ? '++' : '+') + '.'; }
        if (i === 0) return { step: 'swap' }; return 'You pray. Healed ' + heal(s, D.PRAY) + '.';
      } },
    goblin: { name: 'Netted Goblin', scene: 'A goblin hangs in a net, a key on its belt. \u201cLet me down!\u201d',
      lines: function () { return [{ say: 'Free it', sub: '+1 key' }, { say: 'Rob it', sub: D.GOBLIN.gold + ' gold \u00b7 next foe hits +' + D.GOBLIN.hit }, { say: 'Walk on' }]; },
      pick: function (s, i) {
        if (i === 0) { s.keys++; return 'It thanks you with its key. +1 key.'; }
        if (i === 1) { s.gold += D.GOBLIN.gold; nx(s).hit = (nx(s).hit || 0) + D.GOBLIN.hit; return 'You take ' + D.GOBLIN.gold + ' gold. Its friends will hit harder: next foe hits +' + D.GOBLIN.hit + '.'; }
        return 'You walk on.';
      } },
    bridge: { name: 'Rope Bridge', scene: 'An old rope bridge sways over a deep gap.',
      lines: function (s) { return [{ say: 'Cross fast', sub: 'lose ' + D.BRIDGE_HP + ' health \u00b7 next reward: 1 more pick', why: s.hp > D.BRIDGE_HP ? '' : 'Too little health.' }, { say: 'Climb down', sub: 'the next foe is Swift: half your dice on turn 1' }]; },
      pick: function (s, i) {
        if (i === 0) { s.hp -= D.BRIDGE_HP; ouch(s, D.BRIDGE_HP); nx(s).pick = (nx(s).pick || 0) + 1; return 'You cross, cut by the ropes: \u2212' + D.BRIDGE_HP + ' health. Your next reward shows 1 more pick.'; }
        nx(s).swift = 1; return 'You climb down the long way. The next foe sees you first: it is Swift (half your dice on your first turn).';
      } },
    mush: { name: 'Blue Toadstools', scene: 'Fat blue toadstools glow by the path. They smell sweet.',
      lines: function (s) { return [{ say: 'Eat them', sub: '+' + D.MUSH_HP + ' max health \u00b7 Weak 1 at the next fight' }, { say: 'Pick them', sub: 'Herbs +1 use this floor', why: P(s, 'noHerb') ? 'Packrat: no Herbs this run.' : '' }]; },
      pick: function (s, i) {
        if (i === 0) { s.maxHp += D.MUSH_HP; heal(s, D.MUSH_HP); nx(s).weak = 1; return 'You feel big, and a bit dizzy. +' + D.MUSH_HP + ' max health; Weak 1 at the next fight.'; }
        s.herbs = D.herbLeft(s) + 1; return 'Into the bag they go. Herbs +1 this floor.';
      } },
    climber: { name: 'Fallen Climber', scene: 'A climber lies still under the cliff, a pack on their back.',
      lines: function (s) { return [{ say: 'Take the pack', sub: 'a random card \u00b7 next 2 fights: 1 die fewer on turn 1', why: s.cls === 'magician' ? 'The Magician has no cards.' : s.gear.length < D.MAX_GEAR ? (classPool(s).length ? '' : 'Nothing in it you need.') : 'Your gear is full (' + D.MAX_GEAR + ' cards).' }, { say: 'Bury them', sub: '+' + D.BURY_HP + ' max health' },
        { say: 'Read their notes', sub: 'your quest +' + D.XP_QUEST, why: xpQuests(s).length ? '' : 'No quest under way.' }]; },   // v1.86.0
      pick: function (s, i, r) {
        if (i === 2) return 'Their notes tell you where to look.' + evQuest(s);
        if (i === 0) {
          var pool = classPool(s), id = pool[Math.floor(r() * pool.length)];
          s.gear.push({ id: id, up: false }); s.order = D.gearOrder(s); D.questCheck(s);
          nx(s).pack = 2; return 'In the pack: ' + CARDS[id].name + '. It is heavy: your next 2 fights roll 1 die fewer on turn 1.';
        }
        s.maxHp += D.BURY_HP; heal(s, D.BURY_HP); return 'You bury them and rest a moment. +' + D.BURY_HP + ' max health.';
      } },
    mirror: { name: 'Still Pool', scene: 'A still pool shows your gear, but not quite as it is.',
      lines: function (s) { var a = evCards(s, function (g) { return g.up === true; }), b = evCards(s, function (g) { return !g.up && plain(g); }); return [{ say: 'Move a +', sub: 'from one card to another (not the weapon)', why: s.cls === 'magician' ? 'The Magician has no cards.' : !a.length ? 'No card with a + to move.' : !b.length ? 'No card to take it.' : '' }, { say: 'Walk on' }]; },
      pick: function (s, i) { return i === 0 ? { step: 'from' } : 'You walk on.'; } },
    toll: { name: 'Toll Gate', scene: 'A guard in rusty mail blocks the gate. \u201cPay up, or try me.\u201d',
      lines: function (s) { return [{ say: 'Pay ' + D.TOLL.gold + ' gold', why: s.gold >= D.TOLL.gold ? '' : 'You have ' + s.gold + ' gold.' }, { say: 'Pay ' + D.TOLL.hp + ' health', why: s.hp > D.TOLL.hp ? '' : 'Too little health.' }, { say: 'Fight the guard', sub: 'hits like an elite \u00b7 a fight\u2019s reward and a key' }]; },
      pick: function (s, i, r) {
        if (i === 0) { s.gold -= D.TOLL.gold; return 'You pay ' + D.TOLL.gold + ' gold. The guard waves you on.'; }
        if (i === 1) { s.hp -= D.TOLL.hp; ouch(s, D.TOLL.hp); return 'The guard takes a pound of you: \u2212' + D.TOLL.hp + ' health.'; }
        return { fight: true };
      } },
    // Cold Forge (needs notches, v1.62.0): pay 20% of your health now (round down; user 2026-12-08), on the cut.
    forge: { name: 'Cold Forge', scene: 'A cold anvil and a sharp chisel. The iron wants a little of you.',
      lines: function (s) { var hp = D.forgeHp(s); return [{ say: 'Cut a notch', sub: 'costs ' + hp + ' health (a fifth of yours)', why: D.forgeWhy(s) }, { say: 'Walk on' }]; },
      pick: function (s, i) {
        if (i !== 0) return 'You walk on.';
        s.nOffer = { list: D.notchDraw(s, 'rest'), from: 'event', cost: 0, hp: D.forgeHp(s) };
        s.phase = 'notch';
        return { step: 'notch' };
      } },
    echo: { name: 'Shouting Cave', scene: 'A dark cave. Every sound comes back, louder.',
      lines: function (s) { return [{ say: 'Drop a card for good', sub: '+1 die', why: s.cls === 'magician' ? 'The Magician has no cards.' : noGain(s) ? noGainWhy(s) : s.dice >= D.MAX_DICE ? 'You have ' + D.MAX_DICE + ' dice.' : evCards(s, function () { return true; }).length ? '' : 'No card to drop.' }, { say: 'Shout', sub: 'the next foe starts Dazed ' + D.SHOUT }, { say: 'Walk on' }]; },
      pick: function (s, i) {
        if (i === 0) return { step: 'drop' };
        if (i === 1) { nx(s).fweak = D.SHOUT; return 'Your shout rolls ahead of you. The next foe starts Dazed ' + D.SHOUT + '.'; }
        return 'You walk on.';
      } }
  };
  // The event ids a run draws from (D.eventRooms), in a fixed order.
  D.eventIds = function () { return Object.keys(D.EVENTS); };
  // Cold Forge: a fifth of your health now, round down (at least 1); '' or why it is shut.
  D.forgeHp = function (s) { return Math.max(1, Math.floor(s.hp * 0.2)); };
  D.forgeWhy = function (s) {
    if (s.cls === 'magician') return 'The Magician has no cards.';
    if (!D.notchOn(s)) return 'This code has no notches (codes with N).';
    if (!D.notchLeft(s)) return 'You have cut ' + D.NOTCH_MAX + ' notches this run (the most).';
    if (s.hp <= D.forgeHp(s)) return 'Too little health.';
    var list = D.notchDraw(s, 'rest');
    return list.some(function (id) { return !D.notchAny(s, id); }) ? '' : 'No card of yours takes these notches.';
  };
  D.eventOf = function (s) { return s && s.phase === 'event' && s.ev ? D.EVENTS[s.ev.id] : null; };
  // The buttons the event shows now: [{ say, sub, why, card }] (why: '' or why it is shut; card: a gear index).
  D.eventLines = function (s) {
    var e = D.eventOf(s); if (!e) return [];
    var st = s.ev.step, list;
    if (!st) return e.lines(s).map(function (l) { return { say: l.say, sub: l.sub || '', why: l.why || '' }; });
    if (st === 'swap') list = evCards(s, plain);
    else if (st === 'from') list = evCards(s, function (g) { return g.up === true; });
    else if (st === 'to') list = evCards(s, function (g, i) { return !g.up && plain(g) && i !== s.ev.from; });
    else list = evCards(s, function () { return true; });
    return list.map(function (c) { var g = s.gear[c]; return { say: cardOf(g).name, sub: D.typesText(g), why: '', card: c }; }).concat([{ say: 'Back', sub: '', why: '' }]);
  };
  // What the event asks now (the scene, or which card).
  D.eventAsk = function (s) {
    var e = D.eventOf(s); if (!e) return '';
    return { '': e.scene, swap: 'Which card goes in the bowl?', from: 'Which card gives its +?', to: 'Which card takes the +?', drop: 'Which card do you leave in the cave for good?' }[s.ev.step];
  };
  // Pick button i. Returns the result line ('' when the event goes on: a card step, Back) or false.
  D.eventPick = function (s, i) {
    var e = D.eventOf(s), lines = D.eventLines(s), l = lines[i];
    if (!e || !l || l.why) return false;
    var st = s.ev.step, r = stream(mix(s.seed, 17, s.floor, s.at, 1)), out;
    if (st) {
      if (l.card == null) { s.ev.step = st === 'to' ? 'from' : ''; return ''; }   // Back
      var g = s.gear[l.card];
      if (st === 'swap') {
        var ty = D.cardTypes(g)[0], pool = classPool(s).filter(function (id) { return D.cardTypes(id)[0] === ty && !CARDS[id].quest; });
        if (!pool.length) pool = classPool(s);
        var nid = pool[Math.floor(r() * pool.length)], was = cardOf(g).name;
        s.gear[l.card] = { id: nid, up: true }; D.questCheck(s);
        out = 'The moss takes your ' + was + ' and gives back ' + cardOf(s.gear[l.card]).name + '.';
      } else if (st === 'from') { s.ev.from = l.card; s.ev.step = 'to'; return ''; }
      else if (st === 'to') {
        var a = s.gear[s.ev.from]; if (!a || a.up !== true) return false;
        a.up = false; g.up = true;
        out = 'The pool shifts the +: ' + cardOf(a).name + ' and ' + cardOf(g).name + '.';
      } else {
        var dn = cardOf(g).name;
        s.order = D.gearOrder(s).filter(function (k) { return k !== l.card; }).map(function (k) { return k > l.card ? k - 1 : k; });
        s.gear.splice(l.card, 1); D.questCheck(s);
        D.addDie(s, D.sides(s)); if (s.ach) s.ach.die = 1;
        out = 'You leave your ' + dn + ' in the dark. The cave gives you a die: ' + D.diceWords(s) + '.';
      }
    } else {
      s.xpUp = null; s.evQuests = null;
      out = e.pick(s, i, r);
      if (out && out.step === 'notch') return '';   // Cold Forge: the notch screen (Back comes back here)
      if (out && out.step) { s.ev.step = out.step; return ''; }
      if (out && out.fight) { var ps = D.FLOOR_FOES[s.floor - 1], foe = ps[Math.floor(r() * ps.length)]; s.ev = null; startFight(s, foe, 0, false, true); s.fight.toll = true; s.fight.add += D.ELITE_HIT + (L(s) >= 3 ? D.L3_ELITE_HIT : 0); return 'The guard draws a blade.'; }
    }
    // The room is done: like a chest or camp (20 points), back on the map.
    s.rooms++; s.other++; s.evs = (s.evs || 0) + 1; s.cleared[s.floor - 1].push(s.at);
    s.ev = null; s.phase = 'map';
    if (s.xpUp && s.xpUp.pick) { s.phase = 'path'; s.pathTo = 'map'; }   // v1.86.0: a ? XP step to + on a path weapon: pick the path now
    s.said = out;
    return out;
  };
  // Bone Dice Game: the block hole still open now (block and Aura gained so far fill it).
  D.holeLeft = function (f) { return f && f.hole ? Math.max(0, f.hole - Math.max(0, f.pBlock || 0) - Math.max(0, f.aura || 0)) : 0; };
  // The next battle's start (s.nx, set by events).
  function nextFx(s, f, ev) {
    var x = s.nx; if (!x) return;
    if (x.hole) f.hole = x.hole;
    if (x.hit) f.add += x.hit;
    if (x.swift && f.traits.indexOf('swift') < 0) f.traits.push('swift');
    if (x.weak) { if (!ward(s, f, 'weak')) youWeak(f, x.weak); }
    if (x.fweak) addWeak(f, x.fweak);
    if (x.pack > 0) { f.pack = true; x.pack--; }
    if (x.pick) f.morePick = x.pick;
    s.nx = x.pack > 0 ? { pack: x.pack } : null;
  }

  function startFight(s, foeId, start, elite, key) {
    var hp = D.foeHpOf(s, foeId, elite);
    s.phase = 'fight';
    s.fight = { foe: foeId, hp: hp, max: hp, block: 0, burn: 0, rage: 0, stun: false, hex: 0, elite: !!elite, key: !!key,
      add: (FOES[foeId].tut ? 0 : D.HIT_ADD[s.floor - 1]) + (elite ? D.ELITE_HIT + (L(s) >= 3 ? D.L3_ELITE_HIT : 0) + (G(s, 'road') ? D.GIFT_ROAD_HIT : 0) : 0),   // v1.63.0 Bold Detour
      step: start || 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: hp, rr: 0, fixed: null,
      rrLeft: s.rerolls + P(s, 'rr') + (G(s, 'steady') && (L(s) < 3 || s.cls === 'magician') ? 1 : 0), rrN: 0,   // v1.63.0 Spare Throw   // v1.33.0 Paid Rolls; v1.39.0 the Spare Die gives none (it lifts re-rolls)
      fx: (s.rules || 1) >= 2, furyOk: D.hasFury(s), fury: 0, weak: 0, clumsy: 0, freeze: 0, frozen: -1, dodge: false, thrown: {},
      // v1.23.0 Archer: Aim (aimV: the die kept for next turn), Dodge (evade: the next hit misses),
      // Trap (fweak: foe hits -1, foe turns), Corrode (stacks: +1 on every hit the foe takes), Long Bow first die (lb).
      aimV: null, aimed: false, aimD: -1, evade: false, fweak: 0, corrode: 0, lb: {}, cd: {}, nock: null };
    // v1.26.0: rules 3 (Mute moves); the Mage's mana, Aura, Cold Hand (chill: attacks left), Mirror, last spell.
    var f = s.fight;
    f.r3 = (s.rules || 1) >= 3; f.mute = 0;
    f.pv = P(s, 'volley');   // v1.87.0 Volley (signature box)
    if (P(s, 'hit') || G(s, 'edge')) f.glass = P(s, 'hit') + (G(s, 'edge') ? 1 : 0);   // v1.33.0 Glass Heart; v1.63.0 Sharp Mood
    // v1.29.0 tree: Fury at the start (Hot Blood), a tree re-roll (Lucky Roll); threats: hits +1, elites 3 block, Weak 1.
    if (f.furyOk && D.skillStart(s)) f.fury = Math.min(D.furyMax(s), D.skillStart(s));
    if (T(s, 'rr')) { f.trr = T(s, 'rr'); f.trrN = 0; }
    if (T(s, 'startWeak') || W(s, 'uWeak')) addWeak(f, T(s, 'startWeak') + W(s, 'uWeak'));   // v1.37.0 First Snare (Archer tree): the foe starts Weak
    // v1.31.0: guard (its block back each turn, from the start) and traits.
    var ft = D.foeTraits(s, FOES[foeId].boss ? 'boss' : elite ? 'elite' : 'fight');
    f.guard = Math.max(0, ft.guard - (has(s, 'wedge') ? D.WEDGE : 0)); f.traits = ft.traits; f.block = f.guard; f.half = false;   // v1.41.0 Oak Wedge
    if (L(s) >= 2 && ((foeId === 'caller' && L(s) >= 3) || foeId === 'maw')) f.traits.push('waste');   // foe dice round 2: Waste Not (new bosses only)
    if (FOES[foeId].tr) FOES[foeId].tr.forEach(function (t) { if (f.traits.indexOf(t) < 0) f.traits.push(t); });   // v1.93.0 bosses-3: its own trait
    b3Start(s, f);
    if (has(s, 'breaker') && f.traits.length && !(FOES[foeId].tr && FOES[foeId].tr.indexOf(f.traits[0]) >= 0)) f.off = f.traits[0];   // v1.93.0: never a new boss's own trait   // v1.41.0 Trait Breaker
    if (X(s, 'crown') && FOES[foeId].boss) f.crown = true;           // v1.41.0 Bitter Crown (threat): a boss's statuses get past your charms
    if (s.thr) {
      f.add += X(s, 'hit');
      if (f.elite && X(s, 'eblock')) f.block += X(s, 'eblock');
      if (X(s, 'weak')) youWeak(f, X(s, 'weak'));
    }
    // v1.32.0 weapon tree caps for this fight (burn: Dry Wood, Blaze Up, Hot Coals; Corrode: Strong Acid); Embers.
    if (wOn(s)) {
      f.fireCap = D.FIRE_MAX + W(s, 'fireMax');
      f.corCap = D.CORRODE_MAX + W(s, 'corMax');
      if (s.embers) f.burn = Math.min(f.fireCap, s.embers);
    }
    // v1.156.0 the Wyvern's burn stops 2 lower (3; Hot Scales 4): full tree, level 3, every threat won 53% (review rank 8).
    // A fixed cut: never more with threats or marks.
    if (s.weapon === 'wyvern') { f.fireCap = Math.max(1, (f.fireCap || D.FIRE_MAX) - D.WYV_BURN_CUT); if (f.burn > f.fireCap) f.burn = f.fireCap; }
    s.embers = 0;
    if (s.cls === 'mage') {
      if (s.tree || wOn(s)) f.manaCap = D.skillMax(s) + W(s, 'manaMax');
      f.mana = Math.min(D.manaMax(f), (has(s, 'gem') ? Math.min(D.PEARL_KEEP, s.pearl || 0) : 0) + D.skillStart(s) + W(s, 'mstart'));
      f.aura = 0; f.chill = 0; f.mirror = false; f.last = null; f.inked = false; f.wellTop = 0; f.casts = 0;
      f.shock = 0; f.flame = 0; f.allT = 0;   // v1.30.0: Shock and Fire Coat casts (this turn), the turn of the last all-mana spell
      if (T(s, 'auraStart')) addAura(s, f, T(s, 'auraStart'));   // v1.32.0 Aura Start (class tree)
      if (D.wmod(s, 'aura')) addAura(s, f, D.wmod(s, 'aura') + W(s, 'wardAdd'));   // v1.43.0 Kept Ward (quest): under the cap; v1.56.0 + the tree's Ward Aura
      if (D.wmod(s, 'aura') && W(s, 'wardChill')) addChill(s, f, W(s, 'wardChill'));   // v1.56.0 Kept Ward carries Frost Skin's Chill
    }
    s.pearl = 0;
    // v1.28.0 Guardian: Grudge (class start, + what Old Scar carried), Thorns, Taunt, Hold Fast's kept block,
    // Unbreakable (unb: hits of the next move deal 1 at most), Heavy Plate (plate: attack cards 1 less a hit).
    if (D.hasGrudge(s)) {
      if (W(s, 'thornsMax')) f.thornsCap = D.cls('guardian').thornsMax + W(s, 'thornsMax');   // v1.32.0 Long Spikes
      f.grudge = 0; addGrudge(s, f, D.cls('guardian').grudgeStart + T(s, 'grudgeStart') + W(s, 'gstart') + D.wmod(s, 'grudge') + (has(s, 'heart') ? s.scar || 0 : 0));   // v1.29.0 tree: Old Grudge; v1.32.0 Rage Start; v1.43.0 Sore Pride
      f.thorns = 0; f.taunt = false; f.hold = false; f.keep = 0; f.unb = false;
    }
    if (has(s, 'plate')) f.plate = 1;
    s.scar = 0;
    if (s.cls === 'druid' && !s.tut && !FOES[foeId].tut) druidFight(s, f);   // v1.58.0
    s.acorn = 0;
    if (s.cls === 'magician' && !arms(s) && !FOES[foeId].tut) { f.hands = true; f.kinds = 0; f.hn = 0; }
    if (arms(s)) { f.ucyc = {}; f.thorns = 0; f.utrap = W(s, 'uTrap') ? 1 : 0; }   // v1.94.0 the Armsmaster: each box's cycle, Thorns, Trapdoor   // v1.70.0
    nextFx(s, f);   // v1.47.0: what an event left for this battle
    // Foe dice from level 2 (never the practice fight); the Foe Dice threat: a curse die of the floor from the start.
    if (L(s) >= 2 && !FOES[foeId].tut && !s.tut) {
      f.fdLv = L(s); f.fd = [];
      if (X(s, 'fdice')) { var fl = D.FD_FLOOR[s.floor]; f.fdStart = []; addFd(s, f, fl[mix(s.seed, 20, s.floor, s.at, 0, 0) % fl.length], f.fdStart); }
    }
    startTurn(s);
    if (!s.fight.fixed) s.snapFight = s.snapTurn;
  }
  D.startFight = startFight;

  // v1.33.0 sides: die i's own (s.ds; a turn-only extra die past them: the class's).
  function rollFor(s, turn, i, k, sides) {
    var f = s.fight;
    if (f.fixed) { var row = f.fixed[(turn - 1) % f.fixed.length]; return row[i % row.length]; }
    return D.roll(s.seed, s.floor, s.at, turn, i, k, sides || D.sides(s));
  }
  // A die's faces (v1.33.0: d4 or d6; dice made from a die keep its sides).
  function dieSides(s, x) { return (x && x.s) || D.sides(s); }
  D.dieSides = dieSides;
  function mkDie(v, sides, s, more) { var o = { v: v, on: -1 }; if (sides !== D.sides(s)) o.s = sides; for (var k in more) o[k] = more[k]; return o; }
  // v1.94.0 the Armsmaster's turn start: a box whose 4 forms are used resets (a thrown Long Sword is back); the turn's
  // hit perks (weapon tree, W); the Tower Guard: block 2, Thorns +1 (Mute: no Thorns).
  function armsTurn(s, f) {
    f.ubox = {}; f.uhn = 0; f.utmp = 0; f.umis = 0;
    for (var bx in f.ucyc) if (Object.keys(f.ucyc[bx]).length >= 4) { f.ucyc[bx] = {}; if (+bx === 0) f.usr = 0; s.gear.forEach(function (g, gc) { if (g.box === +bx && f.thrown) delete f.thrown[gc]; }); }
    f.uFirst = f.turn === 1 ? W(s, 'uOpen') : 0; f.uSec = W(s, 'uSec'); f.uHit = W(s, 'uHit'); f.uBlk = W(s, 'uBlk'); f.ublk1 = 0;
    passiveBlock(s, f, D.ARMS.guard);
    if (!(f.mute > 0)) addThorns(f, D.ARMS.guardThorns);
  }
  D.armsUsed = function (s, c) { var f = s.fight, g = s.gear[c]; return !!(f && f.ucyc && g && g.box != null && f.ucyc[g.box] && f.ucyc[g.box][g.id]); };
  D.armsBoxUsed = function (s, bx) { var f = s.fight; return !!(f && f.ubox && f.ubox[bx]); };
  // The forms of box bx (gear indexes) and how many of them are used this cycle.
  D.armsForms = function (s, bx) { var out = []; s.gear.forEach(function (g, i) { if (g.box === bx) out.push(i); }); return out; };
  D.armsLeft = function (s, bx) { var f = s.fight, n = 0; D.armsForms(s, bx).forEach(function (c) { if (!D.armsUsed(s, c)) n++; }); return f ? n : 4; };
  // v1.95.0 Slip Free and the Loose Knot: free 1 die a foe took or locked this turn. First a die a trait holds (Dice Thief,
  // Sticky, Doubles: the highest), else one Hex, Cobweb, Bone Splinter or Swift took: the die that was not rolled is rolled
  // now (its own roll, the next die of the turn; the Armsmaster: its value, so a Hex's 4 is back). The Magician: its lowest
  // die a foe locked is unlocked (it re-rolls again). Returns what it did ({ k: 'stuck' | 'took' | 'lock', v, why }) or null.
  var FREE_STUCK = { thief: 1, sticky: 1, pair: 1 };
  function freeDie(s, f) {
    var at = -1, key = f.hands ? 'lock' : 'stuck';
    f.dice.forEach(function (x, i) {
      if (!x[key] || !(f.hands ? D.LOCK[x[key]] : FREE_STUCK[x[key]])) return;
      if (at < 0 || (f.hands ? x.v < f.dice[at].v : x.v > f.dice[at].v)) at = i;
    });
    if (at >= 0) { var why = f.dice[at][key]; delete f.dice[at][key]; return { k: f.hands ? 'lock' : 'stuck', v: f.dice[at].v, why: why, d: at }; }
    if (!(f.took > 0)) return null;
    var i = f.rolled + f.freed, ds = D.diceSides(s), sd = i < ds.length ? ds[i] : d4Gain(s) ? 4 : 6;
    var v = arms(s) ? Math.min(4, i + 1) : rollFor(s, f.turn, i, 0, sd);
    if (P(s, 'heavy')) v = Math.min(sd, v + 1);
    f.took--; f.freed++;
    f.dice.push(mkDie(v, sd, s, { freed: true }));
    return { k: 'took', v: v, d: f.dice.length - 1 };
  }
  D._freeDie = freeDie;   // tests
  // v1.132.2: the Armsmaster's dice back to its rule (a run, or a snap of one): 4 dice; a fight's extra free dice go
  // (they come after the 1, 2, 3, 4, so no die index moves).
  function armsDice(o) {
    o.dice = D.ARMS_DICE; o.ds = dsOf(D.ARMS_DICE, 4);
    var f = o.phase === 'fight' && o.fight;
    if (f && Array.isArray(f.dice)) while (f.dice.length > D.ARMS_DICE && !(f.dice[f.dice.length - 1].on >= 0)) f.dice.pop();
  }
  function startTurn(s) {
    var f = s.fight;
    f.turn++;
    s.turns++;
    f.pBlock = (f.keep || 0) + (f.shell || 0);   // v1.28.0 Hold Fast: block not lost last turn stays (0 for everyone else); v1.41.0 Snail Shell
    if (f.keep != null) f.keep = 0;
    f.uses = {};
    f.rr = 0;
    f.turnHp = f.hp;
    f.scorn = 0; f.shrN = 0;   // v1.93.0 Scorn and Shrug count this turn
    if (arms(s) && f.ucyc) armsTurn(s, f);
    if (arms(s)) { f.uhurt = Math.max(0, (f.uhp == null ? s.hp : f.uhp) - s.hp); f.uhp = s.hp; }   // v1.134.0 Grudge Mace+: health lost since your last turn
    if (f.thorns != null && has(s, 'bark')) addThorns(f, 1);   // v1.28.0 Bark Plate
    if (f.thorns != null && W(s, 'bark')) addThorns(f, W(s, 'bark'));   // v1.32.0 Bark Grip (Spiked Shield tree)
    // Sling Stone: one more die this turn (never more than one, however many were used).
    // v1.33.0: each die rolls its own sides (s.ds); Heavy Dice (pact): 1 die fewer, each 1 higher; Early Die: a d6 on turn 1.
    var ds = f.fixed ? dsOf(s.dice, D.sides(s)) : D.diceSides(s);
    var n = Math.max(1, s.dice - f.hex - P(s, 'fewer')) + (f.sling ? 1 : 0);
    var took = Math.max(1, s.dice - P(s, 'fewer')) + (f.sling ? 1 : 0) - n, n1;   // v1.95.0 dice a foe took (Hex, Cobweb, Bone Splinter, Swift): freeDie
    if (f.turn === 1 && has(s, 'crank')) n = Math.max(1, n - 1);   // Slow Crank (curse, v1.23.1)
    if (f.turn === 1 && has(s, 'early')) n++;
    if (f.owl) n += D.boostOf(s).die || 0;   // v1.58.0 the Owl: more dice a turn
    if (f.grip) { n = Math.max(1, n - 1); f.grip = false; }   // v1.62.0 Lead Hilt (a twisted notch): 1 fewer die the turn after
    if (f.turn === 1 && G(s, 'steady') && L(s) >= 3 && !f.fixed && !arms(s)) n++;   // v1.63.0 Spare Throw at level 3 (v1.89.0; was 5); the Armsmaster: below
    if (f.turn === 1 && f.pack) n = Math.max(1, n - 1);   // v1.47.0 Fallen Climber's heavy pack
    if (noGain(s)) n = Math.min(n, s.dice);   // Sentry Oath (the Mage): you never gain a die (Sling Stone, Early Die, the Owl, Spare Throw); the others: as d4s
    var xsd = d4Gain(s) ? 4 : 6;
    // v1.82.0 the Magician: always 10 dice; Hex, Cobweb and Bone Splinter lock one each instead.
    var klock = [];
    if (f.hands) { for (var hx = 0; hx < f.hex; hx++) klock.push('hex'); for (hx = 0; hx < fdN(f, 'web'); hx++) klock.push('web'); for (hx = 0; hx < (f.splint || 0); hx++) klock.push('splint'); }
    if (f.fd) { n1 = n; n = Math.max(1, n - fdN(f, 'web') - (f.splint || 0)); took += n1 - n; f.splint = 0; f.rustU = 0; }   // foe dice: Cobweb, Bone Splinter
    // v1.91.1 Swift (issue #16; was a free foe move before turn 1): turn 1 rolls half the dice it would (round down, 1 at
    // least), counted after every other change. The last ones go: extra dice (gear, Early Die, Spare Throw) before your
    // own. The Magician keeps 10 dice: half of the ones not locked yet lock (round up), like Hex.
    var swiftT = f.turn === 1 && !f.fixed && tr(f, 'swift');
    if (swiftT && !f.hands) { n1 = n; n = Math.max(1, Math.floor(n / 2)); took += n1 - n; }
    f.took = f.hands || f.fixed ? 0 : took; f.rolled = n; f.freed = 0;
    if (swiftT && f.hands) { var kfree = Math.max(0, D.KDICE - klock.length); for (hx = 0; hx < kfree - Math.floor(kfree / 2); hx++) klock.push('swift'); }
    f.hex = 0; f.sling = false;
    f.dice = [];
    f.wait = {};   // v1.33.0 two-dice cards: the die waiting on each card
    if (f.hands) { f.smag = f.smagNext || 0; f.smagNext = 0; f.hn = 0; f.mag = 0; f.chainN = 0; f.chainHurt = 0; f.kt = null; f.ktj = -1; handDeal(s, f, klock); n = 0; }   // v1.82.0
    for (var i = 0; i < n; i++) {
      var sd = i < ds.length ? ds[i] : xsd, rv = arms(s) ? Math.min(4, i + 1) : rollFor(s, f.turn, i, 0, sd);   // v1.94.0 the Armsmaster: 1, 2, 3, 4 (a 5th: 4)
      if (P(s, 'heavy')) rv = Math.min(sd, rv + 1);
      f.dice.push(mkDie(rv, sd, s));
    }
    // v1.33.0 Chain Roll (pact): a die on its top face rolls 1 more die (P chain a turn at most); a turn with a 1 costs 1 health.
    if (P(s, 'chain') && !f.fixed && !f.hands && !noGain(s)) {
      var tops = f.dice.filter(function (x) { return x.v === dieSides(s, x); }).length, xn = Math.min(tops, P(s, 'chain'));
      for (var j = 0; j < xn; j++) { var xs = d4Gain(s) ? 4 : dieSides(s, f.dice[j]); f.dice.push(mkDie(rollFor(s, f.turn, 40 + j, 0, xs), xs, s, { chain: true })); }
      var ones = f.dice.filter(function (x) { return x.v === 1; }).length >= (P(s, 'chainOnes') || 1) ? 1 : 0, oh = Math.max(0, Math.min(ones, s.hp - 1));
      s.hp -= oh; f.chainHurt = oh; ouch(s, oh);
    }
    if (f.turn === 1 && arms(s) && G(s, 'steady') && L(s) >= 3 && !f.fixed && f.dice[0] && f.dice[0].v === 1) f.dice[0].v = 4;   // v1.132.2 Spare Throw, the Armsmaster (design 5): turn 1, the 1 is a 4 (was a 5th die)
    if (has(s, 'rabbit') && f.dice[0]) f.dice[0].v = Math.min(dieSides(s, f.dice[0]), f.dice[0].v + 1);
    if (f.fd && f.fd.length) fdFrost(s, f);   // foe dice: Hoarfrost (after the Rabbit Foot)
    if (f.traits && f.traits.length) stuckDice(s, f);   // v1.31.0 Dice Thief, Sticky, Doubles
    // v1.95.0 Loose Knot: once a fight, the first turn a foe takes or locks a die, it is yours again.
    if (has(s, 'loose') && !f.looseUsed && !f.fixed) { var lk = freeDie(s, f); if (lk) { f.looseUsed = true; f.looseT = f.turn; f.looseHow = lk; } }
    if (has(s, 'boots')) passiveBlock(s, f, 1);
    // v1.58.0 Druid: the Owl's free re-rolls a turn; Moult Charm (Grove resting); the Grove opens again (Rain Bowl).
    if (f.grove != null) {
      f.orr = f.owl ? D.boostOf(s).rr || 0 : 0;
      if (D.resting(f) && has(s, 'moult')) passiveBlock(s, f, D.MOULT_BLK);
      if (f.restTo && f.restTo + 1 === f.turn && !f.owl) { f.openEv = []; groveOpened(s, f, f.openEv); }
    }
    if (f.turn === 1 && has(s, 'iron')) passiveBlock(s, f, 3);
    if (f.turn === 1 && (T(s, 'block') || W(s, 'uGuard'))) passiveBlock(s, f, T(s, 'block') + W(s, 'uGuard'));   // v1.29.0 Guard Up
    if (f.mana != null && f.root) { f.rooted = addMana(f, f.root); f.root = 0; }   // v1.56.0 Slow Root: last turn's first die again
    if (f.mana != null) { f.wellTop = 0; f.shock = W(s, 'keepShock') ? Math.floor((f.shock || 0) / 3) : 0; f.flame = 0; f.blood = 0; }   // v1.32.0 Held Charge   // v1.26.0 Storm Well +: the highest die in the well this turn; v1.30.0 Shock
    // v1.23.0 Aim: the die kept last turn comes back after the rolled ones (rolls keep their index).
    f.lb = {}; f.vol = {};
    if (f.nock && f.nock.until < f.turn) f.nock = null;
    else if (f.nock && f.nock.drop) { f.nock.n -= f.nock.drop; delete f.nock.drop; }   // v1.33.0 Nock (even): +1 less next turn
    if (f.tcor && f.tcor.until <= f.turn) { f.corrode = Math.max(0, (f.corrode || 0) - f.tcor.n); f.tcor = null; }   // v1.33.0 Trap's Corrode goes
    if (T(s, 'aim2')) f.freeAimUsed = false;   // v1.32.0 Twin Aim: a 2nd Aim every turn
    if (T(s, 'aimUp')) { if (f.aimV != null) f.aimV = Math.min(D.sides(s), f.aimV + 1); if (f.aimF != null) f.aimF = Math.min(D.sides(s), f.aimF + 1); }   // v1.32.0 Sure Aim
    if (f.aimV != null) f.dice.push(f.aimS ? { v: f.aimV, on: -1, aim: true, s: f.aimS } : { v: f.aimV, on: -1, aim: true });
    if (f.aimV2 != null) f.dice.push({ v: f.aimV2, on: -1, aim: true });   // Big Quiver
    if (f.aimF != null) f.dice.push(f.aimFS ? { v: f.aimF, on: -1, aim: true, s: f.aimFS } : { v: f.aimF, on: -1, aim: true });     // v1.29.0 Quick Aim: the 2nd aimed die
    // v1.25.0 Prism Quiver: an aimed die remembers its number (v0) and can go 1 up or down (D.prismSet).
    if (has(s, 'prism')) f.dice.forEach(function (x) { if (x.aim) x.v0 = x.v; });
    f.aimV = null; f.aimV2 = null; f.aimed = false; f.aimD = -1; f.aimF = null; f.aimFD = -1;
    // v1.21.0: a dodge lasts the turn it was made; Freeze picks one usable card (seeded).
    f.dodge = false;
    f.leap = false;   // v1.32.1 Quick Return: a leap lasts the turn too
    f.frozen = -1; f.frz = false;
    if (fdN(f, 'splint') && !has(s, 'coal')) f.freeze = Math.max(f.freeze || 0, 1);   // foe dice: Bone Splinter (Warm Coal stops it)
    if (f.freeze > 0) {
      f.freeze--;
      if (f.hands) f.frz = true;   // v1.82.0 the Magician: 1 re-roll fewer this turn
      var can = [];
      // v1.30.1: never the locked slot-1 card (the weapon, the Mage's well): a frozen well left the Mage nothing to do.
      s.gear.forEach(function (g, c) { if (!D.locked(s, c) && !D.thrownLeft(f, c) && !(cardOf(g).once && f.spent[c])) can.push(c); });
      if (can.length) f.frozen = can[mix(s.seed, 9, s.floor, s.at, f.turn) % can.length];
    }
    if (f.hands) handStart(s, f);   // v1.82.0 the turn's free re-rolls, Chain Roll
    // Foe dice round 2: the Sentry Die (its own d4, stream 21), a Drink turn (D.intent).
    f.sd = f.fd && D.sentryOn(s) ? { v: sdRoll(s, f, 0), on: -1 } : null;
    f.drk = f.fd && D.intent(f).drink && !f.stun ? { x: 0 } : null;
    if (!f.fixed) s.snapTurn = snap(s);
  }
  D.sentryOn = function (s) { return !s.tut && ((s.cls === 'guardian' && T(s, 'sentry') > 0) || P(s, 'sentry') > 0); };
  function sdRoll(s, f, k) { return 1 + Math.floor(mix(s.seed, 21, s.floor, s.at, f.turn, k) / 4294967296 * 4); }
  // Damage the foe takes in your turn: on a Drink turn it goes into f.drk.x (the boss takes none now; endTurn splits it).
  function foeTake(f, n) { if (n <= 0) return; if (f.drk) f.drk.x += n; else f.hp -= n; }
  // Drink: X splits in thirds (each D.FDT.drinkCap at most): back at you, the boss's heal, its block next turn; the rest gets through.
  D.drinkSplit = function (x) { var t = Math.min(D.FDT.drinkCap, Math.floor(x / 3)); return { back: t, heal: t, guard: t, through: x - 3 * t }; };

  // ---- restart turn / restart battle (v1.21.0) ----
  // A snapshot of the whole run (as JSON) when your turn began and when the fight began.
  // Saved with the run, so a restart works after a reload. Rolls are seeded, so the same
  // dice come back. Only in a fight while you are alive; each restart is counted (s.restarts)
  // and shown on the run-over screen, the share text and On this code. Time keeps running.
  var KEEP = ['snapTurn', 'snapFight', 'restarts', 'elapsed', 'started', 'paused', 'recorded', 'lostSnap'];
  function snap(s) {
    var o = {};
    for (var k in s) if (KEEP.indexOf(k) < 0) o[k] = s[k];
    return JSON.stringify(o);
  }
  function restoreSnap(s, json) {
    var o = JSON.parse(json);
    for (var k in s) if (KEEP.indexOf(k) < 0 && !(k in o)) delete s[k];
    for (k in o) s[k] = o[k];
    s.restarts = (s.restarts || 0) + 1;
  }
  // '' or why it cannot restart now. what: 'turn' or 'fight'.
  D.cantRestart = function (s, what) {
    if (!s || s.phase !== 'fight' || !s.fight || s.fight.fixed) return 'Only in a fight.';
    if (s.hp <= 0) return 'You are out of health.';
    var j = what === 'turn' ? s.snapTurn : s.snapFight;
    if (!j) return 'Nothing to go back to.';
    if (j === snap(s)) return what === 'turn' ? 'Nothing done this turn yet.' : 'The fight just started.';
    return '';
  };
  // v1.33.0 Retry fight (the run-over screen after a lost fight): back to that fight's start, as Restart battle does.
  // No limit (Restart battle has none); each retry counts as a restart (shown on the result and On this code).
  // v1.33.0 Resign (the Pause screen): end the run now as a loss (s.over.cause 'resigned'); same end screen and Pips as a loss.
  D.cantResign = function (s) { return !s || s.tut || !s.code || s.phase === 'over' || s.phase === 'tutdone' ? 'No run to give up.' : ''; };
  D.resign = function (s) {
    if (D.cantResign(s)) return false;
    s.snapTurn = s.snapFight = null; delete s.lostSnap;
    endRun(s, false);
    s.over.cause = 'resigned';
    return true;
  };
  D.cantRetry = function (s) {
    if (!s || s.phase !== 'over' || !s.over || s.over.won) return 'Only after a lost fight.';
    if (!s.lostSnap) return 'Nothing to go back to.';
    return '';
  };
  D.retryFight = function (s) {
    if (D.cantRetry(s)) return false;
    var j = s.lostSnap;
    restoreSnap(s, j);
    delete s.lostSnap;
    s.snapFight = s.snapTurn = j;
    return true;
  };
  D.restartTurn = function (s) {
    if (D.cantRestart(s, 'turn')) return false;
    restoreSnap(s, s.snapTurn);
    return true;
  };
  D.restartFight = function (s) {
    if (D.cantRestart(s, 'fight')) return false;
    restoreSnap(s, s.snapFight);
    s.snapTurn = s.snapFight;
    return true;
  };

  D.intent = function (f) {
    var mvs = f.phase2 && FOES[f.foe].moves2 ? FOES[f.foe].moves2 : FOES[f.foe].moves, mv = mvs[f.step % mvs.length], taunted = false;   // foe dice round 2: the Drain Maw's get-up moves
    // v1.28.0 Taunt: a move that is not an attack turns into the foe's first attack (no status). The step still moves on by 1.
    // v1.93.0 Wind-Up: the wind-up move, then the Blow (double its biggest hit; a 20-damage turn stuns it). Taunt does not change them.
    var wu = tr(f, 'windup') ? (f.wind ? 'blow' : (f.wuN || 0) % D.B3.windEvery === D.B3.windEvery - 1 ? 'wind' : '') : '';
    if (wu === 'blow') mv = hit(D.B3.windX * bigHit(f.foe), 1, 'Blow');
    // v1.28.0 Taunt: a move that is not an attack turns into the foe's first attack (no status). The step still moves on by 1.
    // v1.93.0 The Pale Hour has no attack: Taunt makes it Touch (D.B3.touch).
    if (wu !== 'blow' && f.taunt && mv.k !== 'hit') { mv = firstHit(f.foe) < 0 ? hit(D.B3.touch, 1, 'Touch') : FOES[f.foe].moves[firstHit(f.foe)]; taunted = true; }
    if (f.doomEnd) { mv = hit(D.B3.end, 1, 'End'); wu = 'end'; }   // v1.93.0 Wane: you are at 1 health
    var o = { k: mv.k, name: mv.name, n: mv.n || 0, x: mv.x || 1, stun: f.stun || !!f.held };   // v1.56.0 Stall Shot: a held move counts as stuck
    if (wu === 'blow') { o.blow = true; o.need = D.B3.windNeed; o.got = Math.max(0, f.turnHp - f.hp); if (o.got >= o.need) o.stun = o.broke = true; }
    if (wu === 'end') o.end = true;
    if (wu === 'wind') o.wind = true;   // v1.93.0 Wind-Up: its normal move, and it winds up
    if (mv.g) o.g = mv.g;   // v1.93.0: block on a move that is not a guard (The Pale Hour)
    if (taunted) o.taunt = true;
    if (f.held && !f.stun) o.held = true;
    if (mv.k === 'hit' && !o.end) o.n += f.rage + (f.add || 0) + (tr(f, 'scorn') ? f.scorn || 0 : 0);   // v1.93.0 Scorn: + the block cards you played this turn
    if (mv.k === 'hit' && f.fweak > 0) { o.weak = D.foeWeakCut(o.n); o.n -= o.weak; }   // v1.92.0: foe Weak, each hit 30% less
    // v1.26.0 Cold Hand; v1.30.0 Chill: each attack uses 1 Chill: it hits once fewer, or a single hit deals 2 less. A guard waits.
    if (mv.k === 'hit' && f.chill > 0) { if (o.x >= 2) o.x--; else o.n = Math.max(0, o.n - 2); o.chill = true; }
    // v1.37.0 Burr Arrow (f.pin): the next attack hits once fewer, 1 hit at least (so it is no Duck twin).
    if (mv.k === 'hit' && f.pin && o.x >= 2) { o.x--; o.pin = true; }
    if (mv.k === 'hit' && f.numb > 0) { o.n = Math.max(0, o.n - f.numb); o.numb = true; }   // v1.56.0 Dull Sting
    if (wu && wu !== 'wind') return o;   // Blow, End: no status, no foe die
    var fx = taunted ? null : D.fxOf(f, f.step % FOES[f.foe].moves.length);
    if (fx) o.fx = fx;
    var fdm = taunted ? null : mv.fd && f.fdLv ? mv.fd : mvs === FOES[f.foe].moves ? fdOf(f, f.step % mvs.length) : null;   // foe dice: the die this move brings
    if (fdm) o.fd = fdm;
    var fdx = fdm && !mv.fd && D.FD_MOVES[f.foe][f.step % mvs.length].as;   // Cairn Mother's Plant (level 3): Punch 5, once
    if (fdx) { o.x = fdx.x; o.name = fdx.name; }
    if (mv.drink && !taunted && f.fdLv) o.drink = true;   // Drink: your damage this turn splits
    if (mv.rev) o.rev = f.fdGone && f.fdGone.length ? f.fdGone[f.fdGone.length - 1].id : '';   // foe dice: Revive brings back the last summon you cleared
    return o;
  };
  D.intentText = function (f) {
    var i = D.intent(f), t;
    if (i.k === 'hit' && !i.end && !i.blow) t = (i.drink ? 'Drink: your hits split + ' : i.fd === 'bomb' && i.name === 'Plant' ? 'Plant: Punch ' : '') + (i.fd === 'bomb' && i.name === 'Plant' ? '' : i.name + ' ') + i.n + (i.x > 1 ? ' \u00d7 ' + i.x : '');
    else if (i.end) t = 'End ' + i.n + ' (you are at 1 health)';
    else if (i.blow) t = 'Blow ' + i.n + ' (deal ' + i.need + ' this turn to stun it: ' + Math.min(i.got, i.need) + '/' + i.need + ')';
    else if (i.k === 'guard') t = (i.rev != null ? 'Revive: ' : i.name === 'Plant' ? 'Plant: ' : i.name !== 'Guard' ? i.name + ': ' : '') + 'Guard ' + i.n;
    else if (i.k === 'rage') t = i.name + ': hits +' + i.n;
    else if (i.k === 'heal') t = i.name + ': heal ' + i.n;
    else if (i.k === 'call') t = i.name + ': ' + D.FDICE[i.fd].name;
    else if (i.k === 'fester') t = i.name + ': your curse dice +' + i.n;
    else t = i.name + ': you roll 1 die less';
    if (i.g) t += ' + Guard ' + i.g;
    if (i.wind) t += ' + Wind-Up (next: a Blow)';
    if (i.fx) for (var k in i.fx) t += ' + ' + D.STATUS[k].name + (k === 'freeze' || k === 'mute' ? '' : ' ' + i.fx[k]);
    if (i.fd && i.k !== 'call') t += ' + ' + D.FDICE[i.fd].name;
    if (i.rev != null) t += i.rev ? ' + back: ' + D.FDICE[i.rev].name : ' (nothing to bring back)';
    if (i.chill) t += ' (Chill)';
    if (i.taunt) t += ' (Taunt)';
    if (i.pin) t += ' (Burr)';   // v1.37.0 Burr Arrow: one hit fewer
    return i.held ? 'Held (no ' + t + ' this turn)' : i.broke ? 'Stunned (no Blow ' + i.n + ')' : i.stun ? 'Stuck in the net (no ' + t + ')' : t;
  };
  // v1.137.2 the same move as an icon line (dice-icons.js grammar: 'Bite 3 × 2' -> '3 {fist} ×2'), or null: it shows long.
  // shortcut: the rare boss lines (End, Blow, Stunned) stay long; give them a line if players ask.
  var FX_IC = { weak: 'weak', clumsy: 'clumsy', freeze: 'frozen', mute: 'mute' };
  D.intentShort = function (f) {
    var i = D.intent(f), t;
    if (i.end || i.blow || i.broke) return null;
    var pre = function () { return i.rev != null ? 'Revive: ' : i.name === 'Plant' ? 'Plant: ' : ''; };
    // v1.153.0 the move's name stays in the line ('Slap 6 {fist}'; 'Guard 6 {guard}, blocks your hits'): a number alone said too little.
    if (i.k === 'hit') t = (i.drink ? 'Drink: your {fist} splits · ' : i.fd === 'bomb' && i.name === 'Plant' ? 'Plant: ' : '') + (i.fd === 'bomb' && i.name === 'Plant' ? 'Punch ' : i.name + ' ') + i.n + ' {fist}' + (i.x > 1 ? ' \u00d7' + i.x : '');
    else if (i.k === 'guard') t = (pre() || (i.name !== 'Guard' ? i.name + ': ' : '')) + 'Guard ' + i.n + ' {guard}, blocks your hits';
    else if (i.k === 'rage') t = i.name + ': each hit +' + i.n + ' {fist}';
    else if (i.k === 'heal') t = i.name + ': ' + i.n + ' {heart}';
    else if (i.k === 'call') t = i.name + ': ' + D.FDICE[i.fd].name;
    else if (i.k === 'fester') t = i.name + ': your curse dice +' + i.n;
    else t = i.name + ': roll 1 die fewer';
    if (i.g) t += ' + ' + i.g + ' {guard}';
    if (i.wind) t += ' + Wind-Up';
    if (i.fx) for (var k in i.fx) t += ' + {' + (FX_IC[k] || k) + '}' + (k === 'freeze' || k === 'mute' ? '' : i.fx[k]);
    if (i.fd && i.k !== 'call') t += ' + ' + D.FDICE[i.fd].name;
    if (i.rev != null) t += i.rev ? ' + back: ' + D.FDICE[i.rev].name : ' (none to bring back)';
    if (i.chill) t += ' ({chill})';
    if (i.taunt) t += ' (Taunt)';
    if (i.pin) t += ' (Burr)';
    return i.held ? 'Held (no ' + t + ')' : i.stun ? 'Netted (no ' + t + ')' : t;
  };
  // The move after next (Spyglass), as it reads now.
  D.intentAfterText = function (f) {
    var g = JSON.parse(JSON.stringify(f));
    g.step++; g.stun = false; if (g.taunt) g.taunt = false;
    return D.intentText(g);
  };
  // Damage the foe's next move would do to you after your block (0 for non-hits).
  D.incoming = function (f) {
    var i = D.intent(f);
    if (i.k === 'hit' && !i.stun && !f.dodge && f.leap) return Math.min(f.unb ? 1 : 99, D.leapHit(i.n)) * (i.x - (f.evade ? 1 : 0));   // v1.32.1
    return i.k === 'hit' && !i.stun && !f.dodge ? (f.unb ? Math.min(i.n, 1) : i.n) * (i.x - (f.evade ? 1 : 0)) : 0;
  };

  // ---- Aim (v1.23.0, the Archer): once a turn, set one unused die aside for next turn ----
  // '' or why die d cannot be aimed now.
  D.cantAim = function (s, d) {
    var f = s.fight, die = f && f.dice[d];
    if (!f || s.phase !== 'fight' || !D.cls(s.cls).aim) return 'Only the Archer can aim.';
    if (!die) return 'No such die.';
    if (f.aimed && !(T(s, 'freeAim') && !f.freeAimUsed)) return 'You aimed a die this turn already.';   // v1.29.0 Quick Aim: once a fight, a 2nd
    if (die.on >= 0) return 'That die is used.';
    if (die.aim) return 'This die was aimed last turn. Use it now.';
    if (die.stuck) return 'That die is ' + D.STUCK[die.stuck] + ' this turn.';
    if (f.mute > 0) return 'You are Mute this turn: no Aim.';
    return '';
  };
  D.aim = function (s, d) {
    if (D.cantAim(s, d)) return false;
    var f = s.fight;
    f.dice[d].on = D.AIM;
    if (f.aimed) { f.aimF = f.dice[d].v; f.aimFD = d; f.freeAimUsed = true; f.aimFS = f.dice[d].s; return true; }   // v1.29.0 Quick Aim
    f.aimV = f.dice[d].v; f.aimed = true; f.aimD = d; f.aimS = f.dice[d].s;   // v1.33.0: a d4 stays a d4
    if (f.aimT !== f.turn) { f.aimT = f.turn; f.aimN = (f.aimN || 0) + 1; }   // v1.87.0 turns you aimed (the Magician box task)
    return true;
  };
  // Take back the die aimed this turn.
  D.unaim = function (s) {
    var f = s.fight;
    if (f && f.aimF != null && f.aimFD >= 0 && f.dice[f.aimFD]) { f.dice[f.aimFD].on = -1; f.aimF = null; f.aimFD = -1; f.freeAimUsed = false; return true; }
    if (!f || !f.aimed || f.aimD < 0 || !f.dice[f.aimD]) return false;
    f.dice[f.aimD].on = -1;
    f.aimV = null; f.aimed = false; f.aimD = -1;
    if (f.aimT === f.turn) { f.aimT = null; f.aimN = Math.max(0, (f.aimN || 0) - 1); }
    return true;
  };

  // Can die d go on card c now? Returns '' or the reason it cannot.
  D.why = function (s, d, c) {
    var f = s.fight, die = f && f.dice[d], g = s.gear[c];
    if (!die || !g) return 'No such die or card.';
    if (die.on >= 0) return 'That die is used.';
    if (die.stuck) return 'That die is ' + D.STUCK[die.stuck] + ' this turn.';
    var cd = cardOf(g, s);
    if (cd.spell) return cd.name + ' is a spell: it takes no die. Tap it to cast.';
    if (cd.once && f.spent[c]) return cd.name + ' works once a fight.';
    var back = D.thrownLeft(f, c);
    if (back) return cd.name + ' is thrown. ' + (back > D.THROW_BACK ? 'It is gone for this fight.' : 'It is back in ' + back + (back === 1 ? ' turn.' : ' turns.'));
    if (f.frozen === c) return cd.name + ' is frozen this turn.';
    if (arms(s) && g.box != null) { if (f.ubox && f.ubox[g.box]) return 'The ' + D.ARMS_BOXN[g.box] + ' box has a value this turn.'; if (D.armsUsed(s, c)) return cd.name + ' is used this cycle.'; }
    var rest = D.coolLeft(f, c);
    if (rest) return cd.name + ' is ready again in ' + rest + (rest === 1 ? ' turn.' : ' turns.');
    if ((f.uses[c] || 0) >= cd.per) return cd.name + (cd.many ? ' has ' + cd.per + ' dice' : cd.per > 2 ? ' is used ' + cd.per + ' times' : cd.per > 1 ? ' is used twice' : ' is used') + ' this turn.';
    // v1.33.0 two-dice cards: a 2nd die must make the pair with the one waiting.
    var wt = cd.duo && f.wait ? f.wait[c] : null;
    if (wt != null && f.dice[wt]) {
      if (!D.duoFits(cd.duo, f.dice[wt].v, die.v)) return cd.name + ' needs ' + D.duoWords(cd.duo) + ': a ' + f.dice[wt].v + ' and a ' + die.v + ' do not make it.';
      return '';
    }
    if (g.id === 'fan' && !(f.burn > 0)) return cd.name + ' needs the foe burning.';   // v1.39.0
    // v1.58.0 Druid: the Grove shut (the Owl, its rest), cards that need it open, the Seed on turn 1, Green Mend's pips.
    if (f.grove != null && (cd.grove || cd.groveOpen || g.id === 'shiftstep')) {
      if (f.owl) return 'The Grove is shut: you are the Owl for this fight.';
      var rl = D.restLeft(f);
      if (rl && cd.grove && !(W(s, 'restDie') && (f.uses[c] || 0) < W(s, 'restDie'))) return 'The Grove rests ' + rl + (rl === 1 ? ' more turn.' : ' more turns.');
      if (rl && cd.groveOpen) return cd.name + ' needs the Grove open (it rests ' + rl + (rl === 1 ? ' more turn).' : ' more turns).');
      if (g.id === 'seed' && f.turn === 1) return 'The Seed works from turn 2.';
      if (g.id === 'greenmend' && f.grove < D.MEND_PIPS) return cd.name + ' needs ' + D.MEND_PIPS + ' pips in the Grove.';
    }
    if (f.grove == null && (cd.grove || cd.groveOpen)) return cd.name + ' needs the Grove.';
    var nw = notchStop(s, f, c, cd, die.v);   // v1.62.0 twisted notches: their downsides
    if (nw) return nw;
    var need = D.needOf(s, c);
    if (g.id === 'volley' && f.vol && f.vol[c] != null && die.v !== f.vol[c]) return cd.name + ' takes a 2nd ' + f.vol[c] + ' now.';
    if (!D.fits(need, die.v) && !arms(s)) return cd.name + ' takes ' + (need === 'odd' || need === 'even' ? 'an ' + need + ' die' : D.needText(need) === 'any' ? 'any die' : 'a ' + D.needText(need)) + '.';
    return '';
  };

  // Turns a throw puts the Long Sword away for (v1.32.1: Quick Return, for the run's weapon only).
  D.throwBack = function (s, c) { return D.THROW_BACK + (wOn(s) && D.locked(s, c) ? W(s, 'back') : 0); };
  // What one foe hit of n deals on a leap (Quick Return's throw turn): a quarter, round up, past any block.
  D.leapHit = function (n) { return Math.ceil(n * D.LEAP_TAKE); };
  // v1.33.0 All to Well (the Mage): the well's card index, and every unused die that fits it put in, in order.
  D.wellCard = function (s) { for (var c = 0; c < s.gear.length; c++) if (cardOf(s.gear[c]).well) return c; return -1; };
  D.canAllWell = function (s) {
    var f = s.fight, w = D.wellCard(s);
    if (!f || s.phase !== 'fight' || w < 0 || f.mana >= D.manaMax(f)) return false;   // at the mana cap a die would be lost
    for (var d = 0; d < f.dice.length; d++) if (f.dice[d].on < 0 && !D.why(s, d, w)) return true;
    return false;
  };
  D.allToWell = function (s) {
    var w = D.wellCard(s), ev = [], n = 0;
    if (!D.canAllWell(s)) return { ok: false, ev: ev, n: 0 };
    for (var d = 0; d < s.fight.dice.length && s.phase === 'fight'; d++) {
      if (s.fight.mana >= D.manaMax(s.fight)) break;
      if (s.fight.dice[d].on >= 0 || D.why(s, d, w)) continue;
      var r = D.place(s, d, w);
      if (r.ok) { n++; ev = ev.concat(r.ev); }
      if (!s.fight) break;
    }
    return { ok: n > 0, ev: ev, n: n };
  };
  // Turns until a thrown Long Sword is back (v1.26.0); 0 = in hand. A save from before v1.26.0 has true: gone for the fight (99).
  D.thrownLeft = function (f, c) {
    var t = f && f.thrown && f.thrown[c];
    if (!t) return 0;
    return t === true ? 99 : t > f.turn ? t - f.turn : 0;
  };
  // Turns until a resting card (Dodge, Trap) is ready again; 0 = ready.
  D.coolLeft = function (f, c) { return f && f.cd && f.cd[c] > f.turn ? f.cd[c] - f.turn : 0; };
  // Prism Quiver (v1.25.0): the numbers an aimed die can be (its own, 1 up, 1 down; 1-6), or [] if none.
  D.prismChoices = function (s, d) {
    var f = s.fight, x = f && f.dice[d];
    if (!x || !x.aim || x.on >= 0 || x.v0 == null || !has(s, 'prism')) return [];
    return [x.v0 - 1, x.v0, x.v0 + 1].filter(function (v) { return v >= 1 && v <= 6; });
  };
  D.prismSet = function (s, d, v) {
    if (D.prismChoices(s, d).indexOf(v) < 0) return false;
    s.fight.dice[d].v = v;
    return true;
  };

  // v1.41.0 Sly Die (artifact): once a fight, one unused die goes to its top face. '' or why die d cannot.
  D.cantSly = function (s, d) {
    var f = s.fight, x = f && f.dice[d];
    if (!f || s.phase !== 'fight' || !has(s, 'sly')) return 'You have no Sly Die.';
    if (f.slyUsed) return 'Sly Die: used this fight.';
    if (!x) return 'No such die.';
    if (x.on >= 0) return 'That die is used.';
    if (x.stuck) return 'That die is ' + D.STUCK[x.stuck] + ' this turn.';
    if (x.v >= dieSides(s, x)) return 'That die is on its top face already.';
    return '';
  };
  D.sly = function (s, d) {
    if (D.cantSly(s, d)) return false;
    var f = s.fight, x = f.dice[d];
    x.v = dieSides(s, x);
    if (x.v0 != null) x.v0 = x.v;   // Prism Quiver: it can go 1 down from there
    x.sly = true;
    f.slyUsed = true;
    return true;
  };

  // v1.30.1: can you do anything this turn but End turn? A die that fits a card, a spell to cast, a die to Aim
  // or a re-roll. False: the page points at End turn (End turn always works in a fight).
  D.canAct = function (s) {
    var f = s.fight;
    if (!f || s.phase !== 'fight') return false;
    if (f.hands) return f.hn < 2;   // v1.70.0
    for (var d = 0; d < f.dice.length; d++) {
      if (f.dice[d].on >= 0) continue;
      for (var c = 0; c < s.gear.length; c++) if (!D.why(s, d, c)) return true;
      if (D.cls(s.cls).aim && !D.cantAim(s, d)) return true;
      if (f.fd && f.fd.length && !D.cantFd(s, d, 0)) return true;   // foe dice
    }
    for (c = 0; c < s.gear.length; c++) if (cardOf(s.gear[c]).spell && !D.cantCast(s, c)) return true;
    return D.canReroll(s);
  };
  // Re-roll: roll the picked unused dice again, keep the rest. Uses one re-roll of the fight.
  // The new face is tied to (seed, floor, room, turn, die index, re-roll number).
  D.canReroll = function (s) {
    if (arms(s)) return false;   // v1.94.0 the Armsmaster: no re-roll
    var f = s.fight;
    return !!f && s.phase === 'fight' && (f.rrLeft > 0 || f.trr > 0 || f.orr > 0) && f.dice.some(function (x) { return x.on < 0 && !x.stuck; });
  };
  // v1.59.0 Restless Die: the face a re-rolled die lands on, drawn evenly from the faces lo..ss that are not old
  // (lo: the Spare Die's 3, Heavy Dice's 2). u: the roll's own draw (0 .. 2^32), so the same code makes the same face.
  // null: no face is left (none with a d4 or d6); the caller keeps the plain roll.
  D.restFace = function (u, ss, old, lo) {
    var ok = [];
    for (var v = Math.max(1, Math.min(lo || 1, ss)); v <= ss; v++) if (v !== old) ok.push(v);
    return ok.length ? ok[Math.floor(u / 4294967296 * ok.length)] : null;
  };
  function restless(s, u, ss, old, v, lo) { var r = has(s, 'restless') ? D.restFace(u, ss, old, lo) : null; return r == null ? v : r; }
  D.reroll = function (s, list) {
    var f = s.fight;
    if (!D.canReroll(s) || !list || !list.length) return null;
    list = list.slice().sort(function (a, b) { return a - b; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
    for (var i = 0; i < list.length; i++) if (!f.dice[list[i]] || f.dice[list[i]].on >= 0 || f.dice[list[i]].stuck) return null;
    // v1.29.0 Lucky Roll: the fight's own re-rolls go first; the tree's comes after, on its own dice stream (D.rollT),
    // so the re-rolls a code makes are the same with or without the tree.
    var tr = !(f.rrLeft > 0) || f.orr > 0;   // v1.58.0 the Owl's free re-roll goes first (the tree's dice stream)
    if (f.orr > 0) { f.orr--; f.trrN = (f.trrN || 0) + 1; } else if (tr) { f.trr--; f.trrN = (f.trrN || 0) + 1; } else { f.rrLeft--; f.rrN++; }
    var out = list.map(function (d, j) {
      // u: the draw of D.rollT (stream 11) or D.roll (stream 7), kept for the Restless Die.
      var ss = dieSides(s, f.dice[d]), u = mix(s.seed, tr ? 11 : 7, s.floor, s.at, f.turn, d, tr ? f.trrN : 100 + f.rrN);
      var v = f.fixed ? f.fixedRe[j % f.fixedRe.length] : 1 + Math.floor(u / 4294967296 * ss);
      if (P(s, 'heavy') && !f.fixed) v = Math.min(ss, v + 1);
      if (has(s, 'spare')) v = Math.max(v, Math.min(ss, D.SPARE_MIN));   // v1.39.0 (#8) Spare Die
      var was = f.dice[d].v;
      if (!f.fixed) v = restless(s, u, ss, was, v, Math.max(P(s, 'heavy') ? 2 : 1, has(s, 'spare') ? D.SPARE_MIN : 1));   // v1.59.0
      f.dice[d].v = v;
      return { d: d, from: was, v: v };
    });
    if (P(s, 'rrHurt') && !f.fixed) { var ph = Math.max(0, Math.min(P(s, 'rrHurt'), s.hp - 1)); s.hp -= ph; ouch(s, ph); out.hurt = ph; }   // v1.33.0 Paid Rolls
    sdReroll(s, f, out);
    return out;
  };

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
  // One hit from your card: Weak takes 1 off each hit, Corrode adds its stacks. Returns the damage past the foe's guard.
  // v1.28.0 Heavy Plate (f.plate): 1 less a hit too.
  // v1.31.0 traits: Dull (cutA: a die showing 1, the first hit, block, mana or heal it makes) and Odd or Even (cutD:
  // an even die on an even turn deals 1 less; cutB: an odd die on an odd turn blocks 1 less). Set by D.place, used once.
  // v1.33.0 pacts: Glass Heart (f.glass: every hit +1), Twin Bond (f.bcut: a one-die attack card 1 less, set by D.place).
  function hitSize(f, n) { return Math.max(0, n - D.weakCut(f.weak) - (f.fd && fdN(f, 'weight') ? D.FDT.weight : 0) - (f.plate || 0) - (f.cutA || 0) - (f.cutD || 0) - (f.bcut || 0) + (f.glass || 0)) + (f.corrode || 0) + (f.lens && f.fweak > 0 ? f.lens : 0) + (f.immAtk && f.immTo >= f.turn ? f.immAtk : 0); }   // v1.37.0 + Scout's Lens; v1.58.0 Run Down++
  function cutAny(f) { var c = f.cutA || 0; f.cutA = 0; return c; }
  // Rage (a boss trait): a hit of D.RAGE_AT or more makes its hits 1 harder (f.raged: for the event).
  function dealt(f, n) { f.cutA = 0; f.cutD = 0; if (n >= D.RAGE_AT && tr(f, 'rage')) { f.rage++; f.raged = (f.raged || 0) + 1; } return n; }
  // Mark (v1.23.0): the next hit deals more, then the mark is gone.
  // v1.33.0 Mark (even): f.mark2, its bonus on each of the next k hits.
  function markOf(f) { var m = f.mark || 0; f.mark = 0; if (f.mark2 && f.mark2.k > 0) { m += f.mark2.n; if (--f.mark2.k <= 0) f.mark2 = null; } return m; }
  // Fury (v1.25.0, Warrior rules 2): set by D.place on an attack card, added to its first hit only.
  function furyOf(f) { var u = f.furyOn || 0; f.furyOn = 0; return u; }
  // v1.58.0 Druid boost on the card being used (f.bst, set by D.place): atk on its first hit; x2: each of its hits twice.
  // v1.62.0 Glass Bite (f.gx, a notch): each hit of this use deals double, through the foe's guard (as a Crossbow bolt).
  function boostHit(f, n) { var b = f.bst; if (b && b.atk) { n += b.atk; b.atk = 0; } return n; }
  // v1.87.0 Volley (the Archer's signature box, f.pv): each hit after your first in a turn deals f.pv more.
  function volleyOf(f) { if (!f.pv) return 0; if (f.vt !== f.turn) { f.vt = f.turn; f.vn = 0; } return f.vn++ ? f.pv : 0; }
  // v1.93.0 bosses-3. Shrug: only the first f.shrugN hits a turn land (each hit of a multi-hit counts); a later hit does
  // nothing, its block stays (f.shrOff: hits shrugged this fight, for the page). Slick Hide: its first f.slick hits a fight
  // hurt it 1 at most, after its block.
  function shrugged(f) {
    if (!tr(f, 'shrug')) return false;
    if ((f.shrN || 0) >= f.shrugN) { f.shrOff = (f.shrOff || 0) + 1; f.shrT = f.turn; return true; }
    f.shrN = (f.shrN || 0) + 1; return false;
  }
  function slickOn(f) { if (!(f.slick > 0) || !tr(f, 'slick')) return false; f.slick--; return true; }
  function hitDmg(f, n) {
    if (!slickOn(f)) return dmgFoe(f, n);
    var b = Math.min(f.block, n); f.block -= b;
    var p = Math.min(1, n - b, f.hp); foeTake(f, p); f.slid = true; return p;
  }
  function hitFoe(f, n) {
    // v1.94.0 the Armsmaster (f.uhn: hits this turn): the fight's first hit (Opening Act), the 2nd hit a turn (Encore Hit),
    // every hit (Sharp Hands), the form's Temper and Finale (f.utmp). A misfire (f.umis) stays 1.
    n = armsHit(f, n);
    if (f.gx) return pierceRaw(f, n);
    if (shrugged(f)) { furyOf(f); return 0; }
    n = boostHit(f, n);
    var d = dealt(f, hitDmg(f, markX(f, hitSize(f, n + volleyOf(f)) + markOf(f) + furyOf(f))));
    if (f.bst && f.bst.x2 && f.hp > 0 && !shrugged(f)) d += dealt(f, hitDmg(f, hitSize(f, n + volleyOf(f))));
    return d;
  }
  // A Crossbow bolt: the same hit, past the foe's guard and block (they stay).
  // v1.115.3: the Armsmaster's hit bonuses (hitFoe above), for a hit through Guard too (the Crossbow, was none).
  function armsHit(f, n) {
    if (f.umis) f.umis = 0;
    else if (f.uhn != null) { if (f.uFirst) { n += f.uFirst; f.uFirst = 0; } if (f.uhn === 1) n += f.uSec || 0; n += (f.uHit || 0) + (f.utmp || 0); f.uhn++; }
    return n;
  }
  function pierceFoe(f, n) { return pierceRaw(f, armsHit(f, n)); }
  // v1.134.0 the Armsmaster: a tempered form's own + / ++ (D.ARMS_UP; t 1 or 2). false: not one of these (Sap).
  function armsForm(s, f, c, id, v, ev, edge) {
    var t = s.gear[c].t, k, n;
    function hit(x) { ev.push({ k: 'dmg', n: hitFoe(f, x) }); }
    function blk(x) { ev.push({ k: 'block', n: addBlock(s, f, x), total: f.pBlock }); }
    if (id === 'sword') hit(v + edge + (t === 1 ? 3 : 5));
    else if (id === 'dual') { n = t === 2 && v <= 2 ? 4 : 3; var tot = 0; for (k = 0; k < n; k++) tot += hitFoe(f, v + 1 + (k ? 0 : edge)); ev.push({ k: 'dmg', n: tot, hits: n }); }
    else if (id === 'long') {
      if (v <= t) { f.thrown = f.thrown || {}; f.thrown[c] = f.turn + D.throwBack(s, c); f.dodge = true; hit(6 + 2 * t + edge); ev.push({ k: 'throw' }); }
      else { hit(v + t + edge); var lb = [5, 8, 10][t] - v; if (lb > 0) blk(lb); }
    }
    else if (id === 'fire') {
      var fw = t === 1 ? Math.ceil(v / 2) + 1 : v + 1, bn = Math.max(0, Math.min(fw, fireCap(f) + (f.torchB || 0) - f.burn)), sp = (fw - bn) * t;
      f.burn += bn; ev.push({ k: 'burn', n: bn, total: f.burn }); if (sp > 0) hit(sp);
    }
    else if (id === 'short') { hit(v + (t === 1 ? 1 : 3) + edge); weakFoe(f, 1, ev); }
    else if (id === 'longbow') { var op = Object.keys(f.ucyc[1] || {}).length === 1; hit(v + t + 1 + edge + (op ? [0, 3, 5][t] : 0)); }
    else if (id === 'cross') ev.push({ k: 'dmg', n: pierceFoe(f, 2 * v + edge), pierce: true });
    else if (id === 'acid') { hit(Math.ceil(v / 2) + (t === 2 ? 1 : 0) + edge); var cw = f.corrode || 0; f.corrode = Math.min(corCap(f), cw + t); ev.push({ k: 'corrode', n: f.corrode - cw, total: f.corrode }); }
    else if (id === 'tower') { blk(v + t); thornsEv(f, 1, ev); }
    else if (id === 'spiked') { blk(t === 1 ? 3 : 4); thornsEv(f, v + 2, ev); if (t === 2 && !f.tkeep) { f.tkeep = true; ev.push({ k: 'tkeep' }); } }
    else if (id === 'mace') hit(v + t + edge + (t === 1 ? Math.ceil((f.uhurt || 0) / 2) : (f.uhurt || 0)));
    else if (id === 'bash') { blk(v + 2 * t); hit(f.pBlock + (t === 2 ? 2 : 0)); }
    else if (id === 'ujolt') { ev.push({ k: 'dmg', n: pierceFoe(f, v + 1 + edge + (t === 1 ? 1 : 3)), pierce: true }); if (t === 2 && v === 4 && !f.ustun && f.hp > 0) { f.ustun = 1; f.stun = true; ev.push({ k: 'stun' }); } }
    else if (id === 'uward') { blk(v + 2 + t); f.hold = true; f.holdCap = 3 * t; ev.push({ k: 'hold', n: f.holdCap }); }
    else if (id === 'ucold') { if (t === 2) f.uchc = 1; ev.push({ k: 'chill', n: addChill(s, f, (v === 4 ? 2 : 1) + t), total: f.chill }); }
    else return false;
    return true;
  }
  function pierceRaw(f, n) {
    if (shrugged(f)) { furyOf(f); return 0; }
    var b0 = boostHit(f, n), m = Math.min(f.hp, markX(f, (hitSize(f, b0 + volleyOf(f)) + markOf(f) + furyOf(f)) * (f.gx ? 2 : 1)));
    if (slickOn(f)) { m = Math.min(m, 1); f.slid = true; }
    foeTake(f, m); m = dealt(f, m);
    if (f.bst && f.bst.x2 && f.hp > 0 && !shrugged(f)) { var m2 = Math.min(f.hp, hitSize(f, b0 + volleyOf(f))); if (slickOn(f)) m2 = Math.min(m2, 1); foeTake(f, m2); m += dealt(f, m2); }
    return m;
  }
  // v1.93.0: a fight's bosses-3 numbers (boss or elite) and counters.
  function b3Start(s, f) {
    var e = FOES[f.foe].boss && !f.elite ? 0 : 1;
    f.scorn = 0; f.shrN = 0;
    if (tr(f, 'scorn')) f.scornCap = D.B3.scorn[e];
    if (tr(f, 'shrug')) f.shrugN = D.B3.shrug[e];
    if (tr(f, 'fuse')) { f.fuse = 0; f.fuseN = D.B3.fuse[e]; }
    if (tr(f, 'slick')) f.slick = D.B3.slick;
    if (tr(f, 'windup')) f.wuN = 0;
  }
  // Wind-Up's Blow: its biggest hit (before rage), doubled.
  function bigHit(id) { var b = 0; FOES[id].moves.forEach(function (m) { if (m.k === 'hit') b = Math.max(b, m.n); }); return b; }
  // Scorn: a play that blocked (or gave Aura) and dealt nothing (events from ev0 on): +1 to its hits this turn, up to the cap.
  function scornOf(s, f, ev, ev0) {
    if (!tr(f, 'scorn') || f.hp <= 0) return;
    var blk = false, dmg = false;
    for (var i = ev0 || 0; i < ev.length; i++) { var k = ev[i].k; if (k === 'block' || k === 'aura') blk = true; if (k === 'dmg' || k === 'burn' || k === 'zap') dmg = true; }
    if (blk && !dmg && (f.scorn || 0) < f.scornCap) { f.scorn = (f.scorn || 0) + 1; ev.push({ k: 'trait', id: 'scorn', n: f.scorn }); }
  }
  D.scornOf = scornOf;
  D._b3Start = b3Start;   // for tests
  // Fuse: you take it (past block; it can kill), then it is 0. true: the run is lost.
  function fuseBlow(s, f, ev, keep) {
    var n = f.fuse || 0; if (!keep) f.fuse = 0;   // keep: the get-up blow leaves the fuse burning (D.B3.fuseKeep)
    if (!n || f.fixed) return false;
    var h = Math.min(n, s.hp); s.hp -= h; ouch(s, h); ev.push({ k: 'trait', id: 'fuse', n: n });
    return s.hp <= 0 && lost(s, f, ev);
  }
  // v1.36.0 Mark: the next hit deals double (f.markX), then it is gone.
  function markX(f, n) { if (!f.markX) return n; f.markX = false; return n * 2; }
  // Fire Arrow burn: lifts burn to D.FIRE_MAX at most, like the Fire Sword.
  // v1.32.0: the cap is the fight's (f.fireCap: a weapon tree), else D.FIRE_MAX.
  function fireCap(f) { return f.fireCap || D.FIRE_MAX; }
  function corCap(f) { return f.corCap || D.CORRODE_MAX; }
  function arrowBurn(f, n, ev) { var b = Math.max(0, Math.min(n, fireCap(f) + (f.torchB || 0) - f.burn)); f.burn += b; ev.push({ k: 'burn', n: b, total: f.burn }); }
  // v1.33.0 Thorn Oath (pact): every block you gain is 2 less.
  // v1.39.0 Bellows Mastery (artifact, the Ember Fan's quest): a card that adds burn (a 'burn' event since ev0: the Fire
  // Sword, even at its cap; Torch, Fire Arrow, Fireball...) deals D.MASTERY more on each of its hits; with no hit, one hit.
  function mastery(s, f, ev, ev0, atk) {
    oilBurn(f, ev, ev0, atk);
    if (!has(s, 'mastery') || f.hp <= 0) return;
    var burnt = false, h = 0;
    for (var i = ev0; i < ev.length; i++) { if (ev[i].k === 'burn') burnt = true; else if (ev[i].k === 'dmg' && !ev[i].mastery) h += ev[i].hits || 1; }
    if (burnt) ev.push({ k: 'dmg', n: dmgFoe(f, Math.max(1, h) * D.MASTERY), mastery: true });
  }
  // v1.85.0 Ember Oil (a shop item): this turn (f.oil), an attack card, or a spell or hand that hits, also burns 1.
  function oilBurn(f, ev, ev0, atk) {
    if (f.oil !== f.turn || f.hp <= 0) return;
    if (atk || ev.slice(ev0).some(function (e) { return e.k === 'dmg' && e.n > 0; })) arrowBurn(f, D.SHOP_N.oil, ev);
  }
  function gain(s, n) { return Math.max(0, n - P(s, 'blockCut')); }
  // Block from a card: Clumsy takes 1 off each use. Returns the block added.
  // v1.26.0: the Mage has no block. Block from a shared card is half as much Aura (round down).
  // v1.31.0: Thick (a trait) 1 less; Dull and Odd or Even (see hitSize).
  function addBlock(s, f, n) {
    if (f.bst && f.bst.blk) { n += f.bst.blk; f.bst.blk = 0; }   // v1.58.0 Druid boost: the card's first block
    if (f.uhn != null) n += (f.utmp || 0) + (f.uBlk && !f.ublk1 ? f.uBlk : 0), f.ublk1 = 1;   // v1.94.0 the Armsmaster: Temper / Finale, Smoke Puff (first block a turn)
    n = gain(s, Math.max(0, n - (f.clumsy > 0 ? 1 : 0) - (tr(f, 'thick') ? 1 : 0) - cutAny(f) - (f.cutB || 0) - (f.fd && fdN(f, 'ooze') ? D.FDT.ooze : 0)));
    f.cutB = 0;
    if (f.fd) { var rc = Math.min(n, fdN(f, 'rust') * D.FDT.rust - (f.rustU || 0)); if (rc > 0) { n -= rc; f.rustU = (f.rustU || 0) + rc; } }   // foe dice: Rust Flake, from all cards a turn
    if (f.aura != null) return addAura(s, f, Math.floor(n / 2));
    f.pBlock += n; return n;
  }
  // Aura (v1.26.0, the Mage): like block, but it stays between turns; 12 at most (Still Mind 18). Returns what was added.
  D.auraMax = function (s) { return (has(s, 'calm') ? D.AURA_CALM : D.AURA_MAX) + T(s, 'auraMax'); };
  function addAura(s, f, n) { var a = Math.max(0, Math.min(n, D.auraMax(s) - f.aura)); f.aura += a; return a; }
  // Thick Boots, Iron Skin: block, or as much Aura for the Mage (an artifact, not a card: not halved).
  function passiveBlock(s, f, n) { if (f.aura != null) addAura(s, f, n); else f.pBlock += gain(s, n); }
  // Mana (v1.26.0): 15 at most. Returns what was added.
  // v1.29.0: the cap is the fight's (f.manaCap, Deep Well), else D.MANA_MAX.
  D.manaMax = function (f) { return (f && f.manaCap) || D.MANA_MAX; };
  function addMana(f, n) { var a = Math.max(0, Math.min(n, D.manaMax(f) - f.mana)); f.mana += a; return a; }
  // What a die in the well gives (v1.30.0): the die; the Oak Well +1 (+: a 4 gives +2; ++: a 4 gives +3).
  // Mute: half (v1.33.0: round up, so a 1 still gives 1).
  D.wellGain = function (s, c, v) {
    var f = s.fight, n = v, g = s.gear[c], lv = g && g.id === 'oak' ? upLv(g) : -1;
    if (lv >= 0 && !g.dn) n += 1;   // v1.33.0 Oak Well-: no +1 (v1.56.0: no + / ++ rule: its paths)
    if (g && g.id === s.weapon && v <= 2) n += W(s, 'low12');   // v1.32.0 Sap Flow (Oak Well tree)
    return f && f.mute > 0 ? Math.ceil(n / 2) : n;
  };
  // v1.30.0: the run's well (its first card) and its level (-1: none), for the well's spell rules.
  // v1.33.0: a well at '-' has no side effect (-1), but the Storm Well keeps Blood Price and Jolt's cut (see D.spellCost).
  function wellLv(s, id) { var g = s.gear[0]; return g && g.id === id && !(g.dn && id !== 'storm') ? upLv(g) : -1; }
  D.wellLv = wellLv;
  // Chill on a foe: 3 at most (the Rune Well: 4).
  D.chillMax = function (s) { return D.CHILL_MAX + (wellLv(s, 'rune') >= 0 ? 1 : 0) + W(s, 'chillMax') + (s.fight && s.fight.uchc ? 1 : 0); };   // v1.134.0 Cold Hand++: 1 more this fight   // v1.32.0 Deep Cold
  function addChill(s, f, n) { var a = Math.max(0, Math.min(n, D.chillMax(s) - (f.chill || 0))); f.chill = (f.chill || 0) + a; return a; }

  // Put die d on card c. Returns { ok, msg, ev: [{ k, n }] } and may end the fight.
  // A kill from any card ends the fight here (winFight sets s.fight = null), so an event
  // carries all the page needs (block: total) and the page must not read s.fight after it.
  // ---- v1.58.0 Druid: the Grove, transforms, boosts, the Owl (round3.md) ----
  // f.grove: pips in the Grove (null: not a Druid fight); f.gdice: dice put in since it opened; f.restTo: the last turn
  // it rests (shut); f.boost[c]: uses of the beast's boost left on card c; f.owl: the Owl (rest of the fight).
  D.groveNeed = function (s) { return D.GROVE_NEED + P(s, 'grove'); };
  D.groveRest = function (s) { return Math.max(1, D.GROVE_REST - T(s, 'rest1') - W(s, 'rest1')); };
  D.groveOpen = function (f) { return !!f && f.grove != null && !f.owl && !(f.restTo >= f.turn); };
  // Turns the Grove still rests, this one included (the transform's own turn shows the full rest).
  D.restLeft = function (f) { return f && f.grove != null && !f.owl && f.restTo >= f.turn ? f.restTo - f.turn + (f.formT === f.turn ? 0 : 1) : 0; };
  D.resting = function (f) { return D.restLeft(f) > 0; };
  function beastLv(s) { var g = s.gear && s.gear[0]; return g && isBeast(g.id) && g.dn ? 0 : 1; }
  // The boost a transform puts on each attack / block card now ('-' or base, + the beast tree's numbers).
  D.boostOf = function (s) {
    var b = D.BOOST[s.weapon]; if (!b) return null;
    var o = {}, x = b[beastLv(s)], k; for (k in x) o[k] = x[k];
    if (W(s, 'bAtk')) o.atk = (o.atk || 0) + W(s, 'bAtk');
    if (W(s, 'bBlk')) o.blk = (o.blk || 0) + W(s, 'bBlk');
    if (W(s, 'owlRR')) o.rr = (o.rr || 0) + W(s, 'owlRR');
    if (W(s, 'owlDie')) o.die = (o.die || 0) + W(s, 'owlDie');
    if (W(s, 'owlPer')) o.per = (o.per || 0) + W(s, 'owlPer');
    if (W(s, 'missFull') && o.miss) o.miss = 1;   // Glide (Wyvern tree)
    if (s.weapon === 'owl' && T(s, 'boost2')) o.rr = (o.rr || 0) + 1;   // Long Shape: the Owl's 1 more free re-roll
    return o;
  };
  function boostable(cd) { return !cd.grove && (cd.types.indexOf('atk') >= 0 || cd.types.indexOf('def') >= 0); }
  D.boostable = boostable;
  // The Grove opens again (after its rest, or sooner: Den Rest, Shift Step): Rain Bowl heals.
  function groveOpened(s, f, ev) {
    if (f.openedT === f.turn) return;
    f.openedT = f.turn; f.gdice = 0;
    ev.push({ k: 'groveopen' });
    if (has(s, 'rainbowl')) ev.push({ k: 'heal', n: heal(s, D.RAIN_HEAL), why: 'rainbowl' });
    if (f.grove >= D.groveNeed(s)) transform(s, f, ev);   // Den / Sky Grove: pips put in while it rested
  }
  function addGrove(s, f, n, ev) {
    if (!D.groveOpen(f) || n <= 0) return;
    f.grove += n;
    ev.push({ k: 'grove', n: n, total: f.grove, need: D.groveNeed(s) });
    if (f.grove >= D.groveNeed(s)) transform(s, f, ev);
  }
  D.addGrove = addGrove;
  // v1.75.0 (UI): what makes a Grove die count double once a fight: 'ripe' (Ripe Grove), 'first' (Early Owl, Lunge), or ''.
  D.groveX2 = function (s) { return D.wmod(s, 'ripe') ? 'ripe' : W(s, 'firstX2') ? 'first' : ''; };
  function transform(s, f, ev) {
    var over = f.grove - D.groveNeed(s), gd = f.gdice || 0, owl = s.weapon === 'owl', u = 1 + T(s, 'boost2'), nb = 0;
    f.grove = 0; f.gdice = 0; f.forms = (f.forms || 0) + 1;
    if (s.ach) s.ach.forms = Math.max(s.ach.forms || 0, f.forms);   // transforms in one fight
    if (f.forms >= D.SIG_TASK.forms && s.cls === 'druid') sigDone(s, 'p-lean');   // v1.87.0 the Lean Spells task
    if (owl) {
      f.owl = true;
      // v1.65.0 (user): the cards used this turn are fresh again, and every harmful status on you is gone
      // (Weak, Clumsy, Frozen, Mute, the Witch's Hex). New ones can still land later.
      f.uses = {}; f.weak = 0; f.clumsy = 0; f.freeze = 0; f.frozen = -1; f.mute = 0; f.hex = 0;
      if (W(s, 'owlDice')) for (var q = 0; q < W(s, 'owlDice'); q++) f.dice.push(mkDie(rollFor(s, f.turn, 60 + q, 0), D.sides(s), s));   // Quick Owl
    } else {
      f.restTo = f.turn + D.groveRest(s); f.formT = f.turn;
      s.gear.forEach(function (g, c) { if (boostable(cardOf(g, s)) && !(f.boost[c] > 0)) { f.boost[c] = u; nb++; } });
    }
    ev.push({ k: 'transform', beast: s.weapon, n: f.forms, boosts: nb, owl: owl });
    // on-transform effects: the path (W, + the beast tree), the class tree, the pact
    var od = W(s, 'otDie');
    if (od && gd) ev.push({ k: 'block', n: addBlock(s, f, Math.min(D.OT_DIE_MAX * od, gd * od)), total: f.pBlock, why: 'otdie' });
    if (T(s, 'brim') && over > 0) ev.push({ k: 'block', n: addBlock(s, f, over), total: f.pBlock, why: 'brim' });
    if (W(s, 'otBlk')) ev.push({ k: 'block', n: addBlock(s, f, W(s, 'otBlk')), total: f.pBlock, why: 'otblk' });
    if (W(s, 'otCor')) { var cw = f.corrode || 0; f.corrode = Math.min(corCap(f), cw + W(s, 'otCor')); ev.push({ k: 'corrode', n: f.corrode - cw, total: f.corrode }); }
    if (W(s, 'otWeak')) weakFoe(f, W(s, 'otWeak'), ev);
    if (W(s, 'otBurn')) arrowBurn(f, W(s, 'otBurn'), ev);
    if (W(s, 'otImm') || W(s, 'otImmAtk') || W(s, 'otCoal')) { f.immTo = owl || W(s, 'otImm') >= 2 ? 999 : f.restTo; f.immAtk = W(s, 'otImmAtk'); f.noFreeze = !!W(s, 'otCoal'); ev.push({ k: 'immune', until: f.immTo }); }
    if (P(s, 'formHeal')) ev.push({ k: 'heal', n: heal(s, P(s, 'formHeal')), why: 'feral' });
    if (W(s, 'otHeal')) ev.push({ k: 'heal', n: heal(s, W(s, 'otHeal')), why: 'beast' });
  }
  D.transform = transform;
  function druidFight(s, f) {
    f.grove = has(s, 'acorn') ? Math.min(D.ACORN_KEEP, s.acorn || 0) : 0;
    f.gdice = 0; f.boost = {}; f.restTo = 0; f.forms = 0; f.owl = false; f.immTo = 0; f.seedN = 0;
  }
  // ---- v1.82.0 the Magician 2: 10 d10 a turn, two zones of 5 (offline-apps-design/magician-2; v1.70.0 magician-build.md) ----
  // f.hands: a Magician fight. f.dice: the turn's 10 dice ({ v, on: -1, z: 'A' / 'B' once placed (no z: not placed),
  // lock: why it is locked (rolled, never re-rolled, still placed), magic: a Magic die }). Placing a die keeps it: a
  // re-roll rolls only the dice not placed (and not locked or Magic). f.hrr: free re-rolls left this turn (2, shared by
  // both zones), then the fight's spares (f.rrLeft, f.trr). f.hrrN: re-rolls made this turn (they seed the faces).
  // f.hn: 0 until you play, 2 once both zones are played (Play is off until each zone holds exactly 5). f.kt: the zone
  // marked to clear a foe die ('A' / 'B' / null) and f.ktj that foe die: the zone clears (or chips) it and plays at half.
  // f.mag: Magic dice set this turn; f.kinds: the hands played this fight (bits, for the Heavy Wager challenge).
  // Rolls: stream 7 like every die, die index 0-9, k = 0 the turn's roll, 300 + the turn's re-roll number.
  D.HAND_IDS = ['high', 'pair', 'two', 'three', 'flush', 'straight', 'full', 'four', 'five'];
  D.HAND_NAME = { high: 'High Card', pair: 'Pair', two: 'Two Pair', three: 'Three of a Kind', flush: 'Flush', straight: 'Straight', full: 'Full House', four: 'Four of a Kind', five: 'Five of a Kind' };
  D.KDICE = 10;   // dice a turn
  D.KSIZE = 5;    // dice a zone, exactly
  D.KZ = ['A', 'B'];
  // tune: rr free re-rolls a turn (both zones); pairX the pair's number x; oddBurn / oddChill an odd pair's status (seeded
  // pick); pairWeak an even pair's foe Weak; twoSt the high pair's status in Two Pair; fourWeak; wager: Heavy Wager's 'half
  // again'. Each x is a share of a number (0.5: half, round down, 1 at least): highX the top die, highB the low die; pairX
  // the pair, pairB the lowest other die; twoX both pairs added, twoB the 5th die; threeX, threeB the lowest other die; flushX / flushB the sum;
  // straightX the sum; fullX the three's and the pair's numbers added (fullB the three's: block, 0 none), fullH the pair's number (heal); fourX.
  // Five of a Kind (any number): clear your statuses, hit fiveX of the foe's max health (its block soaks first), heal
  // fiveH; dn: Hands- (Zone B hits this much less); fiveOnce: how many a fight (the user: once; the Encore artifact: 1 more,
  // that one heals encoreH), fiveOne: one zone a turn (off); past that it plays as Four of a Kind. trade: the share a zone marked to clear a foe die plays at (round down). chainOnes: 1s on the turn's roll
  // that cost Chain Roll's 1 health.
  // v1.82.0 tuned with tools/dice-sim.js (10 dice: hits x0.8, blocks about x0.7, statuses about half, no Full House heal;
  // Encore's 2nd Five heals encoreH 0: forced on, full L5 + all threats 38% with heal 5, 27.5% with 0 (after Weak bands)).
  // v1.92.0 foe Weak 30% a hit (Weak 1 each turn kept it up all fight: full L3 + all threats 79.5%): pairWeak, flushWeak and
  // fourWeak 1 -> 0 with fourX 1.1 -> 1.35 (the v1.86.1 ladder: Four > Full House; Four Weak 1 kept it 71%) -> 22%; Two Pair's even high pair keeps Weak twoSt, and Long Weak (weakX) still gives an even Pair Weak.
  // v1.86.1 hand ladder (the user: Two Pair x2 beat everything): each hand worth more than the one below it (High < Pair <
  // Two Pair < Three < Straight / Flush < Full House < Four < Five). Two Pair: one status; Three blocks; Full House hits on
  // both numbers and heals; High, Two Pair a little less (bot, empty L3, value a zone: 3.9 / 5.3 / 5.8 / 7.2 / 8.0-8.5 / 9.5 / 10.2).
  D.HAND = { rr: 2, highX: 0.34, highB: 0.25, pairX: 0.4, pairB: 0.34, oddBurn: 1, oddChill: 1, pairWeak: 0, twoX: 0.24, twoB: 0.25, twoSt: 1, threeX: 0.8, threeB: 0.25,
    flushX: 0.14, flushB: 0.1, flushBurn: 1, flushChill: 0, flushWeak: 0, straightX: 0.22, fullX: 0.5, fullB: 0, fullH: 0.34, fourX: 1.35, fourWeak: 0,
    fiveX: 1 / 3, fiveH: 10, fiveOnce: 1, encoreH: 0, fiveOne: 0, trade: 0.5, dn: 1, chainOnes: 3, wager: 0.5, glove: 2, scarf: 2 };
  function xOf(m, n) { return n > 0 && m > 0 ? Math.max(1, Math.floor(m * n + 1e-9)) : 0; }
  // 'half', 'the', '1.5 \u00d7': a share in words.
  function xWord(m) { return m === 1 ? '' : m === 0.5 ? 'half of ' : m === 0.2 ? 'a fifth of ' : m === 0.34 || m === 1 / 3 ? 'a third of ' : m === 0.25 ? 'a quarter of ' : m === 0.75 ? 'three quarters of ' : m === 0.15 ? '15% of ' : m < 1 ? Math.round(m * 100) + '% of ' : m + ' \u00d7 '; }
  D.xWord = xWord;
  // Hone (a hand's +, the Magician's gear reward): this much more damage a level (2 levels at most).
  D.HONE = { high: 1, pair: 1, two: 1, three: 1, flush: 1, straight: 1, full: 1, four: 1 };
  D.HONE_MAX = 2;
  D.KPOOL = ['pair', 'two', 'three', 'flush', 'straight', 'full', 'four', 'high', 'herbs'];   // APPEND ONLY (reward draws)
  D.KRARE = ['three', 'flush', 'straight', 'full', 'four'];
  D.KBIG = ['three', 'flush', 'straight', 'full', 'four'];   // Heavy Wager's 'Three of a Kind or better'
  D.KCHAL = ['straight', 'flush', 'full', 'four'];           // Heavy Wager's challenge: all four in one fight
  D.honeLv = function (s, id) { return Math.min(D.HONE_MAX, (s && s.hone && s.hone[id]) || 0); };
  // A hand of dice values (1 to 5; a zone still filling has fewer). magic: a Magic die is in it (Five of a Kind plays as Four).
  // { id, v: the main number, v2: the 2nd (Two Pair's low pair, Full House's pair), rest: the other dice, odd, sum }.
  D.handRank = function (vals, magic) {
    var n = vals.length, c = {}, i, sum = 0;
    for (i = 0; i < n; i++) { c[vals[i]] = (c[vals[i]] || 0) + 1; sum += vals[i]; }
    var g = Object.keys(c).map(Number).map(function (v) { return { v: v, c: c[v] }; }).sort(function (a, b) { return b.c - a.c || b.v - a.v; });
    var rest = function (skip) { return vals.filter(function (v) { return skip.indexOf(v) < 0; }).sort(function (a, b) { return a - b; }); };
    var o = { id: 'high', v: 0, v2: 0, rest: [], odd: false, sum: sum, n: n };
    if (!n) return o;
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (g[0].c === 5) { o.id = magic ? 'four' : 'five'; o.v = g[0].v; return o; }
    if (g[0].c === 4) { o.id = 'four'; o.v = g[0].v; o.rest = rest([g[0].v]); return o; }
    if (n === 5 && g[0].c === 3 && g[1].c === 2) { o.id = 'full'; o.v = g[0].v; o.v2 = g[1].v; return o; }
    if (n === 5 && g.length === 5 && hi - lo === 4) { o.id = 'straight'; return o; }
    var odd = vals.every(function (v) { return v % 2 === 1; }), even = vals.every(function (v) { return v % 2 === 0; });
    if (n === 5 && (odd || even)) { o.id = 'flush'; o.odd = odd; return o; }
    if (g[0].c === 3) { o.id = 'three'; o.v = g[0].v; o.rest = rest([g[0].v]); return o; }
    if (g[0].c === 2 && g[1] && g[1].c === 2) { o.id = 'two'; o.v = g[0].v; o.v2 = g[1].v; o.rest = rest([g[0].v, g[1].v]); return o; }
    if (g[0].c === 2) { o.id = 'pair'; o.v = g[0].v; o.odd = g[0].v % 2 === 1; o.rest = rest([g[0].v]); return o; }
    o.v = hi; o.v2 = lo; return o;
  };
  // An odd pair's status (user: 'random Chill or Burn'): seeded by the room, turn and zone, so the preview shows it.
  function oddPick(s, f, hn, j) { return mix(s.seed, 21, s.floor, s.at, f ? f.turn : 0, hn * 2 + (j || 0)) % 2 ? 'chill' : 'burn'; }
  // What a hand does: { id, name, hit, blk, heal, burn, chill, weak, pierce, clean, half, muted }. vals: its dice; hn: the
  // zone (0: A, 1: B); half: the zone clears a foe die this turn (it plays at D.HAND.trade, round down).
  D.handEval = function (s, vals, magic, hn, half) {
    var f = s.fight, H = D.HAND, r = D.handRank(vals, magic), id = r.id;
    var o = { id: id, name: D.HAND_NAME[id], v: r.v, v2: r.v2, hit: 0, blk: 0, heal: 0, burn: 0, chill: 0, weak: 0, pierce: false, clean: false, half: false, muted: false, n: vals.length };
    var st = function (kind, n) { if (kind === 'weak') o.weak += n; else if (kind === 'burn') o.burn += n; else o.chill += n; };
    if (id === 'five') { o.clean = true; o.hit = xOf(H.fiveX, f ? f.max : 0); o.heal = f && f.fiveN ? H.encoreH : H.fiveH; }   // the 2nd (Encore): encoreH
    else if (id === 'high') { o.hit = xOf(H.highX, r.v); o.blk = xOf(H.highB, r.v2); }
    else if (id === 'pair') {
      o.hit = xOf(H.pairX, r.v); o.blk = r.rest.length ? xOf(H.pairB, r.rest[0]) : 0;
      if (r.odd) { var pk = oddPick(s, f, hn, 0); st(pk, pk === 'burn' ? H.oddBurn : H.oddChill); } else st('weak', H.pairWeak);
    } else if (id === 'two') {
      o.hit = xOf(H.twoX, r.v + r.v2); o.blk = r.rest.length ? xOf(H.twoB, r.rest[0]) : 0;
      st(r.v % 2 ? oddPick(s, f, hn, 0) : 'weak', H.twoSt);   // v1.86.1: the high pair's status only (was each pair's)
    } else if (id === 'three') { o.hit = xOf(H.threeX, r.v); o.blk = xOf(H.threeB, r.rest[0]); }
    else if (id === 'flush') {
      o.hit = xOf(H.flushX, r.sum);
      if (r.odd) { o.burn = H.flushBurn; o.chill = H.flushChill; } else { o.blk = xOf(H.flushB, r.sum); o.weak = H.flushWeak; }
    } else if (id === 'straight') { o.hit = xOf(H.straightX, r.sum); o.pierce = true; }
    else if (id === 'full') { o.hit = xOf(H.fullX, r.v + r.v2); o.blk = xOf(H.fullB, r.v); o.heal = xOf(H.fullH, r.v2); }
    else if (id === 'four') { o.hit = xOf(H.fourX, r.v); o.weak = H.fourWeak; }
    // Hone, the class tree, artifacts, the Hands tree (W), Heavy Wager, Second Act and Hands- (Zone B), Silk Scarf (Zone A).
    o.hit += D.honeLv(s, id) * (D.HONE[id] || 0);
    if (id === 'pair' || id === 'two') o.hit += T(s, 'kPair');
    if (id === 'straight' || id === 'flush') o.hit += T(s, 'kRun');
    if (id === 'full' || id === 'four') o.hit += T(s, 'kBig');
    if (id === 'high') { o.hit += T(s, 'kHigh'); o.blk += T(s, 'kHigh'); }
    if (id === 'pair' || id === 'two') o.blk += T(s, 'kStage');
    if ((id === 'high' || id === 'pair') && has(s, 'glove')) o.hit += H.glove;
    if (id === 'two') o.hit += W(s, 'twoX');
    if (id === 'high') o.burn += W(s, 'highBurn');
    if (id === 'three') o.blk += W(s, 'threeBlk');
    if (id === 'four') o.heal += W(s, 'fourHeal');
    if ((id === 'pair' || id === 'flush') && !r.odd) o.blk += W(s, 'evenBlk');
    if (id === 'pair' && !r.odd) o.weak += W(s, 'weakX');
    if (id === 'pair' && o.burn) o.burn += W(s, 'oddX');
    if (P(s, 'wager') && D.KBIG.indexOf(id) >= 0) o.hit = Math.floor(o.hit * (1 + H.wager));
    if (P(s, 'kRank') && id !== 'five') o.hit += Math.floor(D.HAND_IDS.indexOf(id) * P(s, 'kRank') + 1e-9);   // v1.87.0 Top Billing (the Magician's signature box)
    var g0 = s.gear && s.gear[0];
    if (hn === 1) { o.hit += T(s, 'kSecond'); if (g0 && g0.id === 'hands' && g0.dn) o.hit = Math.max(0, o.hit - H.dn); }
    if (hn === 0 && has(s, 'scarf')) o.blk += H.scarf;
    if (half) {
      o.half = true;
      ['hit', 'blk', 'heal', 'burn', 'chill', 'weak'].forEach(function (k) { o[k] = Math.floor(o[k] * H.trade + 1e-9); });
    }
    if (f && f.mute > 0 && (o.burn || o.chill || o.weak)) { o.burn = o.chill = o.weak = 0; o.muted = true; }
    return o;
  };
  // Dice in zone z (indexes), their numbers, a Magic die in it.
  function kIn(f, z) { var a = []; f.dice.forEach(function (x, i) { if (x.z === z) a.push(i); }); return a; }
  function zVals(f, z) { return kIn(f, z).map(function (i) { return f.dice[i].v; }); }
  function zMagic(f, z) { return kIn(f, z).some(function (i) { return f.dice[i].magic; }); }
  // No Five of a Kind now (D.HAND.fiveOnce a fight, the Encore artifact 1 more; one: Zone A plays one this turn): it plays as Four.
  D.fiveMax = function (s) { return D.HAND.fiveOnce ? D.HAND.fiveOnce + (has(s, 'encore') ? 1 : 0) : Infinity; };
  function noFive(s, f, one) { return !!(one || (f.fiveN || 0) >= D.fiveMax(s)); }
  D.noFive = function (s) { return !!(s.fight && noFive(s, s.fight, false)); };
  function kTradeOn(f) { return !!(f.kt && f.fd && f.fd[f.ktj]); }
  D.kIn = function (s, z) { var f = s.fight; return f && f.hands ? kIn(f, z) : []; };
  // What zone z does now (null while it is empty).
  D.zoneNow = function (s, z) {
    var f = s.fight;
    if (!f || !f.hands) return null;
    var v = zVals(f, z);
    if (!v.length) return null;
    var o = D.handEval(s, v, zMagic(f, z) || noFive(s, f, z === 'B' && D.HAND.fiveOne && D.handRank(zVals(f, 'A')).id === 'five'), z === 'B' ? 1 : 0, f.kt === z && kTradeOn(f));
    if (s.showman && f.hn < 2 && v.length === D.KSIZE) { var oa = z === 'B' ? D.zoneNow(s, 'A') : null; o.show = D.showRoll(s, o.id, z === 'B' ? 1 : 0, oa && oa.n === D.KSIZE ? oa.id : null); }   // v1.82.0 Showman (the preview)
    return o;
  };
  // The preview line: 'Pair of 7s: hit 14, block 3, Chill 1'.
  D.handText = function (o) {
    if (!o) return '';
    var nm = o.id === 'pair' || o.id === 'three' || o.id === 'four' || o.id === 'five' ? o.name + ' of ' + o.v + 's' : o.id === 'two' ? 'Two Pair, ' + o.v + 's and ' + o.v2 + 's' : o.id === 'full' ? 'Full House, ' + o.v + 's over ' + o.v2 + 's' : o.name;
    var p = [];
    if (o.clean) p.push('clear your statuses');
    if (o.hit) p.push('hit ' + o.hit + (o.pierce ? ' through Guard' : ''));
    if (o.blk) p.push('block ' + o.blk);
    if (o.heal) p.push('heal ' + o.heal);
    if (o.burn) p.push('Burn ' + o.burn);
    if (o.chill) p.push('Chill ' + o.chill);
    if (o.weak) p.push('foe Dazed ' + o.weak);
    if (o.show) p.push('Showman: ' + D.showText(o.show));
    return nm + ': ' + (p.length ? p.join(', ') : 'nothing') + (o.half ? ' (half: it clears a foe die)' : '') + (o.muted ? ' (Mute: no Burn, Chill or Dazed)' : '');
  };
  // v1.137.1 the same as an icon line (Icon text, dice-icons.js): '9 {fist} {pierce} + 4 {shield}'.
  D.handShort = function (o) {
    if (!o) return '';
    var p = [];
    if (o.clean) p.push('clear your statuses');
    if (o.hit) p.push(o.hit + ' {fist}' + (o.pierce ? ' {pierce}' : ''));
    if (o.blk) p.push(o.blk + ' {shield}');
    if (o.heal) p.push(o.heal + ' {heart}');
    if (o.burn) p.push(o.burn + ' {burn}');
    if (o.chill) p.push(o.chill + ' {chill}');
    if (o.weak) p.push('foe {dazed}' + o.weak);
    if (o.show) p.push('Showman: ' + D.showText(o.show));
    return (p.length ? p.join(' + ') : 'nothing') + (o.half ? ' (half: clears a foe die)' : '') + (o.muted ? ' ({mute}: no {burn}, {chill} or {dazed})' : '');
  };
  // The hand rules in a line each (How to play, the Hands lookup, the Library, the glossary). [name, does, example].
  D.handRules = function () {
    var H = D.HAND, w = xWord, sp = function (m) { return m === 1 ? 'the' : w(m) + 'the'; };
    return [
      ['High Card', 'Hit ' + sp(H.highX) + ' highest die, block ' + sp(H.highB) + ' lowest (round down, 1 at least).', [9, 6, 4, 2, 1]],
      ['Pair (odd)', 'Hit ' + sp(H.pairX) + ' pair\u2019s number, block ' + sp(H.pairB) + ' lowest other die, Burn ' + H.oddBurn + ' or Chill ' + H.oddChill + ' (the preview shows which).', [7, 7, 1, 4, 10]],
      ['Pair (even)', 'Hit ' + sp(H.pairX) + ' pair\u2019s number, block ' + sp(H.pairB) + ' lowest other die' + (H.pairWeak ? ', foe Dazed ' + H.pairWeak : '') + '.', [6, 6, 1, 4, 9]],
      ['Two Pair', 'Hit ' + w(H.twoX) + 'both pairs\u2019 numbers added, block ' + sp(H.twoB) + ' 5th die; the higher pair\u2019s status at ' + H.twoSt + '.', [8, 8, 3, 3, 6]],
      ['Three of a Kind', 'Hit ' + sp(H.threeX) + ' number' + (H.threeB ? ', block ' + sp(H.threeB) + ' lowest other die' : '') + '.', [9, 9, 9, 2, 5]],
      ['Flush (all odd)', 'Hit ' + sp(H.flushX) + ' sum, Burn ' + H.flushBurn + (H.flushChill ? ', Chill ' + H.flushChill : '') + '.', [1, 3, 5, 7, 9]],
      ['Flush (all even)', 'Hit ' + sp(H.flushX) + ' sum, block ' + sp(H.flushB) + ' sum' + (H.flushWeak ? ', foe Dazed ' + H.flushWeak : '') + '.', [2, 4, 4, 8, 10]],
      ['Straight', '5 in a row (1\u20135 up to 6\u201310): hit ' + sp(H.straightX) + ' sum, through Guard.', [3, 4, 5, 6, 7]],
      ['Full House', 'Hit ' + w(H.fullX) + 'the three\u2019s and the pair\u2019s numbers added' + (H.fullH ? ', heal ' + sp(H.fullH) + ' pair\u2019s number' : '') + '.', [7, 7, 7, 4, 4]],
      ['Four of a Kind', 'Hit ' + sp(H.fourX) + ' number' + (H.fourWeak ? ', foe Dazed ' + H.fourWeak : '') + '.', [6, 6, 6, 6, 2]],
      ['Five of a Kind', 'Any number: clear all your statuses, hit ' + w(H.fiveX) + 'the foe\u2019s max health (its block soaks first), heal ' + H.fiveH + '.' + (H.fiveOnce ? ' Once a fight (Encore: twice' + (H.encoreH !== H.fiveH ? (H.encoreH ? '; the 2nd heals ' + H.encoreH : '; the 2nd heals nothing') : '') + ').' : '') + (H.fiveOne ? ' One zone a turn.' : '') + ' After that, and with a Magic die, it plays as Four of a Kind.', [7, 7, 7, 7, 7]]
    ];
  };
  // The Hands lookup: for each hand id, 'A' / 'B' / 'A B' when a zone plays it now, 'can' when 5 of your 10 dice make
  // it now, else '' (not now). A Magic die counts as its number.
  D.handLook = function (s) {
    var f = s.fight, out = {};
    D.HAND_IDS.forEach(function (id) { out[id] = ''; });
    if (!f || !f.hands) return out;
    var v = f.dice.map(function (x) { return x.v; }), n = v.length, a = [], can = {};
    (function pick(st) {
      if (a.length === D.KSIZE) { can[D.handRank(a.map(function (i) { return v[i]; })).id] = 1; return; }
      for (var i = st; i <= n - (D.KSIZE - a.length); i++) { a.push(i); pick(i + 1); a.pop(); }
    })(0);
    D.HAND_IDS.forEach(function (id) { if (can[id]) out[id] = 'can'; });
    if (noFive(s, f, false)) out.five = 'used';   // once a fight (Encore: twice): it plays as Four of a Kind now
    D.KZ.forEach(function (z) {
      var zi = kIn(f, z);
      if (zi.length !== D.KSIZE) return;
      var id = D.handRank(zVals(f, z), zMagic(f, z) || noFive(s, f, z === 'B' && D.HAND.fiveOne && D.handRank(zVals(f, 'A')).id === 'five')).id;
      out[id] = out[id] && out[id] !== 'can' ? out[id] + ' ' + z : z;
    });
    return out;
  };
  function kLo(s) { return 1 + W(s, 'kLo'); }
  D.handLow = kLo;
  // One die: { u: the draw, v: the face } (Loaded: no 1s / 2s; Heavy Dice: 1 higher, 10 stays 10).
  function kRoll(s, f, i, k) {
    var u = mix(s.seed, 7, s.floor, s.at, f.turn, i, k), lo = kLo(s), v = lo + Math.floor(u / 4294967296 * (11 - lo));
    if (P(s, 'heavy')) v = Math.min(10, v + 1);
    return { u: u, v: v };
  }
  // Why a die can be locked (Hex, Cobweb, Bone Splinter, the foe traits): its tag.
  D.LOCK = { swift: 'Swift', hex: 'Hex', web: 'Cobweb', splint: 'Bone Splinter', thief: 'Dice Thief', sticky: 'Sticky', pair: 'Doubles' };
  // The turn's roll: 10 dice. Hex, Cobweb and Bone Splinter each lock one (from the last die back): the Magician never
  // loses one of its 10.
  function handDeal(s, f, locks) {
    f.dice = [];
    for (var i = 0; i < D.KDICE; i++) f.dice.push(mkDie(kRoll(s, f, i, 0).v, 10, s));
    var at = D.KDICE - 1;
    locks.forEach(function (why) { if (at >= 0) f.dice[at--].lock = why; });
  }
  // Free re-rolls a turn: 2, Worn Chip +1, Warm-Up (the fight's first turn); Frozen, Heavy Dice and Heavy Wager take 1 each.
  // v1.153.0 the re-rolls a fight starts with, all of them: the level's, Paid Rolls, Spare Throw and the tree's Lucky Roll (review bug 5)
  D.fightRR = function (s) { return s.rerolls + P(s, 'rr') + (G(s, 'steady') && (L(s) < 3 || s.cls === 'magician') ? 1 : 0) + (T(s, 'rr') || 0); };
  D.handRR = function (s, f) {
    var n = D.HAND.rr + (has(s, 'chip') && !P(s, 'noDie') ? 1 : 0) + (f.turn === 1 ? T(s, 'kFirst') : 0);
    n -= (f.frz ? 1 : 0) + (P(s, 'heavy') ? 1 : 0) + (P(s, 'wager') ? 1 : 0);
    return Math.max(0, n);
  };
  // The turn begins (its roll is down): its free re-rolls; Chain Roll (the Magician): a 10 on the roll gives 1 more
  // re-roll; D.HAND.chainOnes 1s on it cost 1 health (never below 1).
  function handStart(s, f) {
    f.hrr = D.handRR(s, f); f.hrrN = 0; f.chainUp = false;
    if (P(s, 'chain')) {
      if (f.dice.some(function (x) { return x.v === 10; }) && !P(s, 'noDie')) { f.hrr++; f.chainN = 1; f.chainUp = true; }
      if (f.dice.filter(function (x) { return x.v === 1; }).length >= D.HAND.chainOnes) { var oh = Math.max(0, Math.min(1, s.hp - 1)); s.hp -= oh; f.chainHurt = (f.chainHurt || 0) + oh; ouch(s, oh); }
    }
  }
  // Re-rolls you can still make this turn: free ones, then the fight's spare ones.
  D.handLeft = function (f) { return f && f.hands ? (f.hrr || 0) + Math.max(0, f.rrLeft || 0) + Math.max(0, f.trr || 0) : 0; };
  // A die a re-roll rolls: not placed, not locked, not a Magic die.
  function kFree(x) { return !x.z && !x.lock && !x.magic; }
  D.kFree = kFree;
  D.cantHandReroll = function (s) {
    var f = s.fight;
    if (!f || !f.hands || s.phase !== 'fight') return 'Not your turn.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (!D.handLeft(f)) return 'No re-rolls left this turn.';
    if (!f.dice.some(kFree)) return 'Every die is placed or locked: take one out of a zone to roll it again.';
    return '';
  };
  // Re-roll every die not placed. Returns [{ d, from, v }] (out.spare: a spare re-roll was used; out.hurt: Paid Rolls) or null.
  D.handReroll = function (s) {
    if (D.cantHandReroll(s)) return null;
    var f = s.fight, spare = false;
    if (f.hrr > 0) f.hrr--;
    else if (f.rrLeft > 0) { f.rrLeft--; f.rrN++; spare = true; }
    else { f.trr--; f.trrN = (f.trrN || 0) + 1; spare = true; }
    f.hrrN++;
    var lo = Math.max(kLo(s), P(s, 'heavy') ? 2 : 1, has(s, 'spare') ? D.SPARE_MIN : 1);
    var out = [];
    f.dice.forEach(function (x, d) {
      if (!kFree(x)) return;
      var r = kRoll(s, f, d, 300 + f.hrrN), v = r.v, was = x.v;
      if (has(s, 'spare')) v = Math.max(v, D.SPARE_MIN);
      v = restless(s, r.u, 10, was, v, lo);
      x.v = v; delete x.sly; delete x.flip;
      out.push({ d: d, from: was, v: v });
    });
    if (spare && P(s, 'rrHurt')) { var ph = Math.max(0, Math.min(P(s, 'rrHurt'), s.hp - 1)); s.hp -= ph; ouch(s, ph); out.hurt = ph; }   // Paid Rolls: the spare ones
    out.spare = spare;
    sdReroll(s, f, out);
    return out;
  };
  // The Sentry Die re-rolls with your re-rolls (when it is not used), on its own stream.
  function sdReroll(s, f, out) { if (f.sd && f.sd.on < 0) { f.sdN = (f.sdN || 0) + 1; var w = f.sd.v; f.sd.v = sdRoll(s, f, f.sdN); out.sd = { from: w, v: f.sd.v }; } }
  // Place die d in zone z ('A' / 'B'), or take it out (z null: back with the dice not placed). A zone holds 5 at most.
  D.cantKPlace = function (s, d, z) {
    var f = s.fight, x = f && f.hands && f.dice[d];
    if (!x || s.phase !== 'fight') return 'No such die.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (z && D.KZ.indexOf(z) < 0) return 'No such zone.';
    if (z && x.z !== z && kIn(f, z).length >= D.KSIZE) return 'Zone ' + z + ' holds 5 dice. Tap one of them, then this die, to swap.';
    return '';
  };
  D.kPlace = function (s, d, z) {
    if (D.cantKPlace(s, d, z)) return false;
    var x = s.fight.dice[d];
    if (z) x.z = z; else delete x.z;
    return true;
  };
  // Swap the places of dice d and e (a zone and the other zone, or a zone and the dice not placed).
  D.kSwap = function (s, d, e) {
    var f = s.fight, a = f && f.hands && f.dice[d], b = f && f.dice[e];
    if (!a || !b || d === e || f.hn >= 2 || s.phase !== 'fight' || (a.z || '') === (b.z || '')) return false;
    var za = a.z, zb = b.z;
    if (zb) a.z = zb; else delete a.z;
    if (za) b.z = za; else delete b.z;
    return true;
  };
  // ---- foe dice (option B, the user): before Play, mark ONE zone to clear foe die j. That zone counts its top die
  // (Stone Weight: its top two added; Lancet +2): that much or more clears the foe die (Bone Splinter: any; it locks a
  // die next turn), less chips it by that much; a Time Bomb: only a die of exactly its number clears it. The zone's hand plays at half (D.HAND.trade, round down). ----
  D.cantTrade = function (s, z, j) {
    var f = s.fight;
    if (!f || !f.hands || s.phase !== 'fight') return 'Not your turn.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (!f.fd || !f.fd.length) return 'No foe die on you.';
    if (D.KZ.indexOf(z) < 0) return 'No such zone.';
    if (!f.fd[j]) return 'No foe die there.';
    return '';
  };
  // Mark zone z to clear foe die j (z null: no zone clears this turn).
  D.kTrade = function (s, z, j) {
    var f = s.fight;
    if (!z) { if (f && f.hands && f.hn < 2) { f.kt = null; f.ktj = -1; return true; } return false; }
    if (D.cantTrade(s, z, j)) return false;
    f.kt = z; f.ktj = j;
    return true;
  };
  // What zone z counts on foe die j now: { n, clear, lancet }.
  D.tradeVal = function (s, z, j) {
    var f = s.fight, x = f.fd && f.fd[j], v = zVals(f, z).sort(function (a, b) { return b - a; });
    if (!x || !v.length) return { n: 0, clear: false, lancet: 0 };
    var ln = has(s, 'lancet') && f.lanT !== f.turn ? D.FDT.lancet : 0, n = v[0] + (x.id === 'weight' && v.length > 1 ? v[1] : 0) + ln;
    // A Time Bomb: a die in the zone of exactly its number (the Lancet's +2 counts too); else nothing happens to it.
    if (x.id === 'bomb') { var ex = v.indexOf(x.v) >= 0, lx = !ex && !!ln && v.indexOf(x.v - ln) >= 0; return { n: ex || lx ? x.v : 0, clear: ex || lx, lancet: lx ? ln : 0, bomb: true }; }
    return { n: n, clear: x.id === 'splint' || n >= x.v, lancet: ln };
  };
  function tradeHit(s, f, z, ev) {
    var j = f.ktj, x = f.fd[j], tv = D.tradeVal(s, z, j);
    if (tv.lancet) { f.lanT = f.turn; ev.push({ k: 'lancet', n: tv.lancet }); }
    ev.push({ k: 'trade', z: z, id: x.id });
    if (x.id === 'splint') f.splint = (f.splint || 0) + 1;
    if (tv.bomb && !tv.clear) { ev.push({ k: 'fdmiss', id: x.id, j: j, n: x.v }); return; }   // no die of its number: it stays
    fdApply(s, f, j, tv.n, tv.clear, ev);
  }
  // Can you play? Each zone needs exactly 5 dice.
  D.cantPlay = function (s) {
    var f = s.fight;
    if (!f || !f.hands || s.phase !== 'fight') return 'Not your turn.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    for (var k = 0; k < D.KZ.length; k++) { var n = kIn(f, D.KZ[k]).length; if (n !== D.KSIZE) return 'Zone ' + D.KZ[k] + ' needs 5 dice (' + n + ' now).'; }
    return '';
  };
  // Wild (Path B): Magic dice left this turn; '' or why die d cannot be set; set it to v (it is never re-rolled).
  D.magicLeft = function (s) { var f = s.fight; return f && f.hands ? Math.max(0, W(s, 'kWild') + (f.smag || 0) - (f.mag || 0)) : 0; };   // v1.82.0 + Showman's
  D.cantMagic = function (s, d, v) {
    var f = s.fight, x = f && f.dice[d];
    if (!f || !f.hands || s.phase !== 'fight' || !(W(s, 'kWild') || f.smag)) return 'Only Hands on the Wild path (or a Showman roll) have a Magic die.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (!D.magicLeft(s)) return 'Magic die: used this turn.';
    if (!x) return 'No such die.';
    if (x.lock) return 'That die is locked (' + D.LOCK[x.lock] + ').';
    if (x.magic) return 'That die is a Magic die already.';
    if (v != null && !(v >= 1 && v <= 10 && v === (v | 0))) return 'Pick a number from 1 to 10.';
    return '';
  };
  D.magic = function (s, d, v) {
    if (v == null || D.cantMagic(s, d, v)) return false;
    var f = s.fight, x = f.dice[d];
    x.v = v; x.magic = true; f.mag = (f.mag || 0) + 1;
    return true;
  };
  // ---- v1.82.0 the Magician's quest Full Deck and its reward Showman (the user) ----
  // Full Deck: score each of the 9 hands once in a run (s.deck: bits of D.HAND_IDS; s.quests.deck: how many). A zone's
  // dice count as what they make (a Five of a Kind past its once a fight still ticks Five; a Magic die's does not).
  // Showman (s.showman, the rest of the run): the first time each hand is played in a fight (f.shown: bits) it also gets
  // one bonus, seeded (stream 23: seed, floor, room, turn, zone, hand), so a restart rolls the same: D.SHOW[k].
  D.SHOW = [
    { id: 'hit' },
    { id: 'blk' },
    { id: 'heal' },
    { id: 'move', text: 'move a status to the foe (none: immune to the next one)' },
    { id: 'magic', text: 'a Magic die next turn' }
  ];
  D.SHOW_N = { hit: 1, blk: 1, heal: 1 };   // tune (numbers only; the user's start: 3, 3, 2; sims: 3/3/2 empty L3 16.5%, 1/1/1 4%)
  D.DECK_N = D.HAND_IDS.length;
  function bitsN(b) { var n = 0; for (; b; b >>= 1) n += b & 1; return n; }
  D.deckN = function (s) { return bitsN(s.deck || 0); };
  D.deckHas = function (s, id) { return !!((s.deck || 0) & (1 << D.HAND_IDS.indexOf(id))); };
  // The Showman bonus hand id would get in zone k now (k 0: A, 1: B), or null (no Showman, or shown this fight).
  // other: the hand Zone A plays this turn (Zone B gets none for the same hand: A plays it first).
  D.showRoll = function (s, id, k, other) {
    var f = s.fight;
    if (!s.showman || !f || !f.hands) return null;
    var b = 1 << D.HAND_IDS.indexOf(id);
    if ((f.shown || 0) & b || (k === 1 && other === id)) return null;
    return D.SHOW[mix(s.seed, 23, s.floor, s.at, f.turn, k, D.HAND_IDS.indexOf(id)) % D.SHOW.length];
  };
  D.showText = function (x) { return x.id === 'hit' ? 'deal +' + D.SHOW_N.hit : x.id === 'blk' ? 'block +' + D.SHOW_N.blk : x.id === 'heal' ? 'heal ' + D.SHOW_N.heal : x.text; };
  // Your statuses the move bonus can take (the most turns first; Weak, Clumsy, Frozen, Mute).
  var KST = ['weak', 'clumsy', 'freeze', 'mute'];
  function showMove(s, f, ev) {
    var top = null;
    KST.forEach(function (k) { if ((f[k] || 0) > 0 && (!top || f[k] > f[top])) top = k; });
    if (!top) { if (!f.imm5) { f.imm5 = 'next'; ev.push({ k: 'showimm' }); } else ev.push({ k: 'shownone' }); return; }
    var n = f[top]; f[top] = 0;
    // On the foe: Weak, Clumsy and Mute as foe Weak (its hits 30% less); Frozen as Chill.
    if (top === 'freeze') ev.push({ k: 'chill', n: addChill(s, f, n), total: f.chill }); else weakFoe(f, n, ev);
    ev.push({ k: 'showmove', s: top, n: n });
  }
  // Tick the hands zone vals made (Full Deck); at all 9: done, Showman. Returns the quest done list or null.
  function deckTick(s, vals, magic) {
    s.deck = (s.deck || 0) | (1 << D.HAND_IDS.indexOf(D.handRank(vals, magic).id));
    if (typeof D.questState(s, 'deck') !== 'number') return null;
    s.quests.deck = D.deckN(s);
    if (s.quests.deck < D.DECK_N) return null;
    var q = D.quest('deck');
    s.quests.deck = 'done';
    questReward(s, q);
    return [{ id: q.id, name: q.name, msg: q.done }];
  }
  // Play both zones: the zone marked to clear a foe die does that first, then Zone A plays, then Zone B. Returns
  // { ok, ev, hand: Zone A's, hands: [A, B] }; it may end the fight. Traits read each zone as a hand: Nettle Skin (the
  // first a turn), Dull (a 1 in it: the hit 1 less), Odd or Even, Spiked (a 10 in a zone that hits: 1 health).
  D.playHand = function (s) {
    var why = D.cantPlay(s);
    if (why) return { ok: false, msg: why };
    var f = s.fight, ev = [], hands = [], tz = kTradeOn(f) ? f.kt : null;
    f.dice.forEach(function (x) { x.on = 0; });
    f.hn = 2;
    if (tz) tradeHit(s, f, tz, ev);
    f.kt = null; f.ktj = -1;
    for (var k = 0; k < D.KZ.length && s.phase === 'fight'; k++) {
      var z = D.KZ[k], vals = zVals(f, z), o = D.handEval(s, vals, zMagic(f, z) || noFive(s, f, D.HAND.fiveOne && k === 1 && hands[0].id === 'five'), k, z === tz);
      if (o.id === 'five') f.fiveN = (f.fiveN || 0) + 1;
      var sh = D.showRoll(s, o.id, k, hands[0] && hands[0].id);   // v1.82.0 Showman
      if (sh) { f.shown = (f.shown || 0) | (1 << D.HAND_IDS.indexOf(o.id)); o.show = sh; }
      hands.push(o);
      ev.push({ k: 'hand', z: z, id: o.id, name: D.handText(o) });
      if (sh) { if (sh.id === 'hit') o.hit += D.SHOW_N.hit; if (sh.id === 'blk') o.blk += D.SHOW_N.blk; if (sh.id === 'heal') o.heal += D.SHOW_N.heal; }
      var qd = deckTick(s, vals, zMagic(f, z));   // v1.82.0 Full Deck
      if (qd) ev.push({ k: 'quest', list: qd });
      if (sh) ev.push({ k: 'show', z: z, id: sh.id, hand: o.id });
      f.kinds = (f.kinds || 0) | (1 << D.HAND_IDS.indexOf(o.id));
      if (s.ach) { var kc = D.KCHAL.filter(function (id) { return f.kinds & (1 << D.HAND_IDS.indexOf(id)); }).length; s.ach.hands = Math.max(s.ach.hands || 0, kc); }
      var ez = ev.length;
      zonePlay(s, f, o, vals, ev, ez);
      if (s.phase === 'fight') oilBurn(f, ev, ez, false);
      if (sh && s.phase === 'fight' && sh.id === 'move') showMove(s, f, ev);
      if (sh && s.phase === 'fight' && sh.id === 'magic') f.smagNext = (f.smagNext || 0) + 1;
    }
    return { ok: true, ev: ev, hand: hands[0], hands: hands };
  };
  function zonePlay(s, f, o, vals, ev, ev0) {
    if (o.clean) {   // Five of a Kind: your statuses go
      var had = (f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0);
      f.weak = 0; f.clumsy = 0; f.freeze = 0; f.mute = 0;
      ev.push({ k: 'five', n: had });
    }
    mirrorSkin(s, f, ev);
    cornered(s, f);
    f.bst = null; f.gx = false;
    f.cutA = tr(f, 'dull') && vals.indexOf(1) >= 0 ? 1 : 0;
    f.cutD = tr(f, 'oddeven') && f.turn % 2 === 0 ? 1 : 0;
    f.cutB = tr(f, 'oddeven') && f.turn % 2 === 1 ? 1 : 0;
    if (o.hit > 0) {
      var dn = o.pierce ? pierceFoe(f, o.hit) : hitFoe(f, o.hit);
      ev.push({ k: 'dmg', n: dn, pierce: o.pierce });
      if (vals.indexOf(10) >= 0 && tr(f, 'spiked')) traitHurt(s, 1, 'spiked', ev);
      if (dn >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1), why: 'wolf' });
      if (f.hp <= 0) { winFight(s, ev); return; }
    }
    f.cutA = 0; f.cutD = 0;
    if (o.blk > 0) ev.push({ k: 'block', n: addBlock(s, f, o.blk), total: f.pBlock });
    f.cutB = 0;
    if (o.burn) arrowBurn(f, o.burn, ev);
    if (o.chill) ev.push({ k: 'chill', n: addChill(s, f, o.chill), total: f.chill });
    if (o.weak) weakFoe(f, o.weak, ev);
    if (o.heal) ev.push({ k: 'heal', n: heal(s, o.heal) });
    afterHits(s, f, ev, ev0);
  }
  D.place = function (s, d, c) {
    var why = D.why(s, d, c);
    if (why) return { ok: false, msg: why };
    var f = s.fight, die = f.dice[d], v = die.v, cd = cardOf(s.gear[c], s), ev = [], id = cd.id;
    // v1.33.0 two-dice cards: the 1st die waits on the card (no effect yet); the 2nd makes it work (duoA: the 1st die).
    if (cd.duo && !(f.wait && f.wait[c] != null)) { die.on = c; f.wait = f.wait || {}; f.wait[c] = d; return { ok: true, wait: true, ev: [{ k: 'wait', v: v, name: cd.name }] }; }
    var duoA = null;
    if (cd.duo) { duoA = f.dice[f.wait[c]].v; delete f.wait[c]; }
    var bond = cd.duo ? P(s, 'bond') : 0, tot2 = cd.duo ? duoA + v + bond : 0;
    if (!cd.duo && P(s, 'bondCut') && cd.types.indexOf('atk') >= 0 && id !== s.weapon) f.bcut = P(s, 'bondCut');   // v1.33.0 Twin Bond: one-die attacks 1 less (not your weapon)
    die.on = c;
    f.uses[c] = (f.uses[c] || 0) + 1;
    // v1.94.0 the Armsmaster: the box takes no other value this turn; the form is used this cycle. Temper: +3 a step to
    // the form's hits and blocks (f.utmp); the Finale (the 4th form of a cycle) +3. A value out of range misfires: 1.
    if (arms(s) && s.gear[c].box != null) {
      var ub = s.gear[c].box; f.ubox[ub] = 1; f.ucyc[ub] = f.ucyc[ub] || {};
      if (id === 'sword' && s.gear[c].t && !f.usr) f.usr = 1; else f.ucyc[ub][id] = 1;   // v1.134.0 Sword+: its 1st use a cycle leaves it ready
      var fin = Object.keys(f.ucyc[ub]).length >= 4;
      // v1.115.3: the Fire Sword's Temper is burn +1 a step (its card), not +3 on the hit past the burn cap too.
      f.utmp = fin ? D.ARMS.finale + W(s, 'uFin') : 0;   // v1.134.0: Temper is the form's own + / ++ (armsForm); the Finale stays
      if (fin) ev.push({ k: 'finale', box: ub });
      if (!D.fits(D.needOf(s, c), v)) { f.umis = 1; ev.push({ k: 'dmg', n: hitFoe(f, D.ARMS.misfire), misfire: true }); afterHits(s, f, ev); return { ok: true, ev: ev, misfire: true }; }
    }
    if (cd.once) f.spent[c] = true;
    if (id === 'seed' && T(s, 'seed2') && !(f.seedN > 0)) { f.seedN = 1; f.spent[c] = false; }   // v1.58.0 Spare Seed: twice a fight
    // v1.58.0 Druid boost: this card's first use since the transform (attack / block cards). Spent now.
    f.bst = null;
    if (f.boost && f.boost[c] > 0 && boostable(cd)) { f.boost[c]--; f.bst = D.boostOf(s); f.bstC = c; ev.push({ k: 'boosted', name: cd.name, beast: s.weapon, left: f.boost[c] }); }
    var rst = D.resting(f);
    // v1.62.0 notch (D.NOTCHES): Lift makes a 1 or 2 count as 3 (before the traits read the die); v0: the die as rolled.
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null, v0 = v;
    if (nt && nt.lift && v < nt.lift) v = nt.lift;
    // v1.31.0 traits on this die (used once, by the first hit / block it makes) and Nettle Skin.
    var oe = tr(f, 'oddeven'), odd = v % 2 === 1, oddT = f.turn % 2 === 1;
    f.cutA = tr(f, 'dull') && v === 1 ? 1 : 0;
    f.cutD = oe && !oddT && !odd ? 1 : 0;
    f.cutB = oe && oddT && odd ? 1 : 0;
    if (nt && nt.deep) f.cutA -= nt.deep;   // v1.62.0 Deep: the first hit, block, mana or heal +1 (Dull's cut, the other way)
    mirrorSkin(s, f, ev);
    cornered(s, f);
    if (cd.cool) { f.cd = f.cd || {}; f.cd[c] = f.turn + cd.cool; }
    var edge = has(s, 'edge') ? 1 : 0;
    // v1.32.0 weapon tree: wo, this die is on the run's weapon (slot 1) and it has a tree; wa, the damage it adds now.
    // wb: the block it adds now (the block cards: Long Sword, Tower, Spiked, Shove; a 2nd use a turn blocks `less` less).
    var wo = !!(wOn(s) && D.locked(s, c)), wa = wo ? wtAdd(s, f, c, v, die) : 0, wolfDeal = -1;
    var wb = wo ? W(s, 'blk') - ((f.uses[c] || 1) > cardOf(s.gear[c]).per ? W(s, 'less') : 0) : 0;
    if (wo && (isBlade(id) || isBow(id))) edge += wa;
    // Fury: the next attack card (any card with the Attack type) adds it to its damage, then it is 0.
    var fu = f.fury > 0 && !(f.mute > 0) && cd.types.indexOf('atk') >= 0 ? D.furyDmg(s) : 0;   // v1.26.0: none while Mute
    if (fu) {
      var stk = f.fury;
      if (wo && id === 'sword' && W(s, 'furyX')) fu += Math.floor(fu * W(s, 'furyX'));   // v1.32.0 Great Blow (v1.132.0: furyX 0.5, half again; 1 was x2)
      f.fury = Math.floor(stk * Math.min(2, T(s, 'furyKeep')) / 4); f.furyOn = fu; ev.push({ k: 'fury', n: fu });   // v1.32.0 Simmer: half stays (v1.85.0: Simmer I a quarter, II half)
      if (T(s, 'furyBlk')) ev.push({ k: 'block', n: addBlock(s, f, stk * T(s, 'furyBlk')), total: f.pBlock });   // v1.32.0 Rage Guard
    }
    // v1.37.0 Scout's Lens (Archer): the bow and Archer attack cards deal 1 more on each hit to a Weak foe (hitSize).
    f.lens = has(s, 'lens') && s.cls === 'archer' && cd.types.indexOf('atk') >= 0 && D.cardCls(id) === 'archer' ? D.TUNE.lens : 0;
    if (nt) notchPre(f, nt);   // v1.62.0
    // v1.42.0 Lit (Kindle Steel): each use of your weapon first breaks up to D.LIT_BREAK of the foe's block (its guard
    // and any Guard move this turn), once a use (Dual Swords: once, not each hit). No block: nothing. Nothing carries over.
    if (s.wmod && D.locked(s, c) && D.wmod(s, 'brk') && f.block > 0) { var lk = Math.min(D.wmod(s, 'brk'), f.block); f.block -= lk; ev.push({ k: 'lit', n: lk, left: f.block }); }
    var ev0 = ev.length;   // v1.39.0 Bellows Mastery: the events this card makes
    if (arms(s) && s.gear[c].box != null && s.gear[c].t && armsForm(s, f, c, id, v, ev, edge)) { }   // v1.134.0 a tempered form
    else if (cd.lines && D.SPLIT_OLD.indexOf(id) >= 0) splitFx(s, f, c, cd, v, ev);   // v1.33.0 cards converted to split cards
    else if (isBow(id)) bowShot(s, f, c, cd, v, edge, ev, wo, d);
    else if (cd.well) {
      var wg = Math.max(0, D.wellGain(s, c, v) - cutAny(f)), wad;
      f.wellTop = Math.max(f.wellTop || 0, v);
      ev.push({ k: 'mana', n: (wad = addMana(f, wg)), got: wg, total: f.mana, mute: f.mute > 0 });
      if (T(s, 'overflow') && wg > wad + 1) ev.push({ k: 'aura', n: addAura(s, f, Math.floor((wg - wad) / 2)), total: f.aura });   // v1.32.0 Overflow: half the mana past the cap
      if (wo && v === 1 && W(s, 'bark1')) ev.push({ k: 'aura', n: addAura(s, f, W(s, 'bark1')), total: f.aura });   // v1.32.0 Oak Hide
      // v1.56.0 well paths: Slow Root (the 1st die a turn: its mana again next turn), Ice Sprout (a 4: Chill +1, seed4 a turn),
      // Low Embers (a die of `kindle` or less burns the foe 1).
      if (wo && W(s, 'root') && f.rootT !== f.turn) { f.rootT = f.turn; f.root = v + W(s, 'rootAdd'); ev.push({ k: 'root', n: f.root }); }
      if (wo && W(s, 'seed4') && v === 4) { if (f.sdT !== f.turn) { f.sdT = f.turn; f.sdN = 0; } if (f.sdN < W(s, 'seed4')) { f.sdN++; ev.push({ k: 'chill', n: addChill(s, f, 1), total: f.chill, seed: true }); } }
      if (wo && W(s, 'kindle') && v <= W(s, 'kindle')) arrowBurn(f, 1, ev);
    }
    else if (id === 'focus') { var fg = v + cd.sp; ev.push({ k: 'mana', n: addMana(f, fg), got: fg, total: f.mana }); }
    else if (id === 'dodge') {
      f.evade = true; ev.push({ k: 'evade' });
      var dk = (cd.up ? 1 : 0) + T(s, 'duck');   // v1.29.0 Low Duck: 1 more
      if (dk) ev.push({ k: 'block', n: addBlock(s, f, dk), total: f.pBlock });
    }
    else if (id === 'trap') weakFoe(f, 2 + T(s, 'trap'), ev);
    else if (id === 'step') { var sb = addBlock(s, f, v); ev.push({ k: 'block', n: sb, total: f.pBlock }); }
    else if (id === 'nock') {
      var nb = D.nockOf(v) + cd.add;   // v1.173.0 the user: half the die, round up (+: +1), this turn only (it_84c2660a: the die)
      if (!f.nock || f.nock.n <= nb) f.nock = { n: nb, until: f.turn };
      ev.push({ k: 'nock', n: f.nock.n });
    }
    else if (id === 'ujolt') ev.push({ k: 'dmg', n: hitFoe(f, v + 1 + edge) });
    else if (id === 'usap') weakFoe(f, (v <= 2 ? 1 : 2) + (s.gear[c].t || 0), ev);
    else if (id === 'uward') ev.push({ k: 'block', n: addBlock(s, f, v + 2), total: f.pBlock });
    else if (id === 'ucold') ev.push({ k: 'chill', n: addChill(s, f, (v === 4 ? 2 : 1) + (s.gear[c].t || 0)), total: f.chill });
    else if (id === 'sword') {
      var sw = v + cd.add + edge;
      ev.push({ k: 'dmg', n: (wo && W(s, 'pierce') && v >= W(s, 'pierce') ? pierceFoe : hitFoe)(f, sw) });   // v1.32.0 Guard Break
      if (sw >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
    }
    else if (id === 'dual') {
      // Two hits for the die (Oiled Edge adds 1 to the first); Weak takes 1 off each.
      // v1.32.0 Triple Cut (tree): a low die hits three times.
      var x3 = wo && v <= W(s, 'tri') ? 3 : 2, d1 = hitFoe(f, v + edge), d2 = hitFoe(f, v + (wo && W(s, 'keen') && v <= W(s, 'keen') ? 1 : 0) - (wo && W(s, 'hi') && v >= 5 ? 1 : 0)),   /* v1.65.0 Wide Grip: a 5 or 6, the 2nd hit 1 less */ d3 = x3 > 2 ? hitFoe(f, v) : 0;   // ++ only widens the need (1-5)
      ev.push({ k: 'dmg', n: d1 + d2 + d3, hits: x3, parts: x3 > 2 ? [d1, d2, d3] : [d1, d2] });   // v1.56.1 parts: each hit, for D.preview (#13)
      if (x3 * v + edge >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
      if (wo && W(s, 'dlowBlk') && v <= W(s, 'dlowAt')) ev.push({ k: 'block', n: addBlock(s, f, W(s, 'dlowBlk')), total: f.pBlock });   // v1.56.0 Low Guard (was the + : a 1-3 blocks D.DUAL_BLK)
    }
    else if (id === 'long') {
      if (v <= Math.max(1, wo ? W(s, 'throwAt') : 0)) {
        // A 1 (v1.25.0: on every Long Sword, was the + only): thrown like a javelin. 6 damage, no hit lands this turn.
        // v1.26.0 tuning: back D.THROW_BACK turns later (thrown on turn t: usable on turn t + 3; was gone for the fight).
        // v1.32.0 tree: Low Throw (a 2 too), Quick Return (back sooner), Long Throw (more), Daze (foe Weak).
        // v1.32.1 Quick Return: back 1 turn sooner, but the turn is a leap (f.leap): each hit still deals a quarter, unblocked.
        f.thrown = f.thrown || {};
        f.thrown[c] = f.turn + D.throwBack(s, c);
        if (wo && W(s, 'leap')) f.leap = true; else f.dodge = true;
        var lt = 6 + edge + (wo ? W(s, 'throw') + W(s, 'pthrow') : 0);   // v1.56.0 Long Toss: pthrow
        ev.push({ k: 'dmg', n: hitFoe(f, lt) });
        ev.push(f.leap ? { k: 'throw', back: D.throwBack(s, c), leap: true } : { k: 'throw' });   // v1.32.1: back and leap only with Quick Return
        if (lt >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
        if (wo && W(s, 'tweak')) weakFoe(f, W(s, 'tweak'), ev);   // Daze (tree); v1.61.0 Long Toss lost its Weak 1 (issue #14)
      } else {
        // v1.25.0: deal the die, block the rest of cd.tot (5; +: 6; ++: 7). A 5 on the base sword blocks 0.
        // v1.32.0 tree: Wide Stance (tot +1), High Guard (block more).
        var ls = v + edge + cd.add, lb = cd.tot + W(s, 'tot') - v;   // v1.56.0 Square Stance++: cd.add
        ev.push({ k: 'dmg', n: hitFoe(f, ls) });
        if (ls >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
        if (lb + wb > 0) ev.push({ k: 'block', n: addBlock(s, f, lb + wb), total: f.pBlock });
      }
    }
    else if (id === 'fire') {
      // Burn stacks, but the Fire Sword never lifts it past D.FIRE_MAX (balance; the Torch's 2 can go on top).
      // v1.26.0 tuning: the burn past the cap is a hit at once (block, Weak, Corrode, Mark and Fury as any hit).
      // v1.32.0 tree: the cap is the fight's (Dry Wood, Blaze Up); Flash Point doubles the hit past it.
      var fw = (W(s, 'fireUp') ? Math.ceil(v / 2) : Math.floor(v / 2)) + cd.add + edge + (arms(s) ? s.gear[c].t || 0 : 0),   // v1.94.0 Temper: burn +1 a step   // v1.56.0 Wide Flame (round up, ++ +1); was + cd.lv
          bn = Math.max(0, Math.min(fw, fireCap(f) + (f.torchB || 0) - f.burn)), sp = Math.floor((fw - bn) * (1 + W(s, 'spillX')));
      f.burn += bn; ev.push({ k: 'burn', n: bn, total: f.burn });
      if (fw > bn) ev.push({ k: 'dmg', n: hitFoe(f, sp), spill: sp });
      wolfDeal = bn + (fw > bn ? sp : 0) + W(s, 'hit');   // v1.32.0 Wolf Tooth: the burn it adds + the hits count as its deal
    }
    else if (id === 'shield' || id === 'buckler') { var bk = addBlock(s, f, v + (id === 'buckler' ? 1 : 0)); ev.push({ k: 'block', n: bk, total: f.pBlock }); }
    else if (id === 'cleaver') {
      var a = Math.floor(v / 2), b = v - a;
      if (T(s, 'cleave')) { a = Math.min(6, a + T(s, 'cleave')); b = Math.min(6, b + T(s, 'cleave')); }   // v1.32.0 Sharp Cleaver
      f.dice.push(mkDie(a, dieSides(s, die), s, { from: d }), mkDie(b, dieSides(s, die), s, { from: d }));
      ev.push({ k: 'split', a: a, b: b });
    } else if (id === 'fan') ev.push({ k: 'dmg', n: pierceFoe(f, D.FAN_HIT) });   // v1.39.0 Ember Fan: through block and guard
    else if (id === 'torch') { var tb2 = D.TORCH_BURN + T(s, 'torch') + (has(s, 'lantern') ? 1 : 0); f.burn += tb2; f.torchB = (f.torchB || 0) + tb2; ev.push({ k: 'burn', n: tb2, total: f.burn }); }
    else if (id === 'daggers') {
      ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.dagger) });
      if (f.furyOk) { var df = f.fury || 0; f.fury = Math.min(D.furyMax(s), df + 1); if (f.fury > df) ev.push({ k: 'furyup', n: f.fury - df, total: D.furyDmg(s) }); }
    }
    else if (id === 'hammer') ev.push({ k: 'dmg', n: hitFoe(f, v + 3) });
    else if (id === 'spear' || id === 'bow') ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) });
    else if (id === 'herbs') ev.push({ k: 'heal', n: heal(s, Math.max(0, D.herbsHeal(cd, v, f.uses[c]) + T(s, 'herb') - cutAny(f))) });   // v1.32.0 Herbal (Mage tree)
    else if (id === 'shake') {   // v1.95.0 Shake Off
      var sh = (f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0) + (f.frozen >= 0 ? 1 : 0);
      f.weak = 0; f.clumsy = 0; f.freeze = 0; f.mute = 0; f.frozen = -1;
      ev.push({ k: 'slate', n: sh });
      ev.push({ k: 'heal', n: heal(s, Math.max(0, D.FREE.heal + cd.add - cutAny(f))) });
    } else if (id === 'slip') {   // v1.95.0 Slip Free
      var sb = addBlock(s, f, D.FREE.blk + cd.add);
      ev.push(f.aura != null ? { k: 'aura', n: sb, total: f.aura } : { k: 'block', n: sb, total: f.pBlock });
      var fr = freeDie(s, f);
      if (fr) ev.push({ k: 'freed', how: fr });
      else {
        f.rr++;
        var ss = dieSides(s, die), su = mix(s.seed, 7, s.floor, s.at, f.turn, 80 + f.rr, f.rr);
        f.dice.push(mkDie(f.fixed ? ((v % 6) + 1) : restless(s, su, ss, v, 1 + Math.floor(su / 4294967296 * ss), 1), ss, s, { from: d }));
        ev.push({ k: 'reroll', n: f.dice[f.dice.length - 1].v });
      }
    }
    else if (id === 'coin') {
      f.rr++;
      var cs = dieSides(s, die), cu = mix(s.seed, 7, s.floor, s.at, f.turn, 50 + f.rr, f.rr);   // = D.roll; v1.59.0 Restless Die
      f.dice.push(mkDie(f.fixed ? ((v % 6) + 1) : restless(s, cu, cs, v, 1 + Math.floor(cu / 4294967296 * cs), 1), cs, s, { from: d }));
      ev.push({ k: 'reroll', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'stone') {
      f.dice.push(mkDie(Math.min(6, v + 2 + cd.add), dieSides(s, die), s, { from: d }));
      ev.push({ k: 'grow', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'net') { f.stun = true; ev.push({ k: 'stun' }); }
    else if (id === 'bomb') ev.push({ k: 'dmg', n: hitFoe(f, 15) });
    else if (id === 'fang') { ev.push({ k: 'dmg', n: hitFoe(f, v) }); ev.push({ k: 'heal', n: heal(s, 1 + cd.add) }); }
    else if (id === 'quick') { var q1 = hitFoe(f, v + D.TUNE.quick), q2 = hitFoe(f, v + D.TUNE.quick); ev.push({ k: 'dmg', n: q1 + q2, hits: 2, parts: [q1, q2] }); }
    else if (id === 'cloak') { var ck = addBlock(s, f, v + D.TUNE.cloak); ev.push({ k: 'block', n: ck, total: f.pBlock }); weakFoe(f, 1, ev); }
    else if (id === 'firearrow') { ev.push({ k: 'dmg', n: hitFoe(f, Math.ceil(v / 2) + D.TUNE.fire) }); arrowBurn(f, 2 + cd.add, ev); }
    else if (id === 'mark') { f.markX = true; ev.push({ k: 'mark', x: true }); }
    else if (id === 'split') {
      f.dice.push(mkDie(v, dieSides(s, die), s, { from: d }), mkDie(Math.min(6, v + cd.add), dieSides(s, die), s, { from: d }));
      ev.push({ k: 'copy', a: v, b: Math.min(6, v + cd.add) });
    }
    else if (id === 'sling') { ev.push({ k: 'dmg', n: hitFoe(f, D.TUNE.sling + cd.add) }); f.sling = true; ev.push({ k: 'sling' }); }
    else if (id === 'volley') {
      // The 1st die hits for itself; a 2nd die of the same number hits for itself +2 (+: +3).
      f.vol = f.vol || {};
      if (f.vol[c] == null) { f.vol[c] = v; ev.push({ k: 'dmg', n: hitFoe(f, v), vol: 1 }); }
      else { f.vol[c] = -1; ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.volley + cd.add), vol: 2 }); }
    }
    else if (id === 'smoke') { f.dodge = true; ev.push({ k: 'smoke' }); }
    else if (id === 'quiver') { f.aimV2 = Math.min(6, v + cd.add); ev.push({ k: 'keep', n: f.aimV2 }); }
    else if (id === 'magic') {
      var ar = D.MAGIC[D.magicRow(v)], an = (ar.dmg == null ? Math.ceil(v / 2) + (ar.plus || 0) : ar.dmg) + cd.add;
      ev.push({ k: 'arrow', name: ar.name });
      if (ar.lo === 1) ev.push({ k: 'dmg', n: pierceFoe(f, an), pierce: true });
      else ev.push({ k: 'dmg', n: hitFoe(f, an) });
      if (ar.burn) arrowBurn(f, ar.burn, ev);
      if (ar.corrode) { var cw = f.corrode || 0; f.corrode = Math.min(corCap(f), cw + ar.corrode); ev.push({ k: 'corrode', n: f.corrode - cw, total: f.corrode }); }
    }
    // ---- v1.33.0 two-dice cards (duoA: the 1st die, v: the 2nd; tot2: their total + Twin Bond) ----
    else if (id === 'blow2') ev.push({ k: 'dmg', n: hitFoe(f, tot2 + 1 + cd.add) });
    else if (id === 'luck2') { ev.push({ k: 'block', n: addBlock(s, f, tot2 + cd.add), total: f.pBlock }); if (D.DUO.luckHeal + cd.add > 0) ev.push({ k: 'heal', n: heal(s, D.DUO.luckHeal + cd.add) }); }
    else if (id === 'eight') ev.push({ k: 'dmg', n: hitFoe(f, D.DUO.eight + bond) });
    else if (id === 'stair') { var st1 = hitFoe(f, Math.max(duoA, v) + 1 + cd.add + bond), st2 = hitFoe(f, Math.max(duoA, v) + 1 + cd.add); ev.push({ k: 'dmg', n: st1 + st2, hits: 2 }); }
    else if (id === 'ladder') ev.push({ k: 'dmg', n: pierceFoe(f, tot2 + 2 + cd.add), pierce: true });
    else if (id === 'higharrow') { var ha = hitFoe(f, D.DUO.high + bond), hb = hitFoe(f, D.DUO.high), hc = hitFoe(f, D.DUO.high); ev.push({ k: 'dmg', n: ha + hb + hc, hits: 3 }); }
    else if (id === 'sigil') {
      var sg = (duoA + v) * 2 + bond;
      if (f.mana != null) ev.push({ k: 'mana', n: addMana(f, sg), got: sg, total: f.mana });
      else ev.push({ k: 'block', n: addBlock(s, f, sg), total: f.pBlock });
      if (f.aura != null) ev.push({ k: 'aura', n: addAura(s, f, 2 + cd.add), total: f.aura });
    }
    else if (id === 'lowwall') { ev.push({ k: 'block', n: addBlock(s, f, D.DUO.lowwall + bond), total: f.pBlock }); thornsEv(f, 2, ev); }
    // ---- v1.33.0 split cards: odd / even, or a 4 / 1-3 ----
    else if (id === 'forkaxe') { if (odd) ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) }); else ev.push({ k: 'block', n: addBlock(s, f, v + 2 + cd.add), total: f.pBlock }); }
    // v1.71.0 Fire Sword burn cards (D.FTUNE): + adds 1 burn (Coal Spill), 1 damage (Flare Cut), 1 block (Hot Guard).
    else if (id === 'coalspill') { arrowBurn(f, D.FTUNE.coal + cd.add, ev); ev.push({ k: 'dmg', n: hitFoe(f, D.FTUNE.coalHit) }); }
    else if (id === 'flarecut') { ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) }); if (f.hp > 0) arrowBurn(f, D.FTUNE.flare, ev); }
    else if (id === 'hotguard') { arrowBurn(f, D.FTUNE.gburn, ev); ev.push({ k: 'block', n: addBlock(s, f, v + D.FTUNE.gblk + cd.add), total: f.pBlock }); }
    else if (id === 'horn') {
      if (v === 4) { if (f.furyOk) { var hf = f.fury || 0; f.fury = Math.min(D.furyMax(s), hf + 2 + cd.add); ev.push({ k: 'furyup', n: f.fury - hf, total: D.furyDmg(s) }); } }
      else ev.push({ k: 'block', n: addBlock(s, f, 3 + cd.add), total: f.pBlock });
    }
    else if (id === 'forked') {
      if (odd) ev.push({ k: 'dmg', n: pierceFoe(f, v + 3 + cd.add), pierce: true });
      else { ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) }); weakFoe(f, 1, ev); }
    }
    else if (id === 'moon') {
      // v1.36.0: the Mage's one die hit; Shock +1 feeds Arc this turn.
      ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.moon + cd.add) });
      if (f.mana != null) { f.shock = (f.shock || 0) + 1; ev.push({ k: 'shock', n: f.shock }); }
    }
    else if (id === 'spikebash') { if (v === 4) ev.push({ k: 'dmg', n: hitFoe(f, 4 + cd.add + (f.thorns || 0)) }); else thornsEv(f, v + 1 + cd.add, ev); }
    else if (id === 'fieldkit') { if (odd) ev.push({ k: 'heal', n: heal(s, Math.max(0, Math.ceil(v / 2) + cd.add - cutAny(f))) }); else ev.push({ k: 'block', n: addBlock(s, f, v + 1 + cd.add), total: f.pBlock }); }
    else if (id === 'thorns') { var tb = addBlock(s, f, v); ev.push({ k: 'block', n: tb, total: f.pBlock }); ev.push({ k: 'dmg', n: hitFoe(f, v) }); }
    // ---- Guardian (v1.28.0) ----
    else if (id === 'tower') { var tw = addBlock(s, f, Math.max(1, v + (arms(s) ? D.ARMS_KEEP.tower : D.GTUNE.tower) + cd.add) + wb); ev.push({ k: 'block', n: tw, total: f.pBlock }); if (D.GTUNE.towerThorns && (arms(s) || v >= D.GTUNE.towerThornsAt)) thornsEv(f, D.GTUNE.towerThorns, ev); }   // v1.132.0 towerThornsAt: Thorns from a die this high or more   // v1.132.0 towerThornsAt: Thorns from a die this high or more
    else if (id === 'hide') {   // v1.36.0: odd, block it +1, Grudge +1
      ev.push({ k: 'block', n: addBlock(s, f, v + D.GTUNE.hide + cd.add), total: f.pBlock });
      if (f.grudge != null && !(f.mute > 0)) { var hg = addGrudge(s, f, 1); ev.push({ k: 'grudge', n: hg, total: f.grudge }); }
    }
    else if (id === 'spiked' || id === 'bramble') {
      // v1.30.1 Spiked Shield: block spikedBlock, Thorns the die + spiked (+ cd.add).
      // v1.56.0 Set Shield: a die of `brace` or less blocks braceBlk instead (no Thorns).
      var brc = id === 'spiked' && wo && W(s, 'brace') && v <= W(s, 'brace');
      // v1.132.0 (user: try): only the first Spiked Shield die a turn that gives Thorns gives them (its tree's Thorns too);
      // later ones give only their block. The Armsmaster's Spiked form keeps the old rule (D.ARMS_KEEP.spikedEvery).
      var spkLate = id === 'spiked' && !brc && D.SPIKED_ONCE && !(arms(s) && D.ARMS_KEEP.spikedEvery) && f.spkT === f.turn;
      f.spkLate = spkLate;
      ev.push({ k: 'block', n: addBlock(s, f, (brc ? W(s, 'braceBlk') : id === 'spiked' ? (arms(s) ? D.ARMS_KEEP.spikedBlock : spkLate ? D.GTUNE.spikedLate : D.GTUNE.spikedBlock) : v) + wb), total: f.pBlock });   // v1.137.0: a later Spiked die a turn blocks 1
      if (!brc && !spkLate) {
        if (id === 'spiked') f.spkT = f.turn;
        var tn = (id === 'spiked' ? v : 0) + (id === 'spiked' && arms(s) ? D.ARMS_KEEP.spiked : D.GTUNE[id]) + cd.add, t0 = f.thorns || 0;
        thornsEv(f, tn, ev);
        // v1.56.0 Thorn Store: Thorns past the cap become block (++: and Grudge).
        var tov = tn - ((f.thorns || 0) - t0);
        if (id === 'spiked' && wo && W(s, 'tstore') && tov > 0) {
          var tsb = Math.ceil(tov / 2); ev.push({ k: 'block', n: addBlock(s, f, tsb), total: f.pBlock, store: true });
          if (W(s, 'tstoreG') && f.grudge != null && !(f.mute > 0)) { var tg = addGrudge(s, f, tsb); if (tg) ev.push({ k: 'grudge', n: tg, total: f.grudge }); }
        }
      }
    }
    else if (id === 'taunt') {
      f.taunt = true; ev.push({ k: 'taunt' });
      thornsEv(f, D.GTUNE.taunt + cd.add, ev);
    }
    else if (id === 'mace') {
      // v1.32.0 tree: Keep Some (half stays), Heavy Head (1 more a 2 Grudge), Stun Blow (12+: foe Weak 2).
      var gm = grudgeUse(f), gk = W(s, 'keepHalf') ? Math.floor(gm / 2) : 0, mh = v + cd.add + gm + wa + (W(s, 'gX') ? Math.floor(gm / 2) : 0) + Math.floor(gm * ((arms(s) ? D.ARMS_KEEP.maceX : D.GTUNE.maceX) || 0));
      if (gm) { f.grudge = gk; ev.push({ k: 'grudge', n: gk - gm, total: gk }); }
      ev.push({ k: 'dmg', n: hitFoe(f, mh), grudge: gm });
      wolfDeal = mh;
      if (wo && W(s, 'weak12') && mh >= 10) weakFoe(f, W(s, 'weak12'), ev);
      // v1.56.0 Spite Mend (heal 1 a gheal Grudge spent), Grudge Guard (block 1 a gblk Grudge spent).
      if (wo && gm && W(s, 'gheal') && Math.floor(gm / W(s, 'gheal'))) ev.push({ k: 'heal', n: heal(s, Math.floor(gm / W(s, 'gheal'))) });
      if (wo && gm && W(s, 'gblk') && f.hp > 0) ev.push({ k: 'block', n: addBlock(s, f, Math.floor(gm / W(s, 'gblk'))), total: f.pBlock });
    }
    else if (id === 'bash') {
      // v1.28.0 tuning: half the block (round up) is used up by the shove (keeping it all won 85-91%).
      // v1.32.0 tree: Stack Up (block more), Firm Grip (a third used up), Hard Shove (wa).
      ev.push({ k: 'block', n: addBlock(s, f, v + (wo ? W(s, 'blk') : 0)), total: f.pBlock });
      var sb2 = f.pBlock, spd = D.GTUNE.shoveSpend - W(s, 'spend');   // Firm Grip: a smaller share used up
      if (spd) { f.pBlock = Math.floor(sb2 * (1 - spd)); ev.push({ k: 'block', n: f.pBlock - sb2, total: f.pBlock }); }
      var sv = sb2 + cd.add + wa + (sb2 >= 6 ? W(s, 'shove6') : 0) + (wo ? f.stack || 0 : 0);   // Hard Shove: a shove of 6+ deals more; v1.56.0 Shove Stack
      ev.push({ k: 'dmg', n: hitFoe(f, sv), bash: sb2 });
      // v1.56.0 Spike Shove: the block used up gives Thorns (1 a shoveT); Shove Stack: later shoves this fight deal more.
      if (wo && W(s, 'shoveT') && f.thorns != null && sb2 - f.pBlock >= W(s, 'shoveT')) thornsEv(f, Math.floor((sb2 - f.pBlock) / W(s, 'shoveT')), ev);
      if (wo && W(s, 'stack')) { var sk0 = f.stack || 0; f.stack = Math.min(D.STACK_MAX[upLv(s.gear[c])], sk0 + W(s, 'stack')); if (f.stack > sk0) ev.push({ k: 'stack', n: f.stack }); }
      wolfDeal = sv;
    }
    else if (id === 'hold') { f.hold = true; ev.push({ k: 'block', n: addBlock(s, f, D.GTUNE.hold), total: f.pBlock }); ev.push({ k: 'hold' }); }
    else if (id === 'spite') { var gh = Math.floor(grudgeUse(f) / D.GTUNE.even); ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add + gh), grudge: gh }); }
    else if (id === 'retaliate' || id === 'sstrike') {
      var gr = grudgeUse(f);
      if (gr) { f.grudge = 0; ev.push({ k: 'grudge', n: -gr, total: 0 }); }
      ev.push({ k: 'dmg', n: hitFoe(f, D.GTUNE[id === 'sstrike' ? 'sstrike' : 'hitback'] * gr), grudge: gr });
    }
    else if (id === 'unbreak') { f.unb = true; ev.push({ k: 'unbreak' }); }
    // ---- v1.58.0 Druid ----
    else if (cd.grove) {
      var gv = v;
      if (!f.ripeUsed && (D.wmod(s, 'ripe') || (W(s, 'firstX2') && !f.gdAll))) { gv = v * 2; f.ripeUsed = true; ev.push({ k: 'ripe', n: gv }); }   // Ripe Grove, Early Owl
      f.gdice = (f.gdice || 0) + 1; f.gdAll = (f.gdAll || 0) + 1;
      if (T(s, 'bud') && f.budT !== f.turn) { f.budT = f.turn; ev.push({ k: 'block', n: addBlock(s, f, Math.min(v, T(s, 'bud'))), total: f.pBlock, why: 'bud' }); }   // First Bud
      if (W(s, 'emberG')) arrowBurn(f, W(s, 'emberG'), ev);   // Ember Grove
      if (rst) { f.grove += gv; ev.push({ k: 'grove', n: gv, total: f.grove, need: D.groveNeed(s), rest: true }); }   // Den / Sky Grove: pips wait for it to open
      else addGrove(s, f, gv, ev);
    }
    else if (id === 'claw') ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) });
    else if (id === 'twig') ev.push({ k: 'block', n: addBlock(s, f, v + T(s, 'twig')), total: f.pBlock });
    else if (id === 'seed') addGrove(s, f, D.SEED_ADD, ev);
    else if (id === 'roottap') { ev.push({ k: 'dmg', n: hitFoe(f, v + 1 + cd.add) }); if (D.groveOpen(f)) addGrove(s, f, v, ev); }
    else if (id === 'stagram') ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add + (rst ? 2 : 0)) });
    else if (id === 'fernwrap') ev.push({ k: 'block', n: addBlock(s, f, v + 1 + cd.add + (rst ? 2 : 0)), total: f.pBlock });
    else if (id === 'denrest') { ev.push({ k: 'block', n: addBlock(s, f, v + 2 + cd.add), total: f.pBlock }); if (rst) { f.restTo--; ev.push({ k: 'groverest', left: D.restLeft(f) }); if (!D.resting(f)) groveOpened(s, f, ev); } }
    else if (id === 'seedpod') addGrove(s, f, duoA + v + 1 + cd.add, ev);
    else if (id === 'nettle') { ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) }); arrowBurn(f, rst ? 2 : 1, ev); }
    else if (id === 'greenmend') { f.grove -= D.MEND_PIPS; ev.push({ k: 'grove', n: -D.MEND_PIPS, total: f.grove, need: D.groveNeed(s) }); ev.push({ k: 'heal', n: heal(s, 3 + cd.add) }); }
    else if (id === 'thistle') weakFoe(f, 2 + cd.add, ev);
    // A card from a save before v1.77.0, held through its fight (D.beltFix): the item's effect.
    else if (CARDS[id].item) { var bf = f.bu; f.bu = {}; var sv = s.belt; s.belt = [{ id: id, up: !!cd.up }]; var ir = D.useItem(s, id); s.belt = sv; f.bu = bf; if (ir.ok) ev.push.apply(ev, ir.ev); }
    else if (id === 'hoofstorm') ev.push({ k: 'dmg', n: hitFoe(f, duoA + v + 2 + cd.add) });
    else if (id === 'shapestrike') { if (D.groveOpen(f)) addGrove(s, f, v + cd.add, ev); else ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) }); }
    else if (id === 'burlguard') { ev.push({ k: 'block', n: addBlock(s, f, v + 1 + cd.add), total: f.pBlock }); if (rst) f.burl = true; }
    // ---- Archer Weak cards (v1.37.0, issue #7) ----
    else if (id === 'snag') { ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.snagAdd) }); weakFoe(f, D.TUNE.snag + cd.add, ev); }
    else if (id === 'prey') ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.preyAdd + (f.fweak > 0 ? D.TUNE.prey : 0)) });
    else if (id === 'wear') { ev.push({ k: 'dmg', n: hitFoe(f, v + (f.fweak || 0) * D.TUNE.wear + cd.add) }); var wk0 = f.fweak || 0; f.fweak = Math.max(0, wk0 - D.TUNE.wearCut); ev.push({ k: 'trap', n: f.fweak, add: f.fweak - wk0 }); }
    else if (id === 'burr') { ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.burrAdd) }); weakFoe(f, 1, ev); f.pin = 1; ev.push({ k: 'pin' }); }
    if (wo) wtAfter(s, f, c, id, v, ev);
    if (nt) notchAfter(s, f, c, nt, ev, die, d, v0);   // v1.62.0
    // v1.58.0 Druid boost, after the card: the Wyvern's burn (attacks) and miss (blocks); then the boost is used.
    if (f.bst) {
      if (f.bst.burn && cd.types.indexOf('atk') >= 0 && f.hp > 0) arrowBurn(f, f.bst.burn, ev);
      if (f.bst.miss && cd.types.indexOf('def') >= 0) { if (f.bst.miss >= 1) f.evade = true; else f.halfE = true; ev.push({ k: 'evade', beast: true, half: f.bst.miss < 1 }); }
      f.bst = null;
    }
    if (cd.types.indexOf('atk') >= 0) mastery(s, f, ev, ev0, true);
    // v1.32.0 Wolf Tooth: the Fire Sword's burn + hits, the Grudge Mace and the Shove Shield count as a deal too.
    if (wolfDeal >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
    // An attack card with no hit of its own (the Fire Sword): the Fury lands as a hit.
    if (f.furyOn) ev.push({ k: 'dmg', n: hitFoe(f, 0) });
    f.cutA = f.cutB = f.cutD = 0; f.bcut = 0; f.lens = 0; f.gx = false;
    // v1.31.0 Spiked: a 6 on an attack card costs you 1.
    if (v === 6 && tr(f, 'spiked') && cd.types.indexOf('atk') >= 0) traitHurt(s, 1, 'spiked', ev);
    afterHits(s, f, ev);
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };
  // ---- v1.33.0: existing cards turned into split cards (SPLIT-REVIEW.md top 10). The die picks the line (D.splitLine). ----
  // Numbers: D.SPLIT (tools/dice-sim.js tunes them). A card with no lines plays the old way (the bot's old-card check).
  D.SPLIT_OLD = ['hammer', 'spear', 'bow', 'trap', 'focus', 'taunt', 'hold', 'spite', 'bramble'];   // v1.36.0: Mark is one line again
  D.SPLIT = { trapWeak: 1, trapCor: 1, trapTo: 0, trapRest: 1, trapTurns: 2, hammerWeak: 2, spearBlock: 2, bowWeak: 1, focusAura: 1, holdHi: 5, holdKeepHi: 3, spiteHi: 2, spiteGrudge: 2 };
  function splitFx(s, f, c, cd, v, ev) {
    var id = cd.id, one = D.splitLine(id, v) === 0, X = D.SPLIT;
    if (id === 'hammer') { if (one) ev.push({ k: 'dmg', n: hitFoe(f, v + 3) }); else { ev.push({ k: 'dmg', n: hitFoe(f, 6) }); weakFoe(f, X.hammerWeak, ev); } }
    else if (id === 'spear' || id === 'bow') {
      if (one) ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) });
      else if (id === 'spear') ev.push({ k: 'block', n: addBlock(s, f, X.spearBlock + (cd.add ? 2 : 0)), total: f.pBlock });
      else weakFoe(f, X.bowWeak + (cd.add ? 1 : 0), ev);
    }
    else if (id === 'trap') {
      var tp = (one ? 2 : X.trapWeak) + T(s, 'trap');
      if (tp > 0) weakFoe(f, tp, ev);
      // trapCor: the Corrode it gives (trapTo: only up to this much, so it does not stack up a fight).
      // The 2 line's Corrode lasts X.trapTurns of your turns (f.tcor), then it goes (a whole fight of it was far too strong).
      if (!one) {
        var tc = f.corrode || 0; f.corrode = Math.max(tc, Math.min(corCap(f), X.trapTo || 99, tc + X.trapCor)); ev.push({ k: 'corrode', n: f.corrode - tc, total: f.corrode });
        if (X.trapTurns && f.corrode > tc) f.tcor = { n: (f.tcor ? f.tcor.n : 0) + f.corrode - tc, until: f.turn + X.trapTurns };
        f.cd[c] = (f.cd[c] || f.turn) + X.trapRest;
      }
    }
    else if (id === 'focus') {
      var fg = v + (one ? cd.sp : cd.sp - 1);
      ev.push({ k: 'mana', n: addMana(f, fg), got: fg, total: f.mana });
      if (!one && f.aura != null) ev.push({ k: 'aura', n: addAura(s, f, X.focusAura), total: f.aura });
    }
    else if (id === 'taunt') {
      f.taunt = true; ev.push({ k: 'taunt' });
      if (one || f.grudge == null) thornsEv(f, D.GTUNE.taunt + cd.add, ev);
      else if (!(f.mute > 0)) { var ga = addGrudge(s, f, 1 + cd.add); ev.push({ k: 'grudge', n: ga, total: f.grudge }); }
    }
    else if (id === 'hold') {
      f.hold = true; f.holdCap = one ? D.GTUNE.holdMax : X.holdKeepHi;
      ev.push({ k: 'block', n: addBlock(s, f, one ? D.GTUNE.hold : X.holdHi), total: f.pBlock }); ev.push({ k: 'hold', n: f.holdCap });
    }
    else if (id === 'spite') {
      if (one) { var gh = Math.floor(grudgeUse(f) / D.GTUNE.even); ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add + gh), grudge: gh }); }
      else {
        ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add + X.spiteHi) });
        if (f.grudge != null && !(f.mute > 0)) { var gs = addGrudge(s, f, X.spiteGrudge); ev.push({ k: 'grudge', n: gs, total: f.grudge }); }
      }
    }
    else if (id === 'bramble') {
      // v1.36.0: the 5-6 line: block it (+: +1), no Thorns, but your Thorns stop fading this fight (f.tkeep).
      // Bot check: 'Thorns +1, no block' (and block 2-5) lost 8-15 points; block it is within 2 of v1.35.0.
      ev.push({ k: 'block', n: addBlock(s, f, v + (one ? 0 : cd.add)), total: f.pBlock });
      if (one) thornsEv(f, D.GTUNE.bramble + cd.add, ev);
      if (!one) { f.tkeep = true; ev.push({ k: 'tkeep' }); }
    }
  }
  // v1.33.0 Cornered (pact): at half health or less your hits deal P corner more, above it 1 less (f.glass: with Glass Heart).
  function cornered(s, f) { if (P(s, 'corner')) f.glass = P(s, 'hit') + (G(s, 'edge') ? 1 : 0) + (s.hp * 2 <= s.maxHp ? P(s, 'corner') : -(P(s, 'cornerDown') || 1)); }
  // v1.37.0 (issue #7): foe Weak stacks in turns (it was: the longer of the two), D.WEAK_MAX at most. Every source adds
  // to it (Trap, the bows and their trees, Sap, Forked Arrow...). Event n: the Weak now; add: what this gave.
  function addWeak(f, n) { var a = Math.max(0, Math.min(n, D.WEAK_MAX - (f.fweak || 0))); f.fweak = (f.fweak || 0) + a; return a; }
  function weakFoe(f, n, ev) { var a = addWeak(f, n); ev.push({ k: 'trap', n: f.fweak, add: a }); }
  // v1.31.0 traits after your card or spell: Nettle Skin (the first a turn costs 1), Rage, Call Help, Two Phase.
  function mirrorSkin(s, f, ev) { if (tr(f, 'mskin') && f.mskin !== f.turn) { f.mskin = f.turn; traitHurt(s, 1, 'mskin', ev); } }
  function afterHits(s, f, ev, ev0) {
    scornOf(s, f, ev, ev0);   // v1.93.0 Scorn
    if (f.raged) { ev.push({ k: 'trait', id: 'rage', n: f.raged }); f.raged = 0; }
    halfway(s, f, ev);
  }

  // ---- v1.32.0 weapon trees (dice-meta.js M.WT): what the run's weapon gets on a use ----
  // The damage the tree adds to this use (f.uses[c] counts it already): Low Cut / Iron Cap (add), Keen Edge / Heavy
  // Bolt (a 6), Finisher / Last Bolt (a foe at half health or less), Quick Hands (later swings deal less, Even Pace
  // undoes it), Rising Shots (each shot before it this turn), Calm Shot / Steady Aim (an aimed die).
  function wtAdd(s, f, c, v, die) {
    var u = f.uses[c] || 1, base = cardOf(s.gear[c]).per;   // less: only the uses past the card's own a turn
    // at / atAdd: a die of `at` or more deals atAdd more (Rising Shots).
    return W(s, 'add') + (v === 6 ? W(s, 'six') : 0) + (W(s, 'at') && v >= W(s, 'at') ? W(s, 'atAdd') : 0) + (f.hp * 2 <= f.max ? W(s, 'low') : 0) - (u > base ? W(s, 'less') : 0) +
      (u - 1) * W(s, 'ramp') + (die.aim ? W(s, 'aim') : 0) - (u === 2 ? W(s, 'swing2') : 0);   // v1.56.0 Swing Again: the 2nd die a turn
  }
  // After the weapon's own effect: block (blk; blk1 on the 1st use a turn), foe Weak (weak, Pin Shot, Weakening Acid),
  // Corrode (cor; Barbs on a 1 or 2), Fury (Blood Up), Thorns, Sidestep (a 4: a chance to Duck), Fortress / Held Wall
  // (the block left stays, like Hold Fast), an extra hit (Flame Lick, Shield Edge; Grudge Wall / Grudge Shove: half the Grudge).
  // The block cards (Long Sword, Tower, Spiked, Shove) add blk to their own block; the Acid Bow its own Corrode.
  // it_84c2660a: a chance roll in a fight (0 to 1), seeded by the run code, the floor, the room and the fight's own count.
  function wRoll(s, f) { f.wr = (f.wr || 0) + 1; return stream(mix(s.seed, 27, s.floor, s.at, f.wr))(); }
  D._wRoll = wRoll;   // tests
  function wtAfter(s, f, c, id, v, ev) {
    var first = (f.uses[c] || 0) === 1, more = id === 'longbow' && f.lb[c] && f.lb[c].k > 1, b = 0;
    if (id !== 'long' && id !== 'tower' && id !== 'spiked' && id !== 'bash') b += W(s, 'blk');
    if (first && !(W(s, 'blk1Lo') && v > W(s, 'blk1Lo'))) b += W(s, 'blk1');   // v1.67.0 Hit and Run: a 1 or 2 only (blk1Lo)
    if (b) ev.push({ k: 'block', n: addBlock(s, f, b), total: f.pBlock });
    var wk = W(s, 'weak') + (first && v >= (W(s, 'pinAt') || 4) ? W(s, 'pin') : 0) + (f.corrode >= (W(s, 'weakCAt') || 3) ? W(s, 'weakC') : 0);   // Pin Shot: a 4 or more
    if (wk) weakFoe(f, wk, ev);
    var cr = (more || id === 'acid' ? 0 : W(s, 'cor')) + (W(s, 'cor12') && v <= W(s, 'cor12') ? 1 : 0);   // cor12: a die this low or lower
    // corTo: the most Corrode this tree adds up to (Deep Cuts, Bleeding Arrow, Barbed Bolt: 3).
    if (cr) { var was = f.corrode || 0; f.corrode = Math.max(was, Math.min(corCap(f), W(s, 'corTo') || 99, was + cr)); ev.push({ k: 'corrode', n: f.corrode - was, total: f.corrode }); }
    if (W(s, 'fury') && f.furyOk) { var fw = f.fury || 0; f.fury = Math.min(D.furyMax(s), fw + W(s, 'fury')); if (f.fury > fw) ev.push({ k: 'furyup', n: f.fury - fw, total: D.furyDmg(s) }); }
    if (W(s, 'thorns') && f.thorns != null && !(id === 'spiked' && f.spkLate)) thornsEv(f, W(s, 'thorns'), ev);   // v1.132.0: not on a later Spiked die
    // it_84c2660a (the user's numbers) Sidestep: each 4 shot has duck4 % to Duck one hit of the next move. Barbs: each 1-2
    // shot has barbs % to give the foe Corrode +1 (stacks, up to its cap). Each roll is its own, on the run's seed (wRoll).
    if (W(s, 'duck4') && v === 4 && wRoll(s, f) < W(s, 'duck4') / 100 && !f.evade) { f.evade = true; ev.push({ k: 'evade', side: true }); }
    if (W(s, 'barbs') && v <= 2 && wRoll(s, f) < W(s, 'barbs') / 100) { var bw0 = f.corrode || 0; f.corrode = Math.min(corCap(f), bw0 + 1); if (f.corrode > bw0) ev.push({ k: 'corrode', n: 1, total: f.corrode, barbs: true }); }
    if (W(s, 'keep') && f.thorns != null) { f.hold = true; ev.push({ k: 'hold' }); }
    // ghalf: quarters of your Grudge (2: half, 1: a quarter), round down.
    var xh = W(s, 'hit') + (W(s, 'ghalf') ? Math.floor(grudgeUse(f) * W(s, 'ghalf') / 4) : 0);
    if (xh && f.hp > 0) ev.push({ k: 'dmg', n: hitFoe(f, xh) });
  }

  // ---- spells (v1.26.0, the Mage; v1.30.0 rework): tap a spell card to cast it; it costs mana and takes no die ----
  // What spell c costs now: the card's cost; the Storm Well: Jolt and Arc 1 less; Spell Ink 1 less on the first
  // spell of the fight. Never below 0. Overload and Fireball: all your mana. Recast: half the mana your last spell
  // cost (round down; +: 1 less).
  D.spellCost = function (s, c) {
    var f = s.fight, cd = cardOf(s.gear[c]), n = cd.cost;
    if (!cd.spell) return 0;
    if (cd.all) return f ? f.mana : 0;
    if (cd.half) n = f && f.last ? Math.floor((f.last.cost || 0) / 2) - (cd.lv ? 1 : 0) : 0;
    if (cd.bolt && wellLv(s, 'storm') >= 0 && !(s.gear[0].dn && cd.id === 'arc')) n--;   // v1.33.0 Storm Well-: Jolt only
    if (!cd.all) n -= P(s, 'spellCut');   // v1.33.0 Lean Spells
    if (has(s, 'ink') && f && !f.inked) n--;
    // v1.32.0 trees: a well tree's cheaper spell (Frost Bark, Storm Oak, Quick Jolt, Ember Coat, Cheap Ward);
    // Clear Mind (the first spell of a fight), First Word (the first spell of a turn).
    if (!cd.half && D.SPELL_CUT[cd.id]) n -= W(s, D.SPELL_CUT[cd.id]);
    if (f && !f.inked) n -= T(s, 'ink');
    if (f && T(s, 'turnInk') && f.tInk !== f.turn) n -= T(s, 'turnInk');
    return Math.max(0, n);
  };
  D.SPELL_CUT = { lance: 'lanceCost', arc: 'arcCost', spark: 'joltCost', flame: 'coatCost', ward: 'wardCost' };
  // Fireball: the mana it needs (full mana; the Fire Well + 13, ++ 11). v1.32.0 Quick Fireball: 2 less.
  D.fireNeed = function (s) {
    var lv = wellLv(s, 'firestaff'), full = D.manaMax(s.fight);
    return Math.max(1, full - W(s, 'fbNeed'));   // v1.56.0: no Fire Well + / ++ Fireball at 13 / 11 (its paths); lv kept for the '-'
    void lv;
  };
  // The small box on a spell now (v1.30.0): '3 mana', 'all mana', 'full mana' (Fireball), 'half' (Recast before a spell).
  D.costBox = function (s, c) {
    var cd = cardOf(s.gear[c]), f = s.fight;
    if (cd.full) return D.fireNeed(s) >= D.manaMax(f) ? 'full mana' : D.fireNeed(s) + '+ mana';
    if (cd.all) return 'all mana';
    if (cd.half && !(f && f.last)) return 'half';
    return D.spellCost(s, c) + ' mana';
  };
  // Blood Price (the Storm Well's curse): 1 health a cast, but not on a turn the well took a 4
  // (Storm Well+) or a 3+ (Storm Well++). v1.30.0 tuning: D.BLOOD_MAX a turn at most (f.blood: paid this turn).
  D.BLOOD_MAX = 3;
  D.bloodCost = function (s) {
    var f = s.fight, sl = wellLv(s, 'storm');
    if (!has(s, 'blood')) return 0;
    if (f && sl >= 1 && W(s, 'bloodFree') && f.wellTop >= W(s, 'bloodFree')) return 0;   // v1.56.0 Blood Static++ (was the + / ++: a 4 / a 3+)
    if (f && (f.blood || 0) >= D.BLOOD_MAX - W(s, 'bloodMax')) return 0;   // v1.32.0 Thick Blood
    return 1;
  };
  // The card a cast acts as: Recast acts as your last spell.
  function castCard(s, c) {
    var cd = cardOf(s.gear[c], s), f = s.fight;
    return cd.half && f && f.last ? cardOf(f.last.g, s) : cd;
  }
  // '' or why spell c cannot be cast now.
  D.cantCast = function (s, c) {
    var f = s.fight, g = s.gear[c];
    if (!f || s.phase !== 'fight' || !g) return 'Only in a fight.';
    var cd = cardOf(g, s);   // v1.32.0: s for Coat of Flames (casts a turn)
    if (!cd.spell) return cd.name + ' is not a spell.';
    if (f.frozen === c) return cd.name + ' is frozen this turn.';
    if ((f.uses[c] || 0) >= cd.per) return cd.name + (cd.per === 1 ? ' is cast this turn already.' : ': ' + cd.per + ' casts a turn at most.');
    if (cd.half && !f.last) return cd.name + ': no spell cast yet this fight.';
    // v1.30.0 Recast counts as a cast of your last spell: its own limit holds.
    var as = castCard(s, c), lc = cd.half ? f.last.c : c;
    if (cd.half && (f.uses[lc] || 0) >= as.per) return cd.name + ': ' + as.name + (as.per === 1 ? ' is cast this turn already.' : ' is cast ' + as.per + ' times this turn already.');
    if (as.all && f.allT === f.turn) return cd.name + ': one all-mana spell a turn (Fireball or Overload).';
    var n = D.spellCost(s, c);
    if (cd.full && f.mana < D.fireNeed(s)) return cd.name + ' needs ' + (D.fireNeed(s) >= D.manaMax(f) ? 'full mana (' + D.fireNeed(s) + ')' : D.fireNeed(s) + ' mana') + '. You have ' + f.mana + '.';
    if (cd.all && f.mana < 1) return cd.name + ' needs mana. You have none.';
    if (f.mana < n) return cd.name + ' needs ' + n + ' mana. You have ' + f.mana + '.';
    if (as.id === 'shatter' && !(f.chill > 0)) return cd.name + ' needs Chill on the foe.';
    if (as.id === 'mirror' && f.mirror) return 'Mirror is up already (1 at a time).';
    if (as.id === 'mirror' && D.MIRROR_REST && f.mirT != null && f.turn - f.mirT <= D.MIRROR_REST) return 'Mirror rests ' + (D.MIRROR_REST - (f.turn - f.mirT) + 1) + ' more turn' + (D.MIRROR_REST - (f.turn - f.mirT) ? 's' : '') + ' after sending a hit back.';   // v1.67.0
   // v1.33.0: a 2nd cast wasted mana
    if (D.bloodCost(s) && s.hp <= 1) return 'Blood Price: a cast would take your last health.';
    return notchStop(s, f, c, cd, null);   // v1.62.0
  };
  // Cast spell c. Returns { ok, msg, ev } like D.place, and may end the fight.
  D.cast = function (s, c) {
    var why = D.cantCast(s, c);
    if (why) return { ok: false, msg: why };
    var f = s.fight, cd = cardOf(s.gear[c]), ev = [], n = D.spellCost(s, c), bc = D.bloodCost(s);
    f.uses[c] = (f.uses[c] || 0) + 1;
    f.mana -= n;
    f.inked = true; f.tInk = f.turn;
    f.casts = (f.casts || 0) + 1;
    if (f.tcT !== f.turn) { f.tcT = f.turn; f.tcN = 0; }   // v1.38.0: spells this turn (Lean Spells' challenge)
    f.tcN++;
    if (s.ach && f.tcN > (s.ach.spells || 0)) s.ach.spells = f.tcN;
    ev.push({ k: 'cast', name: cd.name, cost: n, total: f.mana });
    mirrorSkin(s, f, ev);
    cornered(s, f);
    if (bc) {
      ouch(s, Math.min(bc, s.hp - 1)); s.hp = Math.max(1, s.hp - bc); f.blood = (f.blood || 0) + bc; ev.push({ k: 'blood', n: bc });
      if (W(s, 'bloodAura')) ev.push({ k: 'aura', n: addAura(s, f, bc * W(s, 'bloodAura')), total: f.aura });   // v1.32.0 Blood Rite
      if (W(s, 'bloodMana')) addMana(f, bc * W(s, 'bloodMana'));   // v1.32.0 Blood Mana
      if (W(s, 'bloodHit')) ev.push({ k: 'dmg', n: hitFoe(f, bc * W(s, 'bloodHit')) });   // v1.32.0 Blood Debt
      if (W(s, 'bpHit') && f.bsT !== f.turn && f.hp > 0) { f.bsT = f.turn; ev.push({ k: 'dmg', n: pierceFoe(f, W(s, 'bpHit')), blood: true }); }   // v1.56.0 Blood Static: the 1st Blood Price a turn hits (through guard)
    }
    // v1.62.0 the spell's own notch (Recast: Recast's, not the last spell's).
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null;
    if (nt) { if (nt.deep) f.cutA = -nt.deep; notchPre(f, nt); }
    if (cd.half) {
      var last = f.last, lc = cardOf(last.g);
      f.uses[last.c] = (f.uses[last.c] || 0) + 1;   // counts toward the spell's own casts a turn
      ev.push({ k: 'echo', name: lc.name });
      if (lc.all) f.allT = f.turn;
      var eh = ev.length; spellFx(s, f, lc, last.n, ev); mastery(s, f, ev, eh);
    } else {
      var all = cd.all ? n : 0;
      f.last = { g: { id: cd.id, up: s.gear[c].up }, n: all, cost: n, c: c };
      if (cd.all) f.allT = f.turn;
      var es = ev.length; spellFx(s, f, cd, all, ev); mastery(s, f, ev, es);
      // v1.56.0 Echo Jolt: the 1st Jolt each turn strikes again for half (round up), no Shock.
      if (cd.id === 'spark' && W(s, 'echo') && f.echoT !== f.turn && f.hp > 0) { f.echoT = f.turn; ev.push({ k: 'dmg', n: hitFoe(f, (W(s, 'echoUp') ? Math.ceil : Math.floor)((cd.sp + W(s, 'joltAdd')) / 2) + W(s, 'echoAdd')), echo: true }); }
    }
    if (nt) {
      notchAfter(s, f, c, nt, ev, null, -1, 0);
      if (f.furyOn) ev.push({ k: 'dmg', n: hitFoe(f, 0) });   // a spell with no hit of its own (Fire Coat): the notch's damage lands as a hit
      f.cutA = 0; f.gx = false;
    }
    // v1.87.0 the Volley task: spell hits this turn (each 'dmg': an Arc that hits twice is 2).
    if (f.shT !== f.turn) { f.shT = f.turn; f.shN = 0; }
    ev.forEach(function (e) { if (e.k === 'dmg') f.shN += e.hits || 1; });
    if (s.cls === 'mage' && L(s) >= 3 && f.shN >= D.SIG_TASK.spellHits) sigDone(s, 'p-volley');
    afterHits(s, f, ev);
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };
  // What a spell does (cd: its card; all: the mana an Overload or Fireball spent).
  function spellFx(s, f, cd, all, ev) {
    var id = cd.id, sp = cd.sp;
    if (id === 'spark') { f.shock = (f.shock || 0) + 1; ev.push({ k: 'shock', n: f.shock }); ev.push({ k: 'dmg', n: hitFoe(f, sp + W(s, 'joltAdd')) }); }   // v1.32.0 Live Wire
    else if (id === 'arc') {
      // Shock +1, then two hits of your Shock (Arc+: +1 each). 1, 2, 3 Arcs in a turn: 2, 6, 12 in all.
      f.shock = (f.shock || 0) + 1; ev.push({ k: 'shock', n: f.shock });
      var ah = f.shock + (cd.lv ? 1 : 0), a1 = hitFoe(f, ah), a2 = hitFoe(f, ah), a3 = W(s, 'arcHits') && f.shock >= D.CHAIN_AT ? hitFoe(f, ah) : 0;   // v1.32.0 Chain Arc: from Shock D.CHAIN_AT
      ev.push({ k: 'dmg', n: a1 + a2 + a3, hits: a3 ? 3 : 2 });
    }
    else if (id === 'lance') {
      // v1.32.0 tree: Sharp Frost (1 more a Chill), Deep Frost (Chill +2), Static Lance (Shock +1).
      ev.push({ k: 'dmg', n: hitFoe(f, sp + W(s, 'lancePer') * (f.chill || 0)) }); ev.push({ k: 'chill', n: addChill(s, f, 1 + W(s, 'lanceChill')), total: f.chill });
      if (W(s, 'lanceShock')) { f.shock = (f.shock || 0) + W(s, 'lanceShock'); ev.push({ k: 'shock', n: f.shock }); }
    }
    else if (id === 'chill') ev.push({ k: 'chill', n: addChill(s, f, 1 + W(s, 'handChill')), total: f.chill });   // v1.32.0 Cold Grip
    else if (id === 'shatter') {
      var k = f.chill || 0;
      ev.push({ k: 'dmg', n: hitFoe(f, sp * k), chill: k });
      f.chill = 0;   // v1.56.0: the Rune Well++ 1 Chill left is gone (its paths)
      ev.push({ k: 'shatter', n: k, total: f.chill });
    }
    else if (id === 'fireball') { ev.push({ k: 'dmg', n: hitFoe(f, sp + W(s, 'fbAdd')) }); arrowBurn(f, D.FIREBALL_BURN, ev); }   // v1.32.0 Big Fireball
    else if (id === 'flame') {
      // Fire Coat: Aura; the foe burns now (then burn drops 1); burn +1 a cast this turn if the foe attacks (endTurn).
      ev.push({ k: 'aura', n: addAura(s, f, Math.max(0, sp + W(s, 'coatAura') - (f.clumsy > 0 ? 1 : 0))), total: f.aura });   // v1.32.0 Thick Coat
      if (f.burn > 0) {
        var bt = Math.min(f.burn, f.hp);
        foeTake(f, bt); if (!W(s, 'noFade')) f.burn = Math.max(0, f.burn - D.BURN_FADE); f.torchB = Math.min(f.torchB || 0, f.burn);   // v1.32.0 Undying Flame
        ev.push({ k: 'burned', n: bt, left: f.burn, now: true });
      }
      f.flame = (f.flame || 0) + 1;
      ev.push({ k: 'flame', n: f.flame * D.flameBurn(s) });
    }
    else if (id === 'siphon') { ev.push({ k: 'dmg', n: hitFoe(f, sp[0]) }); ev.push({ k: 'heal', n: heal(s, sp[1]) }); }
    else if (id === 'overload') ev.push({ k: 'dmg', n: hitFoe(f, Math.floor(all * 1.5) + sp) });
    else if (id === 'ward') {
      ev.push({ k: 'aura', n: addAura(s, f, Math.max(0, sp + W(s, 'wardAdd') - (f.clumsy > 0 ? 1 : 0))), total: f.aura });   // v1.32.0 Rune Ward
      if (W(s, 'wardChill')) ev.push({ k: 'chill', n: addChill(s, f, W(s, 'wardChill')), total: f.chill });   // v1.32.0 Frost Skin
    }
    else if (id === 'hex') { addWeak(f, sp); ev.push({ k: 'sap', n: f.fweak }); }   // v1.56.0: no Rune Well+ Sap +1 (its paths)
    else if (id === 'mirror') { f.mirror = true; ev.push({ k: 'mirror' }); }
  }
  // Fire Coat: the burn each cast this turn adds if the foe attacks (the Fire Well: 1 more).
  D.flameBurn = function (s) { return 1 + (wellLv(s, 'firestaff') >= 0 ? 1 : 0) + W(s, 'coatBurn'); };   // v1.32.0 Hot Coat
  // What spell c would do now, in short words ('Deal 10, burn +5'), or ''.
  D.castPreview = function (s, c) {
    if (D.cantCast(s, c)) return '';
    var t = JSON.parse(JSON.stringify(s)), weak = D.weakCut(t.fight.weak);
    t.fight.block = 0;
    var r = D.cast(t, c), dmg = 0, out = [];
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') dmg += e.n;
      else if (e.k === 'burned') dmg += e.n;
      else if (e.k === 'aura') out.push('+' + e.n + ' Aura');
      else if (e.k === 'burn') out.push('burn +' + e.n);
      else if (e.k === 'heal') out.push('heal ' + e.n);
      else if (e.k === 'sap') out.push('foe Dazed ' + e.n + D.foeWeakSay);
      else if (e.k === 'chill') out.push('Chill ' + e.total);
      else if (e.k === 'shock') out.push('Shock ' + e.n);
      else if (e.k === 'flame') out.push('if it attacks: burn +' + e.n);
      else if (e.k === 'mirror') out.push('the next hit goes back');
      else if (e.k === 'blood') out.push('\u22121 health');
    });
    notchWords(r.ev, out);   // v1.62.0
    if (dmg || r.ev.some(function (e) { return e.k === 'dmg'; })) out.unshift('Deal ' + dmg + (weak ? ' (Weak \u2212' + weak + ')' : ''));
    return out.join(', ');
  };

  // v1.62.0 a notch's own words in a preview: Fever Edge's health, Again's die, Lead Hilt's next turn, Glass Bite breaking.
  function notchWords(ev, out) {
    ev.forEach(function (e) {
      if (e.k === 'nhurt' && e.n) out.push('\u2212' + e.n + ' health');
      else if (e.k === 'again') out.push('the ' + e.n + ' comes back');
      else if (e.k === 'grip') out.push('1 fewer die next turn');
      else if (e.k === 'broke') out.push('then it breaks');
    });
  }
  // The Archer's bows (v1.23.0). Oiled Edge +1 a shot, Wolf Tooth heals 1 on a 6+ shot.
  // Base damage added to every shot of a bow (tools/dice-sim.js tunes it).
  D.BOW_PLUS = { short: -2, longbow: -1, cross: -1, acid: -1 };   // it_e5eda82b longbow 0 -> -1 (full L3 91 -> 86.5, 200 codes)   // v1.132.0 short -2 (ruling it_337dc434); acid -1: an odd die deals half, round down   // v1.25.0: Short Bow back to 0 (v1.23.1 had +1)
  // v1.24.0 Long Bow: what each die after the first adds to the shot [Long Bow, Long Bow+].
  D.LB_MORE = [1, 2];
  // v1.56.0: what each more die adds to a Long Bow shot, in words ('1', 'half of it', 'half of it +1').
  D.lbMoreText = function (s, c) {
    var add = W(s, 'more');
    return W(s, 'moreHalf') && D.locked(s, c) ? 'half of it' + (add ? ' +' + add : '') : String(D.LB_MORE[0] + (D.locked(s, c) ? add : 0));
  };
  // v1.166.0 (UI only, F8 in offline-apps-design/pip-ux): the extras the next shot of bow card c gets, by name, read from
  // the same rules D.place / bowShot use (it changes nothing). v: the die (omit: the parts that do not depend on it).
  // Returns null for a card that is not a bow, a Long Bow's 2nd+ die (one shot), the Armsmaster, or a Spill Shot bounce.
  // { die, plus, parts: [[name, n, once]], add, n }: n = die + plus + add (before the foe's Guard, Weak, Corrode, Mark).
  // tests/logic-dicebowpv.test.js checks n against the damage D.place deals.
  D.bowParts = function (s, c, v) {
    var f = s.fight, g = s.gear && s.gear[c]; if (!f || !g) return null;
    var cd = cardOf(g), id = cd.id; if (!isBow(id) || arms(s) || (id === 'longbow' && f.lb[c] != null)) return null;
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null, die = v;
    if (v != null && nt && nt.lift && v < nt.lift) v = nt.lift;
    var wo = !!(wOn(s) && D.locked(s, c)), parts = [], put = function (name, n, once) { if (n) parts.push([name, n, !!once]); };
    if (v != null && id === 'short' && wo && W(s, 'bounce') && v >= W(s, 'bounce')) return null;
    put('Oiled Edge', has(s, 'edge') ? 1 : 0);
    if (wo) {   // wtAdd with this card's next use counted (D.place adds the use first); die-only parts when v is known
      var u0 = f.uses[c]; f.uses[c] = (u0 || 0) + 1;
      var wa = W(s, 'add') + (f.hp * 2 <= f.max ? W(s, 'low') : 0) - ((f.uses[c] || 1) > cd.per ? W(s, 'less') : 0) + (f.uses[c] - 1) * W(s, 'ramp') - (f.uses[c] === 2 ? W(s, 'swing2') : 0);
      if (v != null) wa += (v === 6 ? W(s, 'six') : 0) + (W(s, 'at') && v >= W(s, 'at') ? W(s, 'atAdd') : 0);
      if (u0 == null) delete f.uses[c]; else f.uses[c] = u0;
      put('Tree', wa);
    }
    put('Fury', f.fury > 0 && !(f.mute > 0) && cd.types.indexOf('atk') >= 0 ? D.furyDmg(s) : 0, true);
    put('Opening Shot', T(s, 'first') && !f.shot1 ? T(s, 'first') : 0, true);
    put('Nock', f.nock && f.nock.until >= f.turn ? f.nock.n + (wo && id === 'longbow' ? W(s, 'nock') : 0) : 0, true);
    if (nt && nt.deep) put('Deep', nt.deep);
    if (v != null && id === 'short' && v === 5) put('Light Draw', -W(s, 'five'));
    if (v != null && id === 'longbow' && wo) put('Quick Draw', W(s, 'single'));
    var plus = (D.BOW_PLUS[id] || 0) + cd.add, add = parts.reduce(function (a, p) { return a + p[1]; }, 0);
    var base = v == null ? null : id === 'acid' ? (cd.low ? Math.floor(v / 2) : Math.ceil(v / 2)) : v;   // the Acid Bow: half the die
    var raw = base == null ? null : base + plus + add, lo = id === 'short' ? 1 : 0;   // it_f091cdc6: the Short Bow's own number is 1 at least
    return { die: die, v: base, acid: id === 'acid', plus: plus, parts: parts, add: add, n: raw == null ? null : Math.max(lo, raw), floor: raw != null && lo && raw < lo };
  };
  // '3 \u22122 +2 Opening Shot +2 Nock' (no die: '\u22122 +2 Opening Shot +2 Nock'; the Acid Bow: 'half 3 ...').
  D.bowSum = function (bp, names) {
    var sg = function (n) { return (n < 0 ? '\u2212' : '+') + Math.abs(n); };
    return [bp.v == null ? '' : (bp.acid ? 'half ' : '') + bp.v].concat(bp.plus ? [sg(bp.plus)] : [], bp.parts.map(function (p) { return sg(p[1]) + (names === false ? '' : ' ' + p[0]); })).filter(Boolean).join(' ') + (bp.floor ? ', at least 1' : '');
  };
  function bowShot(s, f, c, cd, v, edge, ev, wo, d) {
    var id = cd.id, n, pin = wo && W(s, 'pierce');   // v1.32.0 Through Shot, Eat Through: through the foe's guard
    // v1.32.0 Opening Shot (Archer tree): the first bow shot of a fight (a Long Bow's first die) deals more.
    if (T(s, 'first') && !f.shot1 && !(id === 'longbow' && f.lb[c] != null)) edge += T(s, 'first');
    f.shot1 = true;
    // Nock: the next shot (this turn or next) deals more; the Long Bow's 2nd die keeps the same shot's bonus.
    if (!(id === 'longbow' && f.lb[c] != null) && f.nock && f.nock.until >= f.turn) { f.nockOn = f.nock.n + (wo && id === 'longbow' ? W(s, 'nock') : 0); f.nock = null; ev.push({ k: 'nocked', n: f.nockOn }); }   // v1.32.0 Ready Nock
    else if (!(id === 'longbow' && f.lb[c] != null)) f.nockOn = 0;
    edge += (f.nockOn || 0) + ((arms(s) ? D.ARMS_KEEP[id] : D.BOW_PLUS[id]) || 0) + cd.add;   // cd.add: a bow's ++ (v1.25.0)
    if (id === 'short' && wo && W(s, 'bounce') && v >= W(s, 'bounce')) {
      // v1.56.0 Spill Shot: a high die bounces, two hits of half (round up); the 1st takes the shot's extras.
      var bh = (W(s, 'bounceUp') ? Math.ceil(v / 2) : Math.floor(v / 2)) + W(s, 'bounceAdd'), b1 = hitFoe(f, Math.max(1, bh + edge)), b2 = hitFoe(f, bh);   // it_84c2660a: the 1st hit 1 at least, as a shot
      n = bh * 2 + edge; ev.push({ k: 'dmg', n: b1 + b2, hits: 2, bounce: true });
    }
    else if (id === 'short') { n = Math.max(1, v + edge - (v === 5 ? W(s, 'five') : 0)); ev.push({ k: 'dmg', n: hitFoe(f, n) }); }   // v1.32.0 Light Draw: a 5 deals `five` less; it_f091cdc6: the bow's own number is 1 at least (Weak, guard and the foe cut after)
    else if (id === 'cross') {
      n = v + edge; ev.push({ k: 'dmg', n: pierceFoe(f, n), pierce: true });
      // v1.56.0 Spare Bolt: a 6 gives a new die (once a turn). Nick Bolt: Bleed on the foe (it takes it each attack).
      if (wo && W(s, 'reload') && v === 6 && f.rlT !== f.turn && f.hp > 0) { var rs = dieSides(s, f.dice[d]), rn = Math.min(rs, W(s, 'reload')); f.rlT = f.turn; f.dice.push(mkDie(rn, rs, s, { from: d })); ev.push({ k: 'reload', n: rn }); }
      if (wo && W(s, 'bleed') && f.hp > 0) { var bw = f.bleed || 0; f.bleed = Math.min(W(s, 'bleedMax'), bw + W(s, 'bleed')); if (f.bleed > bw) ev.push({ k: 'bleed', n: f.bleed - bw, total: f.bleed }); }
    }
    else if (id === 'acid') {
      // v1.56.0 Etch Drip: an even die deals nothing, Corrode +drip. Dull Sting: a die of `numb`+ numbs the next attack.
      var drip = wo && W(s, 'drip') && v % 2 === 0;
      n = drip ? 0 : (cd.low ? Math.floor(v / 2) : Math.ceil(v / 2)) + edge;   // v1.33.0 Acid Bow-: round down
      if (!drip) ev.push({ k: 'dmg', n: (pin ? pierceFoe : hitFoe)(f, n) });
      if (wo && W(s, 'numb') && v >= W(s, 'numb') && v % 2 === 1 && f.hp > 0) { f.numb = D.NUMB; ev.push({ k: 'numb', n: D.NUMB }); }
      // The hit lands first, then the new stacks.
      var add = drip ? W(s, 'drip') : 1, was = f.corrode || 0;   // v1.56.0: the + (odd 2, even 1) is gone: the paths   // v1.56.0: the + (odd 2, even 1) is gone: the paths
      f.corrode = Math.min(corCap(f), was + add + (W(s, 'corFirst') && (f.uses[c] || 0) > 1 ? 0 : W(s, 'cor')));   // v1.32.0 Dissolve (Acid Bow tree); v1.132.0 corFirst: the 1st shot a turn only
      ev.push({ k: 'corrode', n: f.corrode - was, total: f.corrode });
    } else if (id === 'longbow') {
      // v1.24.0: one shot from any number of dice the same turn. The first die deals itself
      // (+ Oiled Edge, Nock); each more die adds D.LB_MORE (+: the second number) and is not a
      // new hit: Weak, Corrode, Mark and Nock count once a shot, on the first die. f.lb[c]:
      // { k: dice in the shot, shot: its size, raw: before Weak / Corrode / Mark (Wolf Tooth) }.
      var sh = f.lb[c];
      if (typeof sh === 'number') sh = { k: 1, shot: Math.max(0, sh), raw: Math.max(0, sh) };   // shortcut: a v1.23 save mid-shot; the shot size shown starts from its first die
      // v1.32.0 tree: Quick Draw (the 1st die more), Heavy String (each more die more), Full Draw (a 3rd die: more),
      // Through Shot (all of the shot through guard), Pinning Arrow (a shot of 10+: foe Weak, once a shot).
      if (!sh) {
        n = v + edge + (wo ? W(s, 'single') : 0);
        var size = (hitSize(f, n) + (f.mark || 0)) * (f.markX ? 2 : 1);   // v1.36.0 Mark: double
        f.lb[c] = { k: 1, shot: size, raw: n };
        var sho = f.shrOff || 0; f.slid = false;
        ev.push({ k: 'dmg', n: (pin ? pierceFoe : hitFoe)(f, n), shot: size, lb: 1, plus: 0 });
        sh = f.lb[c]; if ((f.shrOff || 0) > sho || f.slid) sh.dead = true;   // v1.93.0 Shrug, Slick Hide: the shot is one hit
      } else {
        var more = (wo && W(s, 'moreHalf') ? Math.max(1, W(s, 'moreUp') ? Math.ceil(v / 2) : Math.floor(v / 2)) : D.LB_MORE[0]) + (wo ? W(s, 'more') + (sh.k === 2 ? W(s, 'full') : 0) : 0), was = sh.raw;   // v1.56.0 Weighted Draw: half the die (was + : LB_MORE[1])
        sh.k++; sh.shot += more; sh.raw += more;
        f.lb[c] = sh;
        ev.push({ k: 'dmg', n: sh.dead ? 0 : dmgFoe(f, more), shot: sh.shot, lb: sh.k, plus: more });   // v1.32.0 Through Shot: the 1st die only
        n = was < 6 ? sh.raw : 0;   // Wolf Tooth: once a shot, when it reaches 6
      }
      if (wo && W(s, 'weak10') && sh.shot >= 8 && !sh.pinned) { sh.pinned = true; weakFoe(f, W(s, 'weak10'), ev); }
      // v1.56.0 Stall Shot: once a fight, a shot of `snare` or more holds the foe's next move a turn (not on a netted foe).
      if (wo && W(s, 'snare') && sh.shot >= W(s, 'snare') && !f.snared && !f.stun && f.hp > 0) { f.snared = true; f.held = true; ev.push({ k: 'held' }); }
    }
    // v1.43.0 Knotted Arrow (the Trap quest): the first bow shot each turn (a Long Bow shot: its first die) also gives
    // the foe Weak (D.WEAK_MAX at most), after the hit.
    if (D.wmod(s, 'bweak') && f.knotT !== f.turn && f.hp > 0) { f.knotT = f.turn; weakFoe(f, D.wmod(s, 'bweak'), ev); ev[ev.length - 1].knotted = true; }
    // v1.56.0 Fresh Pull: a 1 or 2 shot gives its die back, rolled again (back12 times a turn).
    if (id === 'short' && wo && W(s, 'back12') && v <= 2 && f.hp > 0) {
      if (f.bkT !== f.turn) { f.bkT = f.turn; f.bkN = 0; }
      if (f.bkN < W(s, 'back12')) {
        f.bkN++; f.rr++;
        var bs = dieSides(s, f.dice[d]), bu = mix(s.seed, 7, s.floor, s.at, f.turn, 60 + f.rr, f.rr);   // = D.roll; v1.59.0 Restless Die
        var bv = f.fixed ? ((v % bs) + 1) : restless(s, bu, bs, v, 1 + Math.floor(bu / 4294967296 * bs), 1);
        f.dice.push(mkDie(bv, bs, s, { from: d })); ev.push({ k: 'stepback', n: bv });
      }
    }
    if (n >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
  }

  // What die d on card c would do now, in short words ('4 \u00d72, Weak \u22121 each = 6'), or ''.
  D.preview = function (s, d, c) {
    if (D.why(s, d, c)) return '';
    if (arms(s) && s.gear[c].box != null && !D.fits(D.needOf(s, c), s.fight.dice[d].v)) return 'Misfire: deal ' + D.ARMS.misfire;   // v1.94.0
    var t = JSON.parse(JSON.stringify(s)), f = t.fight, v = f.dice[d].v, id = t.gear[c].id, weak = D.weakCut(f.weak), clumsy = f.clumsy > 0;
    f.block = 0;   // the raw numbers, before the foe's guard
    var c0 = f.corrode || 0, vol0 = f.vol ? f.vol[c] : null, pc = D.card(t.gear[c], t);   // pc: read before the place (a quest done splices gear)
    var r = D.place(t, d, c), dmg = 0, blk = 0, burn = 0, thrown = null, shot = null, cor = 0, nk = 0, fy = 0, out0 = [], spill = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') { dmg += e.n; if (e.lb) shot = e; if (e.spill) spill = e.spill; }
      else if (e.k === 'block') blk += e.n; else if (e.k === 'burn') burn += e.n; else if (e.k === 'throw') thrown = e;
      else if (e.k === 'corrode') cor = e.n;
      else if (e.k === 'nocked') nk = e.n;
      else if (e.k === 'fury') fy = e.n;
      else if (e.k === 'mana') out0.push('Mana +' + e.n + (e.mute ? ' (Mute: half)' : '') + (e.n < e.got ? ' (15 at most)' : ''));
    });
    var out = out0, cr = c0 > 0 ? ' (Corrode +' + c0 + ')' : '';
    // v1.56.1 (#13): Dual Swords and Quick Shot show each real hit ('1 \u00d73 = 3', '2 +1, 2, 2 = 7'): the die (Quick: +3)
    // and what each hit adds (Edge, Keen, Corrode, Fury...; Weak is said once), then any extra hit, then the total.
    var multi = null;
    r.ev.forEach(function (e) { if (!multi && e.k === 'dmg' && e.parts) multi = e; });
    if (multi && (id === 'dual' || id === 'quick')) {
      var base = v + (id === 'quick' ? D.TUNE.quick : 0), hs = multi.parts.map(function (n) {
        var k = n - base + weak;
        return k ? base + (k > 0 ? ' +' : ' \u2212') + Math.abs(k) : String(base);
      }), sx = hs.every(function (h) { return h === hs[0]; }) ? (hs[0].indexOf(' ') > 0 ? '(' + hs[0] + ')' : hs[0]) + ' \u00d7' + hs.length : hs.join(', ');
      r.ev.forEach(function (e) { if (e.k === 'dmg' && e !== multi && e.n) sx += ' +' + e.n; });
      out.push(sx + (weak ? ', Weak \u2212' + weak + ' each' : '') + ' = ' + dmg);
    }
    else if (shot && shot.lb > 1) {
      // '6 +1 +1 = 8': the first die's hit, then +1 (+: +2) for each more die.
      var head = shot.shot - (shot.lb - 1) * shot.plus, parts = [String(head)];
      for (var x = 1; x < shot.lb; x++) parts.push('+' + shot.plus);
      out.push(parts.join(' ') + ' = ' + shot.shot + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    }
    else if (shot) out.push('Deal ' + shot.shot + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr + '; each more die +' + D.lbMoreText(s, c));
    else if (id === 'cross') out.push('Deal ' + dmg + ' through Guard' + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (id === 'dodge') out.push('Dodge the next hit');
    else if (id === 'smoke') out.push('Dodge every hit of the next move');
    else if (id === 'split') out.push('Get ' + v + ' and ' + Math.min(6, v + D.card(t.gear[c]).add));
    else if (id === 'shake') r.ev.forEach(function (e) { if (e.k === 'slate') out.push(e.n ? 'Clear your statuses' : 'No statuses'); else if (e.k === 'heal') out.push('heal ' + e.n); });
    else if (id === 'quiver') out.push('Keep ' + Math.min(6, v + D.card(t.gear[c]).add) + ' for next turn');
    else if (id === 'mark') out.push('Next hit deals double');
    else if (id === 'magic') out.push(D.MAGIC[D.magicRow(v)].name + ': deal ' + dmg + (r.ev.some(function (e) { return e.pierce; }) ? ' through Guard' : '') + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (id === 'volley' && vol0 != null && vol0 >= 0) out.push('Deal ' + dmg + ' (' + v + ' +' + (D.TUNE.volley + D.card(t.gear[c]).add) + ')' + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (id === 'volley') out.push('Deal ' + dmg + '; 2nd ' + v + ': +' + (v + D.TUNE.volley + D.card(t.gear[c]).add));
    else if (id === 'trap') out.push('Foe Dazed ' + f.fweak + D.foeWeakSay);
    else if (id === 'fire' && spill) out.push((burn ? 'Burn +' + burn + ', then hit ' : 'Burn is full: hit ') + dmg + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (dmg && cr) out.push('Deal ' + dmg + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (thrown) out.push('Throw: ' + dmg + (thrown.leap ? ', leap: take \u00bc of each hit, no block' : ', dodge all') + ', back in ' + (thrown.back || D.THROW_BACK));
    else if (dmg) out.push('Deal ' + dmg + (weak ? ' (Weak \u2212' + weak + ')' : ''));
    if (blk || (clumsy && r.ev.some(function (e) { return e.k === 'block'; }))) out.push('block ' + blk + (clumsy ? ' (Clumsy \u22121)' : ''));
    r.ev.forEach(function (e) { if (e.k === 'aura') out.push('Aura +' + e.n); });
    // v1.28.0 Guardian
    r.ev.forEach(function (e) {
      if (e.k === 'thorns') out.push('Thorns +' + e.n);
      else if (e.k === 'taunt') out.push('the foe must attack');
      else if (e.k === 'hold') out.push('the block left stays');
      else if (e.k === 'unbreak') out.push('hits deal 1 at most');
      else if (e.k === 'dmg' && e.grudge && out.length) out[0] += ' (Grudge ' + e.grudge + ')';
    });
    if (f.mute > 0 && (id === 'mace' || id === 'spite' || id === 'retaliate' || id === 'sstrike') && f.grudge > 0) out.push('Mute: no Grudge');
    if (burn && !spill) out.push('burn +' + burn);
    if (cor) out.push('Corrode +' + cor);
    if (nk) out.push('Nock +' + nk);
    // v1.93.0 bosses-3: Scorn (a block card), Shrug (hits past the turn's count do nothing), Slick Hide (hits deal 1).
    if (r.ev.some(function (e) { return e.k === 'trait' && e.id === 'scorn'; })) out.push('Scorn +1: its hits +1');
    if ((f.shrOff || 0) > (s.fight.shrOff || 0)) out.push('Shrugged: ' + ((f.shrOff || 0) - (s.fight.shrOff || 0) > 1 ? 'those hits do 0' : 'that hit does 0'));
    if ((s.fight.slick || 0) > (f.slick || 0)) out.push('Slick Hide: 1 a hit');
    if (id === 'nock') out.push('next shot this turn +' + (f.nock ? f.nock.n : 1));
    if (id === 'sling') out.push('+1 die next turn');
    if (id === 'slip') r.ev.forEach(function (e) { if (e.k === 'freed') out.push(e.how.k === 'lock' ? 'unlock a ' + e.how.v : e.how.k === 'stuck' ? 'free your ' + e.how.v : 'get a die back'); else if (e.k === 'reroll') out.push('this die rolls again'); });
    // v1.36.0: Hide Coat's Grudge, Cloak's Weak, Twin Daggers' Fury, Bramble Wall's no fading.
    r.ev.forEach(function (e) {
      if (e.k === 'grudge' && e.n > 0 && id === 'hide') out.push('Grudge +' + e.n);
      else if (e.k === 'trap' && id === 'cloak') out.push('foe Dazed ' + e.n + D.foeWeakSay);
      else if (e.k === 'trap' && e.knotted) out.push('foe Dazed +' + e.add);   // v1.43.0 Knotted Arrow
      else if (e.k === 'furyup' && id === 'daggers') out.push('Fury +' + e.n);
      else if (e.k === 'tkeep') out.push('Thorns stop fading');
    });
    // v1.166.0 (F8): a bow shot says where its number comes from ('Deal 5: 3 \u22122 +2 Opening Shot +2 Nock'), when the
    // parts add up to what the shot deals (Weak and Corrode are said as before); Nock and Fury are then in the sum.
    var bp = D.bowParts(s, c, v);
    if (bp && bp.parts.length && out.length && /^Deal \d+/.test(out[0]) && Math.max(0, bp.n - weak) + c0 === dmg) {
      out[0] = out[0].replace(/^Deal (\d+)/, 'Deal $1: ' + D.bowSum(bp)); fy = 0;
      if (bp.parts.some(function (p) { return p[0] === 'Nock'; })) out = out.filter(function (o) { return !/^Nock \+/.test(o); });
    }
    if (fy && out.length) out[0] += ' (Fury +' + fy + ')';
    // v1.75.0 a Grove die: what it adds (Ripe Grove, Early Owl: the die x2) and, when it fills, the beast.
    if (pc.grove) {
      var gx = null, gr = null, tf = null;
      r.ev.forEach(function (e) { if (e.k === 'ripe') gx = e; else if (e.k === 'grove' && !gr) gr = e; else if (e.k === 'transform') tf = e; });
      if (gr) out.unshift('Grove: add ' + v + (gx ? ' \u00d72 = ' + gr.n : '') + (tf ? '. At ' + gr.need + ': the ' + D.weapon(t.weapon).name : gr.rest ? ' (it opens soon)' : ', ' + gr.total + ' of ' + gr.need));
    }
    notchWords(r.ev, out);   // v1.62.0
    if (pc.cool && pc.duo && !r.wait && out.length) out.push('then rests ' + pc.rest + (pc.rest === 1 ? ' turn' : ' turns'));   // v1.73.0 (#15) Dead Eight
    return out.join(', ');
  };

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
      if (boss && s.bloom) { s.bloom = 0; if (D.wupStep(wg)) bl = true; if (D.wupStep(wg)) bl = true; }   // v1.63.0 Slow Bloom: 2 more steps
      if (bl) xm = D.xpMoved(s, wfrom);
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
    wide:    { name: 'Wide', wide: 1, text: 'Takes one more number (1\u20134 becomes 1\u20135)' },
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
    if (id === 'wide') return !range || cd.duo || (range[0] <= 1 && range[1] >= D.sides(s)) ? no : '';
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
    bloom:  { kind: 'odd', name: 'Slow Bloom', icon: 'up', floors: [2], up: 'At the next boss your weapon goes up 2 more steps.', down: 'Now your weapon goes 1 step down (- stays -).' },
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
    var ok = function (id) { var g = D.GIFTS[id]; return out.indexOf(id) < 0 && !G(s, id) && !(g.key && P(s, g.key)) && !(g.floors && g.floors.indexOf(s.floor) < 0) && !(id === 'thin' && !thinNotch(s)) && !(s.cls === 'magician' && id === 'load') && !(noGain(s) && (id === 'load' || (id === 'steady' && L(s) >= 5))) && !(P(s, 'noHerb') && id === 'pouch'); };   // v1.85.0 Packrat: no Spare Pouch   // Sentry Oath: no gift that is a die   // v1.70.0: Laden Pack's die is no use to the Magician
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
  // Cards you can carry (v1.63.0 Thin Pack: 5).
  D.maxGear = function (s) { return G(s, 'thin') ? 5 : D.MAX_GEAR; };
  // Take gift i of the offer (s.giftOffer). Then the floor's map.
  D.takeGift = function (s, i) {
    if (s.phase !== 'gift' || !s.giftOffer || !s.giftOffer[i]) return false;
    var id = s.giftOffer[i];
    s.gifts = s.gifts || [];
    if (id === 'thin' && !thinNotch(s)) return false;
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
      if (g) { if (g.up === 2) g.up = true; else if (g.up) g.up = false; else g.dn = true; }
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
    return out.map(function (o) {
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
    }).map(function (o, i, all) {   // v1.153.0 the map step can turn two picks into one artifact (a dud -> the class one, a die -> Worn Chip): the 2nd is +5 health, or gone when it was the tree's extra pick (review bug 2)
      return o.t === 'art' && all.slice(0, i).some(function (p) { return p.t === 'art' && p.id === o.id; }) ? (o.more ? null : { t: 'heart' }) : o;
    }).filter(Boolean);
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
    if (c.spell) return c.full ? 'full mana' : c.all ? 'all mana' : c.half ? 'half' : c.cost + ' mana';
    if (c.duo) return D.duoText(c.duo);   // v1.33.0 two-dice cards
    return D.needText(c.need);
  };
  // s (optional): the run, for card text that differs by rules (Herbs under rules 1).
  D.offerText = function (o, s) {
    // v1.153.0 a two-dice card's text already says what it takes ('Any 2 dice: ...'): no 'any 2: ' before it (review bug 4).
    if (o.t === 'gear') { var g = { id: o.id, up: !!o.up }; return { kind: o.up ? 'Rare gear' : CARDS[o.id].spell ? 'New spell' : 'New gear', name: cardOf(g).name, text: (cardOf(g).duo ? '' : D.costText(g) + ': ') + D.cardText(g, null, s) + '.', icon: CARDS[o.id].icon }; }
    if (o.t === 'up') {
      var c = CARDS[o.id], a = cardOf({ id: o.id }, s), b = cardOf({ id: o.id, up: true }, s), t;
      if (a.spell && a.cost !== b.cost && a.text === b.text) t = 'Costs ' + b.cost + ' mana now, not ' + a.cost + '.';
      else if (JSON.stringify(a.need) !== JSON.stringify(b.need)) t = 'Takes ' + D.needText(b.need) + ' now, not just ' + D.needText(a.need) + '.';
      else t = D.cardText({ id: o.id, up: true }) + '.';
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

  // ---- score ----
  D.score = function (s) {
    var won = s.phase === 'over' ? !!(s.over ? s.over.won : false) : false;
    if (s.over) won = s.over.won;
    var P = D.POINTS, rows = [
      { k: 'fights', label: 'Fights won', n: s.fights, each: P.fight },
      { k: 'elites', label: 'Elites beaten', n: s.elites, each: P.elite },
      { k: 'bosses', label: 'Bosses beaten', n: s.bosses, each: P.boss },
      { k: 'other', label: 'Chests, camps and events', n: s.other, each: P.room },
      { k: 'fast', label: 'Fast fights (3 turns or less)', n: s.fast, each: P.fast },
      { k: 'hp', label: 'Health left', n: won ? s.hp : 0, each: P.hp }
    ];
    if (s.deepWon) rows.push({ k: 'deep', label: 'Secret floor 4', n: 1, each: P.deep });
    var sub = 0, lv = D.lvl(s.level || 0);
    rows.forEach(function (r) { r.pts = r.n * r.each; sub += r.pts; });
    // The danger level multiplies the points (Zen: no score).
    return { rows: rows, sub: sub, mult: lv.mult, level: lv, total: Math.round(sub * lv.mult) };
  };

  // ---- share text and pasted results (js/run.js) ----
  D.mmss = Run.mmss;
  D.num = Run.num;
  D.dayLabel = Run.dayLabel;
  D.shareText = function (s) {
    var o = s.over || { won: false, floor: s.floor, score: D.score(s).total };
    var rooms = s.cleared.map(function (fl) {
      return fl.map(function (n) { return n < 0 ? '\u2715' : '\u25a0'; }).join('');
    }).filter(Boolean).join(' ');
    var lv = D.lvl(s.level || 0), other = s.cls && s.cls !== 'warrior', wp = s.weapon && (s.weapon !== 'sword' || other) ? D.weapon(s.weapon) : null;
    // v1.29.0: a level 3 (v1.89.0; was 5) run with threats shows its threat points (Level 3+4), so it can be played the same way.
    var tp = s.level === D.TOP && s.thrPick ? Object.keys(s.thrPick).reduce(function (n, k) { return n + (D.THREAT_PTS[k] || 0) * s.thrPick[k]; }, 0) : 0;
    return Run.shareText({ title: 'Pip Climb' + (s.level ? ' \u00b7 ' + lv.name + (tp ? '+' + tp : '') : '') + (other ? ' \u00b7 ' + D.cls(s.cls).name : '') + (wp ? ' \u00b7 ' + wp.name : ''), code: s.code, daily: s.daily, won: o.won, reached: o.floor, unit: 'floor',
      score: o.score, timeMs: s.elapsed, lines: ['Rooms ' + rooms].concat(s.restarts ? ['Restarts ' + s.restarts] : []) });
  };
  // { code, won, floor, score, time } or null.
  // The code may carry a level (R3-48213); Run.parseResult reads the plain form.
  D.parseResult = function (text) {
    text = String(text || '');
    var m = /Code\s+(R[0-5Z]?(?:A[SLXA]|M[OFRS]|G[TSMB]|[SDLF])?N?-\d{5,6})\b/i.exec(text), c = m && D.parseCode(m[1]);
    if (!c) return null;
    var r = Run.parseResult(text.replace(m[0], 'Code R-' + c.code.split('-')[1]), 'R');
    if (!r) return null;
    r.code = c.code;
    r.floor = r.won ? D.FLOORS : r.reached;
    var rs = /\bRestarts\s+(\d+)/i.exec(text);
    if (rs) r.restarts = +rs[1];
    return r;
  };

  // ---- the guided first fight (not part of any run; fixed dice) ----
  D.TUTORIAL_DICE = [[5, 3, 6, 2], [1, 5, 1, 3]];
  D.TUTORIAL_REROLL = [4, 6];
  D.tutorial = function () {
    var s = D.newRun('R-00000');
    s.tut = true;
    delete s.gear[0].dn;   // v1.33.0: the practice fight keeps the plain Sword
    s.code = '';
    s.at = 0;
    s.fight = null;
    s.phase = 'fight';
    s.fight = { foe: 'dummy', hp: 12, max: 12, block: 0, burn: 0, rage: 0, stun: false, hex: 0,
      step: 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: 12, rr: 0, fixed: D.TUTORIAL_DICE,
      fixedRe: D.TUTORIAL_REROLL, rrLeft: 1, rrN: 0, add: 0 };
    startTurn(s);
    s.turns = 0;
    return s;
  };

  // ---- save / restore ----
  D.restore = function (o) {
    if (!o || (o.v !== D.SAVE_V && o.v !== 3 && o.v !== 2) || !D.parseCode(o.code) || !Array.isArray(o.gear)) return null;
    if (['map', 'fight', 'reward', 'path', 'chest', 'rest', 'over', 'notch', 'gift', 'event', 'stair', 'temper'].indexOf(o.phase) < 0) return null;
    if (o.phase === 'temper' && !(o.tOffer && ['reward', 'rest', 'chest'].indexOf(o.tOffer.from) >= 0 && o.weapon === 'arms')) return null;   // v1.94.0
    // v1.62.0 the notch screen: a broken one goes back to the room's picks.
    if (o.phase === 'notch' && !(o.nOffer && Array.isArray(o.nOffer.list) && o.nOffer.list.length && o.nOffer.list.every(function (x) { return !!D.NOTCHES[x]; }) && ['reward', 'rest', 'event'].indexOf(o.nOffer.from) >= 0)) {
      if (!(o.nOffer && ['reward', 'rest', 'event'].indexOf(o.nOffer.from) >= 0) || (o.nOffer.from === 'event' ? !o.ev : !Array.isArray(o.offer))) return null;
      o.phase = o.nOffer.from; o.nOffer = null;
    }
    if (o.phase === 'fight' && (!o.fight || !FOES[o.fight.foe])) return null;
    if (o.phase === 'event' && (!o.ev || !D.EVENTS[o.ev.id])) return null;   // v1.47.0
    if (o.nx != null && (typeof o.nx !== 'object' || Array.isArray(o.nx))) o.nx = null;
    if (typeof o.gold !== 'number' || typeof o.keys !== 'number' || typeof o.rerolls !== 'number' || !Array.isArray(o.arts)) return null;
    // v1.89.0 levels 0-3: a run saved at level 4 or 5 plays on as level 3 (its code gets the 3 mark).
    if (o.level === 4 || o.level === 5) { o.level = D.TOP; o.code = D.parseCode(o.code).code; }
    if (!D.lvl(o.level) || D.levelOf(o.code) !== o.level) return null;
    if (o.hone != null && (typeof o.hone !== 'object' || Array.isArray(o.hone))) o.hone = {};   // v1.70.0 the Magician's honed hands
    o.arts = o.arts.filter(function (x) { return x !== 'hilt'; });   // v1.39.0: the Heavy Hilt curse is gone
    for (var a = 0; a < o.arts.length; a++) if (!ARTS[o.arts[a]]) return null;
    for (var i = 0; i < o.gear.length; i++) if (!CARDS[o.gear[i].id]) return null;
    o.gear.forEach(function (g) { if (CARDS[g.id].quest && g.up) g.up = false; if (g.path != null && g.path !== 'A' && g.path !== 'B') delete g.path; });   // v1.39.0: a quest item has no + (an old Torch+); v1.56.0 a bad path
    if (o.pathTo !== 'map' && o.pathTo !== 'stair') delete o.pathTo;   // v1.86.0: a path pick after a ? event (map) or the last boss (stair)
    if (o.phase === 'path' && !(o.gear[0] && CARDS[o.gear[0].id].paths && o.gear[0].up)) { o.phase = o.pathTo || 'reward'; delete o.pathTo; }   // v1.56.0: nothing to pick
    var c = D.parseCode(o.code);
    if (!o.weapon) o.weapon = c.weapon;
    if (!o.cls) o.cls = c.cls;
    if (!o.rules) o.rules = c.rules;
    // v1.33.0: a v2 / v3 save plays on with the old weapon levels (s.old: no '-', floor 1 boss +, floor 2 ++).
    if (o.v !== D.SAVE_V) {
      o.old = true;
      // v1.25.0: a v1.24 save past a boss gets the weapon level it would have now (floor 1 boss +, floor 2 ++).
      if (o.gear[0] && o.gear[0].id === o.weapon && upLv(o.gear[0]) < Math.min(2, o.bosses || 0) && (CARDS[o.weapon].up2 || CARDS[o.weapon].paths)) o.gear[0].up = Math.min(2, o.bosses) === 2 ? 2 : true;
    }
    o.v = D.SAVE_V;              // a v2 save (v1.23 and before) carries on in the order it had
    // v1.40.0: a run saved on the old one-shape map (rooms 0-8) starts its floor again from the start room
    // on the new map, with all it has (cards, health, gold, keys). A boss already beaten keeps its reward.
    if (o.mapV !== D.MAP_V && o.mapV !== 3) {   // v1.173.0: a map-3 save plays on on its own map (D.mapOf)
      var fl = o.floor - 1;
      if (!(o.floor >= 1 && o.floor <= D.FLOORS) || !Array.isArray(o.path) || !Array.isArray(o.cleared)) return null;
      var oldV = o.mapV; o.mapV = D.MAP_V;
      delete o.lostSnap;   // Retry fight after a lost run would go back to the old map
      if (o.phase !== 'over') {
        // v1.47.0: a v2 (5-row map) save the same way; its boss reward is known by what was won.
        var atBoss = o.phase === 'reward' && ((oldV == null && o.at === 8) || (o.won && o.won.kind === 'boss'));
        if (atBoss) { o.at = D.mapOf(o).boss; o.path[fl] = [o.at]; }
        else { o.at = -1; o.path[fl] = []; o.cleared[fl] = []; o.phase = 'map'; o.fight = null; o.offer = null; o.won = null; o.locked = false; o.ev = null; }
        o.snapFight = o.snapTurn = null;
        o.mapReset = true;   // dice-ui shows a note once
      }
    }
    if (typeof o.dice !== 'number' || o.dice < 1) return null;
    if (Array.isArray(o.ds) && !o.ds.every(function (x) { return x === 4 || x === 6; })) o.ds = null;
    // v1.82.0 the Magician 2: 10 dice; a fight saved mid-turn with the old 5-dice hands rolls this turn again (seeded).
    // v1.132.2 (user: 'my Armsmaster is getting 10 dice each turn'): the Armsmaster is a Magician with 4 fixed values. A
    // save from v1.94.0-v1.132.1 that went through here has 10 (s.dice, s.ds): back to 4; a turn in progress drops its
    // extra free dice (the 1, 2, 3, 4 come first, so they stay).
    if (o.cls === 'magician' && o.weapon === 'arms') {
      armsDice(o);
      ['snapFight', 'snapTurn', 'lostSnap'].forEach(function (k) {
        if (typeof o[k] !== 'string') return;
        try { var sn = JSON.parse(o[k]); if (sn.dice !== D.ARMS_DICE || (sn.fight && sn.fight.dice && sn.fight.dice.length > D.ARMS_DICE)) { armsDice(sn); o[k] = JSON.stringify(sn); } } catch (e) { o[k] = null; }
      });
    } else if (o.cls === 'magician') {
      o.dice = D.KDICE;
      var kf = o.phase === 'fight' && o.fight;
      if (kf && kf.hands && (!Array.isArray(kf.dice) || kf.dice.length !== D.KDICE)) {
        if (kf.hn > 0 && kf.hn < 2) kf.hn = 0;
        if (kf.hn < 2) { handDeal(o, kf, []); kf.kt = null; kf.ktj = -1; kf.mag = 0; handStart(o, kf); }
        else kf.dice = [];
        o.snapTurn = snap(o);
      }
    }
    D.diceSides(o);
    D.xpFix(o);   // v1.86.0: a run from before XP gets XP = its battles won (its bosses' steps already paid)
    o.order = D.gearOrder(o);
    D.herbFix(o);   // v1.35.0: a Herbs card becomes the potion
    D.beltFix(o);   // v1.77.0: a Shift Step / Sudden Grove card becomes a belt item (its slot is free)
    if (o.ach != null && (typeof o.ach !== 'object' || Array.isArray(o.ach))) delete o.ach;   // v1.38.0: a broken one counts for none
    // v1.39.0: quests and weapon mods (a save from before has none; unknown ones are dropped).
    var qs = {}; if (o.quests && typeof o.quests === 'object' && !Array.isArray(o.quests)) for (var qk in o.quests) if (D.quest(qk) && (o.quests[qk] === 'done' || o.quests[qk] === 'failed' || (o.quests[qk] === (o.quests[qk] | 0) && o.quests[qk] >= 0))) qs[qk] = o.quests[qk];
    o.quests = qs;
    D.questCheck(o);
    o.wmod = Array.isArray(o.wmod) ? o.wmod.filter(function (m) { return !!D.WMODS[m]; }) : [];
    // v1.62.0 notches: an unknown one (or one on a quest item) is dropped; the count is a whole number, at least the ones held.
    o.gear.forEach(function (g) { if (g.n != null && (!D.NOTCHES[g.n] || CARDS[g.id].quest)) delete g.n; });
    var nh = o.gear.filter(function (g) { return g.n; }).length;
    if (o.notchN != null || nh) o.notchN = Math.max(nh, o.notchN === (o.notchN | 0) && o.notchN >= 0 ? o.notchN : 0);
    // v1.63.0 Trail Gifts: unknown ones dropped; a gift pick with a broken offer is drawn again.
    o.gifts = Array.isArray(o.gifts) ? o.gifts.filter(function (g, i, a) { return !!D.GIFTS[g] && a.indexOf(g) === i; }) : [];
    if (o.phase === 'gift' && !(Array.isArray(o.giftOffer) && o.giftOffer.length && o.giftOffer.every(function (g) { return !!D.GIFTS[g]; }))) {
      o.giftOffer = D.giftDraw(o);
      if (!o.giftOffer.length) { o.giftOffer = null; o.phase = 'map'; }
    }
    return o;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.Dice = D;
})(typeof window !== 'undefined' ? window : globalThis);
