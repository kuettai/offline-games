// Pip Climb meta-progression (v1.29.0): Pips, the hero trees and foe threats.
// Pure logic (no DOM), loaded after dice.js by the page and by tests/logic-dice.test.js.
//
// Pips (dots on a die) are earned every run, win or lose. They buy nodes in the hero trees: one
// Common tree for every class, and one tree per class. Bought nodes give a run "perks" (s.tree);
// foe threats (level 3 only; v1.89.0, was level 5) give it "threats" (s.thr). Both are the player's, never in the code:
// a code makes the same maps, foes, offers and dice with or without them. Perks and threats only
// change numbers (health, block, gold, caps), or add their own draws on their own seeded streams
// (the tree re-roll, the extra reward card, the class artifact). No nodes and no threats: s.tree
// and s.thr are null, and a run plays exactly as before.
(function (root) {
  'use strict';
  var D = root.Dice || (typeof require === 'function' ? require('./dice.js') : null);
  var M = {};
  M.KEY = 'og.dice.meta.v1';

  // ---- Pips ----
  // Each battle won, and a run won; times the level (x10, so the math stays whole: L0 x0.5 .. L3 x1.5);
  // on level 3, + M.THREAT_PCT % a threat point. Round down. Zen earns none (you cannot lose there). v1.39.0: + gold left / 20 (v1.65.1: gold won, not the start gold; no battle fought: 0).
  M.EARN = { fight: 1, elite: 2, boss: 6, win: 10, deep: 15 };   // v1.154.0 boss 5 -> 6: the mid-climb Pip dip (journey runs 51-100: 32.5 -> 35.7 Pips a run; offline-apps-design/reviews/pip-climb/fix-2)   // deep: the secret floor 4 won (foe dice round 2)
  M.MULT10 = [5, 7, 9, 15];   // v1.89.0: level 3 pays what level 5 did (was 5, 7, 9, 11, 13, 15)
  M.THREAT_PCT = 6;   // v1.85.0 (user: fewer Pips; L3 (was L5) with threats still pays more): was 10
  M.pipsBase = function (s) { return (s.fights || 0) * M.EARN.fight + (s.elites || 0) * M.EARN.elite + (s.bosses || 0) * M.EARN.boss + (s.over && s.over.won ? M.EARN.win : 0) + (s.deepWon ? M.EARN.deep : 0); };
  M.pips = function (s) {
    if (!s || s.tut || s.level === D.ZEN || !M.fought(s)) return 0;   // v1.65.1: no battle, no Pips (start + resign paid 1)
    var lv = D.lvFix(s.level || 0), pts = lv >= D.TOP ? M.threatPts(s.thrPick) : 0;
    return Math.floor(M.pipsBase(s) * (M.MULT10[lv] || 0) * (100 + M.THREAT_PCT * pts) / 1000) + M.goldPips(s);
  };
  // v1.39.0: gold left at the run's end, 1 Pip each M.GOLD_PIP gold (round down), added after the multiplier, win or lose.
  // v1.65.1: only gold won in the run counts, not the start gold (the Coin Purse box, perk gold in s.tree).
  M.GOLD_PIP = 20;
  M.startGold = function (s) { return (s && s.tree && s.tree.gold) || 0; };
  M.goldWon = function (s) { return Math.max(0, ((s && s.gold) || 0) - M.startGold(s)); };
  M.goldPips = function (s) { return !s || s.tut || s.level === D.ZEN || !M.fought(s) ? 0 : Math.floor(M.goldWon(s) / M.GOLD_PIP); };
  // v1.65.1: a battle fought: one won, or the run ended in one (lost or resigned mid-fight).
  M.fought = function (s) { return !!s && ((s.fights || 0) + (s.elites || 0) + (s.bosses || 0) > 0 || !!s.fight); };

  // ---- the hero trees ----
  // tree: 'common' or a class id. req: nodes to own first. fx: what the node adds to the perks.
  // Perk keys (dice.js reads them as numbers; 0 / missing = off):
  //   hp: max health; camp: camp sleep heals more; block: block (Mage: Aura) on turn 1 of each fight;
  //   gold: start gold; shop: camp upgrades cost this share less; rr: tree re-rolls a fight (own dice stream);
  //   cards: battle rewards show this many more gear cards (drawn after the code's own picks);
  //   wind: once a run, at 0 health come back at this share of max health;
  //   skillStart / skillMax: the class skill (Fury, mana) at the start of a fight / its cap (class defs:
  //   D.CLASSES[].skillStart, .skillMax); auraMax: the Mage's Aura cap; wup: the starting weapon begins +;
  //   art: the class artifact also shows up as an extra pick (own stream, odds M.ART_ODDS);
  //   torch: Torch burns more; freeAim: once a fight, Aim a 2nd die the same turn; duck: Duck blocks more;
  //   trap: Trap lasts longer. Guardian: grudgeStart, grudgeMax (class def + tree), thornsSlow (Thorns drop every 2nd turn).
  //   gifts (v1.63.0 Trail Luck): floors 2 and 3 start with a Trail Gift pick (dice.js D.GIFTS).
  M.ART_ODDS = 0.4;
  // v1.31.0 tuning (the game got harder, so the tree matters more): Coin Purse 15 -> 20 gold, Warm Fire 3 -> 5, Guard Up
  // 2 -> 3, Lucky Roll 1 -> 2 re-rolls, Up Again 30% -> 50%; the Mage and Guardian trees were too strong with them:
  // Spark Start 2 -> 1 mana, Deep Well +2 -> +1, Thick Aura +2 -> +1, Old Grudge 2 -> 1.
  // Costs (v1.29.0 tuning, tools/dice-sim.js): Common 210, a class 120-130; about 15-20 Pips a run, so the
  // trees fill in about 30-45 runs (REPORT-v1.29.0.md). v1.32.0: 12 boxes a class, re-costed (a class: 100-105 to fill,
  // one side of each pick); Common + every class about 45 runs (tools/dice-journey.js, REPORT-v1.32.0.md).
  // v1.85.0 (research-tree, user answers 2026-12-11): bigger trees, same full power. One box = one small step (a +2 box
  // is two +1 boxes; a box of two or three effects is two or three boxes), costs rise down the tree (M.ROW_COST by row),
  // and each class has one new pick of two small sidegrades (a camp +1 or 10 gold; the Magician a spare re-roll).
  // row: the box's row in its branch (the tree screen lays boxes by row, 2 a row at most; col 0 / 1 puts a lone box in
  // the left / right lane). Old saves: M.SPLIT gives the new parts of a box they own for free.
  M.ROW_COST = [5, 10, 15, 20, 25, 30];
  var R = M.ROW_COST;
  M.NODES = [
    // Common (22 boxes): 3 lanes, placed by M.COMMON_POS.
    { id: 'tough1', tree: 'common', name: 'Tough I', cost: 5, req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'tough2', tree: 'common', name: 'Tough II', cost: 10, req: ['tough1'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'tough3', tree: 'common', name: 'Tough III', cost: 20, req: ['tough2'], fx: { hp: 2 }, text: '+2 max health more.' },
    { id: 'tough4', tree: 'common', name: 'Tough IV', cost: 35, req: ['tough3'], fx: { hp: 2 }, text: '+2 max health more.' },
    { id: 'purse', tree: 'common', name: 'Coin Purse I', cost: 5, req: [], fx: { gold: 10 }, text: 'Start each run with 10 gold.' },
    { id: 'purse2', tree: 'common', name: 'Coin Purse II', cost: 15, req: ['purse'], fx: { gold: 10 }, text: 'Start each run with 10 more gold.' },
    { id: 'haggle', tree: 'common', name: 'Haggle', cost: 15, req: ['purse2'], fx: { shop: 0.1 }, text: 'Camp upgrades cost 10% less (18 gold).' },
    { id: 'fire', tree: 'common', name: 'Warm Fire I', cost: 10, req: ['tough1'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },
    { id: 'fire2', tree: 'common', name: 'Warm Fire II', cost: 25, req: ['fire'], fx: { camp: 2 }, text: 'Sleeping at a camp heals 2 more again.' },
    { id: 'guard', tree: 'common', name: 'Guard Up I', cost: 20, req: ['fire2'], fx: { block: 1 }, text: 'Start each fight with 1 block (the Mage: 1 Aura).' },
    { id: 'guard2', tree: 'common', name: 'Guard Up II', cost: 40, req: ['guard'], fx: { block: 2 }, text: 'Start each fight with 2 more block (the Mage: Aura).' },
    { id: 'roll', tree: 'common', name: 'Lucky Roll I', cost: 20, req: ['haggle'], fx: { rr: 1 }, text: '1 more re-roll in every fight (level 3 too, where there are none).' },   // v1.137.0 wording
    { id: 'roll2', tree: 'common', name: 'Lucky Roll II', cost: 40, req: ['roll'], fx: { rr: 1 }, text: '1 more re-roll again in every fight.' },
    { id: 'look', tree: 'common', name: 'Second Look', cost: 50, req: ['roll2'], fx: { cards: 1 }, text: 'Battle rewards show 1 more card.' },
    // v1.62.0: camps sell a notch (dice.js D.NOTCHES) for gold, the first thing gold buys in a run besides upgrades.
    { id: 'knife', tree: 'common', name: 'Notch Knife', cost: 20, req: ['haggle'], fx: { notch: 1 }, text: 'Camps can cut a notch into one of your cards for 25 gold (codes with N, the Mage and the Guardian).' },
    // v1.63.0 Trail Gifts (dice.js D.GIFTS): floors 2 and 3 start with a pick of 3 gifts. Without it a run never sees one.
    { id: 'trail', tree: 'common', name: 'Trail Luck', cost: 25, req: [], fx: { gifts: 1 }, text: 'At the start of floors 2 and 3, pick 1 of 3 Trail Gifts. Each lasts the run.' },
    // v1.74.0: one Common box for every class (was a 10-Pip box in each class tree: M.OLD_WUP), behind Guard Up.
    { id: 'honed', tree: 'common', name: 'Honed', cost: 50, req: ['guard'], fx: { wup: 1 }, text: 'Your starting weapon begins plain, not -: + at 8 XP, ++ at 17 XP.' },
    // Foe dice: Clean Hands (v1.85.0: was one box of three effects).
    { id: 'clean', tree: 'common', name: 'Clean Hands', cost: 15, req: [], fx: { fdLow: 1 }, text: 'Foe dice come in 1 lower (1 at least).' },
    { id: 'clean2', tree: 'common', name: 'Curse Ward', cost: 20, req: ['clean'], fx: { fdStop: 1 }, text: 'The first curse die of each fight does not come.' },
    { id: 'clean3', tree: 'common', name: 'Clear Guard', cost: 25, req: ['clean2'], fx: { fdBlk: 3 }, text: 'Each foe die you clear blocks 3 (the Mage: 3 Aura).' },
    { id: 'up', tree: 'common', name: 'Up Again I', cost: 40, req: ['tough3', 'guard'], fx: { wind: 0.2 }, text: 'Once a run, at 0 health you get up with 20% health.' },
    { id: 'up2', tree: 'common', name: 'Up Again II', cost: 70, req: ['up'], fx: { wind: 0.2 }, text: 'Up Again gets you up with 20% more health (40%).' },
    // ---- class trees: br A the class skill, br B survival + kit. tier 2: an exclusive pick (own one, the other is shut;
    // respec frees it); tier 3: the branch's last box. Today's ids kept (saves); a split's new part has a new id.
    // Warrior
    { id: 'w-start', tree: 'warrior', br: 'A', tier: 1, row: 0, name: 'Hot Blood', cost: R[0], req: [], fx: { skillStart: 1 }, text: 'Start each fight with Fury 1 (new runs: codes with a weapon letter).' },
    { id: 'w-max', tree: 'warrior', br: 'A', tier: 1, row: 1, name: 'Deep Rage', cost: R[1], req: ['w-start'], fx: { skillMax: 1 }, text: 'Fury goes up to 4, not 3.' },
    { id: 'w-art', tree: 'warrior', br: 'A', tier: 1, row: 1, name: 'Drum Call', cost: R[1], req: ['w-start'], fx: { art: 1 }, text: 'Battle Drum shows up more often (an extra pick).' },
    { id: 'w-rg', tree: 'warrior', br: 'A', tier: 2, row: 2, pick: 'w-a', name: 'Rage Guard', cost: R[2], req: ['w-max'], fx: { furyBlk: 1 }, text: 'When you spend Fury, block 1 for each stack.' },   // v1.65.0: 1 (was 2)
    { id: 'w-sf', tree: 'warrior', br: 'A', tier: 2, row: 2, pick: 'w-a', name: 'Short Fuse', cost: R[2], req: ['w-max'], fx: { skillStart: 1 }, text: 'Each fight starts with Fury 1 more.' },
    { id: 'w-sim', tree: 'warrior', br: 'A', tier: 1, row: 3, col: 0, name: 'Simmer I', cost: R[3], req: [], any: ['w-rg', 'w-sf'], fx: { furyKeep: 1 }, text: 'A quarter of your Fury (round down) stays after an attack.' },
    { id: 'w-lf', tree: 'warrior', br: 'A', tier: 1, row: 3, col: 1, name: 'Long Fuse', cost: R[3], req: ['w-sf'], fx: { skillMax: 1 }, text: 'Fury goes up to 1 more.' },
    { id: 'w-cap', tree: 'warrior', br: 'A', tier: 3, row: 4, name: 'Simmer II', cost: R[5], req: ['w-sim'], fx: { furyKeep: 1 }, text: 'Half your Fury (round down) stays after an attack, not a quarter.' },
    { id: 'w-hp', tree: 'warrior', br: 'B', tier: 1, row: 0, name: 'Thick Skin I', cost: R[0], req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'w-hp2', tree: 'warrior', br: 'B', tier: 1, row: 1, name: 'Thick Skin II', cost: R[1], req: ['w-hp'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'w-torch', tree: 'warrior', br: 'B', tier: 1, row: 1, name: 'Hot Torch', cost: R[1], req: ['w-hp'], fx: { torch: 1 }, text: 'Torch burns 4, not 3.' },   // v1.137.0: the text was from before v1.39.0 (Torch burn 3)
    { id: 'w-sh', tree: 'warrior', br: 'B', tier: 2, row: 2, pick: 'w-b', name: 'Big Shield', cost: R[2], req: ['w-hp2'], fx: { shieldHi: 1 }, text: 'The Shield takes 1 more: 1\u20134 (Shield+: 1\u20135).' },
    { id: 'w-cl', tree: 'warrior', br: 'B', tier: 2, row: 2, pick: 'w-b', name: 'Sharp Cleaver', cost: R[2], req: ['w-hp2'], fx: { cleave: 1 }, text: 'Each half of a cut die is 1 higher (6 at most).' },
    { id: 'w-stew', tree: 'warrior', br: 'B', tier: 1, row: 3, name: 'Camp Stew I', cost: R[3], req: [], any: ['w-sh', 'w-cl'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },
    { id: 'w-stew2', tree: 'warrior', br: 'B', tier: 2, row: 4, pick: 'w-c', name: 'Camp Stew II', cost: R[4], req: ['w-stew'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more again.' },
    { id: 'w-coin', tree: 'warrior', br: 'B', tier: 2, row: 4, pick: 'w-c', name: 'Spare Coin', cost: R[4], req: ['w-stew'], fx: { gold: 10 }, text: 'Start each run with 10 more gold.' },
    { id: 'w-wind', tree: 'warrior', br: 'B', tier: 3, row: 5, name: 'Catch Breath', cost: R[5], req: [], any: ['w-stew2', 'w-coin'], fx: { winHeal: 1 }, text: 'Heal 1 after each battle won.' },
    // Archer
    { id: 'a-aim', tree: 'archer', br: 'A', tier: 1, row: 0, name: 'Quick Aim', cost: R[0], req: [], fx: { freeAim: 1 }, text: 'Once a fight, you may Aim a 2nd die in the same turn.' },
    { id: 'a-string', tree: 'archer', br: 'A', tier: 1, row: 1, name: 'Spare String', cost: R[1], req: ['a-aim'], fx: { rr: 1 }, text: '1 more spare re-roll in every fight (level 3 too).' },   // v1.74.0: was Strung Bow
    { id: 'a-up', tree: 'archer', br: 'A', tier: 2, row: 2, pick: 'a-a', name: 'Sure Aim', cost: R[2], req: ['a-string'], fx: { aimUp: 1 }, text: 'Your aimed die comes back 1 higher (6 at most).' },
    { id: 'a-two', tree: 'archer', br: 'A', tier: 2, row: 2, pick: 'a-a', name: 'Twin Aim', cost: R[2], req: ['a-string'], fx: { aim2: 1 }, text: 'Aim a 2nd die every turn, not once a fight.' },
    { id: 'a-cap', tree: 'archer', br: 'A', tier: 1, row: 3, name: 'Opening Shot I', cost: R[3], req: [], any: ['a-up', 'a-two'], fx: { first: 1 }, text: 'Your first bow shot in each fight deals 1 more.' },   // v1.66.0: 2 in all (was 4)
    { id: 'a-cap2', tree: 'archer', br: 'A', tier: 3, row: 4, name: 'Opening Shot II', cost: R[5], req: ['a-cap'], fx: { first: 1 }, text: 'Your first bow shot in each fight deals 1 more again.' },
    { id: 'a-hp', tree: 'archer', br: 'B', tier: 1, row: 0, name: 'Light Boots I', cost: R[0], req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'a-hp2', tree: 'archer', br: 'B', tier: 1, row: 1, name: 'Light Boots II', cost: R[1], req: ['a-hp'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'a-duck', tree: 'archer', br: 'B', tier: 1, row: 1, name: 'Low Duck', cost: R[1], req: ['a-hp'], fx: { duck: 1 }, text: 'Duck also blocks 1 more.' },
    { id: 'a-qd', tree: 'archer', br: 'B', tier: 2, row: 2, pick: 'a-b', name: 'First Snare', cost: R[2], req: ['a-hp2'], fx: { startWeak: 1 }, text: 'Each fight starts with the foe Dazed 1.' },   // v1.37.0 (issue #7): was Deep Duck; id kept for saves
    { id: 'a-qt', tree: 'archer', br: 'B', tier: 2, row: 2, pick: 'a-b', name: 'Quick Trap', cost: R[2], req: ['a-hp2'], fx: { trapCool: 1 }, text: 'Trap rests 1 turn less.' },
    { id: 'a-trap', tree: 'archer', br: 'B', tier: 1, row: 3, col: 0, name: 'Long Trap', cost: R[3], req: ['a-duck'], fx: { trap: 1 }, text: 'Trap: the foe is Dazed 1 turn longer.' },
    { id: 'a-snare', tree: 'archer', br: 'B', tier: 1, row: 3, col: 1, name: 'Long Snare', cost: R[3], req: ['a-qt'], fx: { trap: 1 }, text: 'Trap: the foe is Dazed 1 turn longer again.' },
    { id: 'a-camp', tree: 'archer', br: 'B', tier: 2, row: 4, pick: 'a-c', name: 'Camp Rest', cost: R[4], req: [], any: ['a-qd', 'a-qt'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },
    { id: 'a-coin', tree: 'archer', br: 'B', tier: 2, row: 4, pick: 'a-c', name: 'Spare Coin', cost: R[4], req: [], any: ['a-qd', 'a-qt'], fx: { gold: 10 }, text: 'Start each run with 10 more gold.' },
    { id: 'a-art', tree: 'archer', br: 'B', tier: 1, row: 5, col: 0, name: 'Prism Call', cost: R[5], req: ['a-trap'], fx: { art: 1 }, text: 'Prism Quiver shows up more often (an extra pick).' },
    { id: 'a-wind', tree: 'archer', br: 'B', tier: 3, row: 5, col: 1, name: 'Catch Breath', cost: R[5], req: [], any: ['a-camp', 'a-coin'], fx: { winHeal: 1 }, text: 'Heal 1 after each battle won.' },
    // Mage
    { id: 'm-start', tree: 'mage', br: 'A', tier: 1, row: 0, name: 'Spark Start', cost: R[0], req: [], fx: { skillStart: 1 }, text: 'Start each fight with 1 mana.' },
    { id: 'm-max', tree: 'mage', br: 'A', tier: 1, row: 1, name: 'Deep Well', cost: R[1], req: ['m-start'], fx: { skillMax: 1 }, text: 'Mana goes up to 16, not 15.' },
    { id: 'm-art', tree: 'mage', br: 'A', tier: 1, row: 1, name: 'Pearl Dive', cost: R[1], req: ['m-start'], fx: { art: 1 }, text: 'Mana Pearl shows up more often (an extra pick).' },
    { id: 'm-ink', tree: 'mage', br: 'A', tier: 2, row: 2, pick: 'm-a', name: 'Clear Mind I', cost: R[2], req: ['m-max'], fx: { ink: 1 }, text: 'Your first spell in each fight costs 1 less.' },
    { id: 'm-ovf', tree: 'mage', br: 'A', tier: 2, row: 2, pick: 'm-a', name: 'Overflow', cost: R[2], req: ['m-max'], fx: { overflow: 1 }, text: 'Half the mana from your well past the cap (round down) turns into Aura.' },
    { id: 'm-ink2', tree: 'mage', br: 'A', tier: 1, row: 3, col: 0, name: 'Clear Mind II', cost: R[3], req: ['m-ink'], fx: { ink: 2 }, text: 'Your first spell in each fight costs 2 less again (3 less in all).' },
    { id: 'm-cap', tree: 'mage', br: 'A', tier: 3, row: 4, name: 'First Word', cost: R[5], req: [], any: ['m-ink', 'm-ovf'], fx: { turnInk: 1 }, text: 'Your 1st spell each turn costs 1 less.' },
    { id: 'm-hp', tree: 'mage', br: 'B', tier: 1, row: 0, name: 'Warm Robe I', cost: R[0], req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'm-hp2', tree: 'mage', br: 'B', tier: 1, row: 1, name: 'Warm Robe II', cost: R[1], req: ['m-hp'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'm-aura', tree: 'mage', br: 'B', tier: 1, row: 1, name: 'Thick Aura', cost: R[1], req: ['m-hp'], fx: { auraMax: 1 }, text: 'Aura goes up to 13, not 12 (Still Mind: 19).' },
    { id: 'm-as', tree: 'mage', br: 'B', tier: 2, row: 2, pick: 'm-b', name: 'Aura Start I', cost: R[2], req: ['m-hp2'], fx: { auraStart: 1 }, text: 'Start each fight with 1 Aura.' },
    { id: 'm-hb', tree: 'mage', br: 'B', tier: 2, row: 2, pick: 'm-b', name: 'Herbal', cost: R[2], req: ['m-hp2'], fx: { herb: 1 }, text: 'Each Herbs use heals 1 more.' },
    { id: 'm-as2', tree: 'mage', br: 'B', tier: 1, row: 3, col: 0, name: 'Aura Start II', cost: R[3], req: ['m-as'], fx: { auraStart: 2 }, text: 'Start each fight with 2 more Aura.' },
    { id: 'm-glow', tree: 'mage', br: 'B', tier: 1, row: 3, col: 1, name: 'Faint Glow', cost: R[3], req: ['m-aura'], fx: { auraStart: 1 }, text: 'Start each fight with 1 Aura.' },   // v1.74.0: was Tuned Well
    { id: 'm-camp', tree: 'mage', br: 'B', tier: 2, row: 4, pick: 'm-c', name: 'Camp Rest', cost: R[4], req: [], any: ['m-as', 'm-hb'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },
    { id: 'm-coin', tree: 'mage', br: 'B', tier: 2, row: 4, pick: 'm-c', name: 'Spare Coin', cost: R[4], req: [], any: ['m-as', 'm-hb'], fx: { gold: 10 }, text: 'Start each run with 10 more gold.' },
    { id: 'm-wind', tree: 'mage', br: 'B', tier: 3, row: 5, name: 'Catch Breath', cost: R[5], req: [], any: ['m-camp', 'm-coin'], fx: { winHeal: 1 }, text: 'Heal 1 after each battle won.' },
    // Guardian (v1.29.0): the class numbers are on D.CLASSES guardian (grudgeStart 0, grudgeMax 10, thornsFade 1).
    { id: 'g-start', tree: 'guardian', br: 'A', tier: 1, row: 0, name: 'Old Grudge', cost: R[0], req: [], fx: { grudgeStart: 1 }, text: 'Start each fight with Grudge 1.' },
    { id: 'g-max', tree: 'guardian', br: 'A', tier: 1, row: 1, name: 'Long Memory I', cost: R[1], req: ['g-start'], fx: { grudgeMax: 1 }, text: 'Grudge goes up to 11, not 10 (Old Scar: 16).' },
    { id: 'g-art', tree: 'guardian', br: 'A', tier: 1, row: 1, name: 'Scar Call', cost: R[1], req: ['g-start'], fx: { art: 1 }, text: 'Old Scar shows up more often (an extra pick).' },
    { id: 'g-cs', tree: 'guardian', br: 'A', tier: 2, row: 2, pick: 'g-a', name: 'Cold Spite', cost: R[2], req: ['g-max'], fx: { gblock: 1 }, text: 'A foe hit you block in full gives 1 more Grudge.' },
    { id: 'g-sw', tree: 'guardian', br: 'A', tier: 2, row: 2, pick: 'g-a', name: 'Spite Wall I', cost: R[2], req: ['g-max'], fx: { block: 1 }, text: 'Start each fight with 1 more block.' },
    { id: 'g-max2', tree: 'guardian', br: 'A', tier: 1, row: 3, col: 0, name: 'Long Memory II', cost: R[3], req: ['g-max'], fx: { grudgeMax: 1 }, text: 'Grudge goes up to 1 more again.' },
    { id: 'g-sw2', tree: 'guardian', br: 'A', tier: 1, row: 3, col: 1, name: 'Spite Wall II', cost: R[3], req: ['g-sw'], fx: { block: 1 }, text: 'Start each fight with 1 more block again.' },
    { id: 'g-cap', tree: 'guardian', br: 'A', tier: 1, row: 4, name: 'Old Wounds', cost: R[4], req: [], any: ['g-cs', 'g-sw'], fx: { grudgeMax: 3 }, text: 'Grudge goes up to 3 more.' },
    { id: 'g-cap2', tree: 'guardian', br: 'A', tier: 1, row: 5, name: 'Deep Wounds', cost: R[5], req: ['g-cap'], fx: { grudgeStart: 1 }, text: 'Each fight starts with Grudge 1 more.' },
    { id: 'g-cap3', tree: 'guardian', br: 'A', tier: 3, row: 5, name: 'Raw Wounds', cost: R[5], req: ['g-cap'], fx: { gbig: 3 }, text: 'A foe hit of 12 or more gives 3 more Grudge.' },   // v1.48.0 gbig: L3 (was L5) bosses hit few and big
    { id: 'g-hp', tree: 'guardian', br: 'B', tier: 1, row: 0, name: 'Thick Hide I', cost: R[0], req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'g-hp2', tree: 'guardian', br: 'B', tier: 1, row: 1, name: 'Thick Hide II', cost: R[1], req: ['g-hp'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'g-thorns', tree: 'guardian', br: 'B', tier: 1, row: 1, name: 'Slow Thorns', cost: R[1], req: ['g-hp'], fx: { thornsSlow: 1 }, text: 'Thorns drop by 1 only every 2nd turn, not every turn.' },
    { id: 'g-qt', tree: 'guardian', br: 'B', tier: 2, row: 2, pick: 'g-b', name: 'Quick Taunt', cost: R[2], req: ['g-hp2'], fx: { tauntCool: 1 }, text: 'Taunt rests 1 turn less.' },
    { id: 'g-sh', tree: 'guardian', br: 'B', tier: 2, row: 2, pick: 'g-b', name: 'Broad Shield', cost: R[2], req: ['g-hp2'], fx: { shieldHi: 1 }, text: 'The Shield takes 1 more: 1\u20134 (Shield+: 1\u20135).' },
    { id: 'g-foot', tree: 'guardian', br: 'B', tier: 1, row: 3, col: 1, name: 'Firm Footing', cost: R[3], req: ['g-thorns'], fx: { block: 1 }, text: 'Start each fight with 1 more block.' },   // v1.74.0: was Braced Shield
    { id: 'g-camp', tree: 'guardian', br: 'B', tier: 2, row: 4, pick: 'g-c', name: 'Camp Rest', cost: R[4], req: [], any: ['g-qt', 'g-sh'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },
    { id: 'g-coin', tree: 'guardian', br: 'B', tier: 2, row: 4, pick: 'g-c', name: 'Spare Coin', cost: R[4], req: [], any: ['g-qt', 'g-sh'], fx: { gold: 10 }, text: 'Start each run with 10 more gold.' },
    { id: 'g-wind', tree: 'guardian', br: 'B', tier: 3, row: 5, col: 0, name: 'Catch Breath', cost: R[5], req: [], any: ['g-camp', 'g-coin'], fx: { winHeal: 1 }, text: 'Heal 1 after each battle won.' },
    // Foe dice round 2: the Sentry Die (dice.js D.sentryOn): a d4 of its own each turn (level 2+), foe dice only.
    { id: 'g-sentry', tree: 'guardian', br: 'B', tier: 1, row: 5, col: 1, name: 'Sentry Die', cost: R[5], req: ['g-foot'], fx: { sentry: 1 }, text: 'From level 2: roll 1 more d4 each turn, the Sentry Die. It only goes on foe dice; cards refuse it.' },
    // Druid (v1.58.0): A the Grove, B kit and health. Perks: bud (the first Grove die each turn also blocks up to n),
    // boost2 (a boost lasts 2 uses; the Owl: 1 more free re-roll), gdice (the Grove takes 1 more die a turn), brim (on a
    // transform, block the pips past the need), rest1 (the Grove rests 1 turn less), twig, seed2, claw3.
    { id: 'd-bud', tree: 'druid', br: 'A', tier: 1, row: 0, name: 'First Bud I', cost: R[0], req: [], fx: { bud: 1 }, text: 'The first die you put in the Grove each turn also blocks up to 1.' },
    { id: 'd-bud2', tree: 'druid', br: 'A', tier: 1, row: 1, name: 'First Bud II', cost: R[1], req: ['d-bud'], fx: { bud: 1 }, text: 'First Bud blocks up to 1 more (2 in all).' },
    { id: 'd-long', tree: 'druid', br: 'A', tier: 1, row: 1, name: 'Long Shape', cost: R[1], req: ['d-bud'], fx: { boost2: 1 }, text: 'A boost lasts 2 uses of its card, not 1 (the Owl: 1 more free re-roll a turn).' },
    { id: 'd-wide', tree: 'druid', br: 'A', tier: 2, row: 2, pick: 'd-a', name: 'Wide Grove', cost: R[2], req: ['d-bud2'], fx: { gdice: 1 }, text: 'The Grove takes 3 dice a turn, not 2.' },
    { id: 'd-brim', tree: 'druid', br: 'A', tier: 2, row: 2, pick: 'd-a', name: 'Brim Over', cost: R[2], req: ['d-bud2'], fx: { brim: 1 }, text: 'When you transform, block the pips past 12.' },
    { id: 'd-art', tree: 'druid', br: 'A', tier: 1, row: 3, col: 1, name: 'Moon Call', cost: R[3], req: ['d-long'], fx: { art: 1 }, text: 'Pocket Acorn shows up more often (an extra pick).' },
    { id: 'd-cap', tree: 'druid', br: 'A', tier: 3, row: 4, name: 'Root Memory', cost: R[5], req: [], any: ['d-wide', 'd-brim'], fx: { rest1: 1 }, text: 'The Grove rests 2 turns after a transform, not 3.' },
    { id: 'd-hp', tree: 'druid', br: 'B', tier: 1, row: 0, name: 'Thick Fur I', cost: R[0], req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'd-hp2', tree: 'druid', br: 'B', tier: 1, row: 1, name: 'Thick Fur II', cost: R[1], req: ['d-hp'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'd-twig', tree: 'druid', br: 'B', tier: 1, row: 1, name: 'Tough Twigs', cost: R[1], req: ['d-hp'], fx: { twig: 1 }, text: 'Twig Fence blocks 1 more.' },
    { id: 'd-seed', tree: 'druid', br: 'B', tier: 2, row: 2, pick: 'd-b', name: 'Spare Seed', cost: R[2], req: ['d-hp2'], fx: { seed2: 1 }, text: 'The Seed works twice a fight.' },
    { id: 'd-claw', tree: 'druid', br: 'B', tier: 2, row: 2, pick: 'd-b', name: 'Long Claw', cost: R[2], req: ['d-hp2'], fx: { claw3: 1 }, text: 'Claw takes 1 lower: 3\u20136 (Claw+: 2\u20136).' },
    { id: 'd-moss', tree: 'druid', br: 'B', tier: 1, row: 3, col: 1, name: 'Soft Moss I', cost: R[3], req: ['d-twig'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },   // v1.74.0: was Rooted Grove
    { id: 'd-moss2', tree: 'druid', br: 'B', tier: 2, row: 4, pick: 'd-c', name: 'Soft Moss II', cost: R[4], req: ['d-moss'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more again.' },
    { id: 'd-coin', tree: 'druid', br: 'B', tier: 2, row: 4, pick: 'd-c', name: 'Spare Coin', cost: R[4], req: ['d-moss'], fx: { gold: 10 }, text: 'Start each run with 10 more gold.' },
    { id: 'd-wind', tree: 'druid', br: 'B', tier: 3, row: 5, name: 'Catch Breath', cost: R[5], req: [], any: ['d-seed', 'd-claw'], fx: { winHeal: 1 }, text: 'Heal 1 after each battle won.' },
    // Magician (v1.70.0): A the hands, B the stage (health, kit). Perks: kFirst (the fight's first turn: more re-rolls), kPair
    // (Pair, Two Pair hit more), kRun (Straight, Flush), kBig (Full House, Four of a Kind), kSecond (v1.82.0: Zone B hits
    // more), kHigh (High Card hits and blocks more), kStage (Pair, Two Pair block more); rr, wup, hp, winHeal.
    { id: 'k-warm', tree: 'magician', br: 'A', tier: 1, row: 0, name: 'Warm-Up', cost: R[0], req: [], fx: { kFirst: 1 }, text: 'The first turn of each fight gets 1 more re-roll.' },
    { id: 'k-pair', tree: 'magician', br: 'A', tier: 1, row: 1, name: 'Sharp Pairs I', cost: R[1], req: ['k-warm'], fx: { kPair: 1 }, text: 'Pair and Two Pair deal 1 more.' },
    { id: 'k-art', tree: 'magician', br: 'A', tier: 1, row: 1, name: 'Chip Call', cost: R[1], req: ['k-warm'], fx: { art: 1 }, text: 'Worn Chip shows up more often (an extra pick).' },
    { id: 'k-run', tree: 'magician', br: 'A', tier: 2, row: 2, pick: 'k-a', name: 'Long Runs', cost: R[2], req: ['k-pair'], fx: { kRun: 1 }, text: 'Straight and Flush deal 1 more.' },
    { id: 'k-big', tree: 'magician', br: 'A', tier: 2, row: 2, pick: 'k-a', name: 'Full Tables', cost: R[2], req: ['k-pair'], fx: { kBig: 1 }, text: 'Full House and Four of a Kind deal 1 more.' },
    { id: 'k-pair2', tree: 'magician', br: 'A', tier: 1, row: 3, col: 0, name: 'Sharp Pairs II', cost: R[3], req: ['k-pair'], fx: { kPair: 1 }, text: 'Pair and Two Pair deal 1 more again.' },
    { id: 'k-cap', tree: 'magician', br: 'A', tier: 3, row: 4, name: 'Second Act', cost: R[5], req: [], any: ['k-run', 'k-big'], fx: { kSecond: 1 }, text: 'Zone B hits 1 more.' },
    { id: 'k-hp', tree: 'magician', br: 'B', tier: 1, row: 0, name: 'Silk Lining I', cost: R[0], req: [], fx: { hp: 1 }, text: '+1 max health.' },
    { id: 'k-hp2', tree: 'magician', br: 'B', tier: 1, row: 1, name: 'Silk Lining II', cost: R[1], req: ['k-hp'], fx: { hp: 1 }, text: '+1 max health more.' },
    { id: 'k-high', tree: 'magician', br: 'B', tier: 1, row: 1, name: 'Top Hat', cost: R[1], req: ['k-hp'], fx: { kHigh: 1 }, text: 'High Card deals 1 more and blocks 1 more.' },
    { id: 'k-rr', tree: 'magician', br: 'B', tier: 2, row: 2, pick: 'k-b', name: 'Quick Shuffle', cost: R[2], req: ['k-hp2'], fx: { rr: 1 }, text: '1 more spare re-roll in every fight (level 3 too).' },
    { id: 'k-guard', tree: 'magician', br: 'B', tier: 2, row: 2, pick: 'k-b', name: 'Smoke Puff I', cost: R[2], req: ['k-hp2'], fx: { kStage: 1 }, text: 'Pair and Two Pair also block 1.' },
    { id: 'k-guard2', tree: 'magician', br: 'B', tier: 1, row: 3, col: 0, name: 'Smoke Puff II', cost: R[3], req: ['k-guard'], fx: { kStage: 1 }, text: 'Pair and Two Pair also block 1 more.' },
    { id: 'k-tip', tree: 'magician', br: 'B', tier: 1, row: 3, col: 1, name: 'Tip Jar I', cost: R[3], req: ['k-high'], fx: { gold: 5 }, text: 'Start each run with 5 more gold.' },   // v1.74.0: was Practised Hands
    { id: 'k-camp', tree: 'magician', br: 'B', tier: 2, row: 4, pick: 'k-c', name: 'Camp Rest', cost: R[4], req: [], any: ['k-guard', 'k-rr'], fx: { camp: 1 }, text: 'Sleeping at a camp heals 1 more.' },
    { id: 'k-rr2', tree: 'magician', br: 'B', tier: 2, row: 4, pick: 'k-c', name: 'Spare Shuffle', cost: R[4], req: [], any: ['k-guard', 'k-rr'], fx: { rr: 1 }, text: '1 more spare re-roll in every fight.' },
    { id: 'k-wind', tree: 'magician', br: 'B', tier: 3, row: 5, col: 0, name: 'Catch Breath', cost: R[5], req: [], any: ['k-camp', 'k-rr2'], fx: { winHeal: 1 }, text: 'Heal 1 after each battle won.' },
    { id: 'k-tip2', tree: 'magician', br: 'B', tier: 1, row: 5, col: 1, name: 'Tip Jar II', cost: R[5], req: ['k-tip'], fx: { gold: 5 }, text: 'Start each run with 5 more gold again.' }
  ];
  // v1.85.0 old saves (tree version M.TV): a box that was split gives its new parts free (M.SPLIT: old id -> new ids;
  // the weapon trees add theirs below), so no player loses power. Tough I-III were +2 each: owning Tough k gives Tough k+1.
  // M.V1_COST: what each box cost before (a respec gives back 70% of what was paid, st.paid; the free parts paid 0).
  M.TV = 2;
  M.SPLIT = { tough1: ['tough2'], tough2: ['tough3'], tough3: ['tough4'], purse: ['purse2'], fire: ['fire2'], guard: ['guard2'], roll: ['roll2'], clean: ['clean2', 'clean3'], up: ['up2'],
    'w-sf': ['w-lf'], 'w-cap': ['w-sim'], 'w-hp': ['w-hp2'], 'w-stew': ['w-stew2'], 'a-cap': ['a-cap2'], 'a-hp': ['a-hp2'], 'a-qt': ['a-snare'],
    'm-ink': ['m-ink2'], 'm-as': ['m-as2'], 'm-hp': ['m-hp2'], 'g-hp': ['g-hp2'], 'g-max': ['g-max2'], 'g-sw': ['g-sw2'], 'g-cap': ['g-cap2', 'g-cap3'],
    'd-hp': ['d-hp2'], 'd-bud': ['d-bud2'], 'd-moss': ['d-moss2'], 'k-hp': ['k-hp2'], 'k-pair': ['k-pair2'], 'k-guard': ['k-guard2'], 'k-tip': ['k-tip2'] };
  M.V1_COST = {"tough1":5,"tough2":10,"tough3":20,"purse":5,"haggle":10,"fire":15,"guard":25,"roll":25,"look":35,"knife":20,"trail":25,"honed":40,"clean":20,"up":60,"w-start":10,"w-max":15,"w-art":10,"w-rg":10,"w-sf":10,"w-cap":10,"w-torch":10,"w-stew":10,"w-hp":5,"w-sh":10,"w-cl":10,"w-wind":10,"a-aim":10,"a-string":10,"a-up":10,"a-two":10,"a-cap":10,"a-duck":10,"a-trap":15,"a-art":10,"a-hp":5,"a-qd":10,"a-qt":10,"a-wind":10,"m-start":10,"m-max":15,"m-art":10,"m-ink":10,"m-ovf":10,"m-cap":10,"m-aura":15,"m-glow":10,"m-hp":5,"m-as":10,"m-hb":10,"m-wind":10,"g-start":10,"g-max":15,"g-art":10,"g-cs":10,"g-sw":10,"g-cap":10,"g-thorns":15,"g-foot":10,"g-sentry":15,"g-hp":5,"g-qt":10,"g-sh":10,"g-wind":10,"d-bud":10,"d-long":15,"d-art":10,"d-wide":10,"d-brim":10,"d-cap":10,"d-twig":10,"d-moss":10,"d-hp":5,"d-seed":10,"d-claw":10,"d-wind":10,"k-warm":10,"k-pair":15,"k-art":10,"k-run":10,"k-big":10,"k-cap":10,"k-high":10,"k-tip":10,"k-hp":5,"k-rr":10,"k-guard":10,"k-wind":10};
  M.V1_WT = [15, 25, 40];   // a weapon tree box by tier, before
  M.TREES = ['common'].concat(D.CLASSES.map(function (k) { return k.id; }), ['pact']);   // v1.33.0 + Pacts
  // Branch names (the UI's headings): class trees and weapon trees.
  M.BRANCHES = {
    warrior: { A: 'Fury', B: 'Kit', S: 'Signature' }, archer: { A: 'Aim', B: 'Kit', S: 'Signature' }, mage: { A: 'Mana', B: 'Aura', S: 'Signature' }, guardian: { A: 'Grudge', B: 'Kit', S: 'Signature' }, druid: { A: 'Grove', B: 'Wild', S: 'Signature' }, magician: { A: 'Hands', B: 'Stage', S: 'Signature' }
  };

  // ---- weapon trees (v1.32.0): one per starting weapon (16), a subtab of its class tab ----
  // tree: the weapon id. Two branches (A, B), each: tier 1, an exclusive pick of two (tier 2, pick '<weapon>-<br>'),
  // a capstone (tier 3, any of the two). Branches are independent (fill both if you like). fx: perks for runs with
  // that weapon only (dice.js reads them as W(s, key), the run's s.wt). Opens once the weapon was used in a run.
  // Node ids: <weapon>-<a|b><1|2|x|y|3>. v1.85.0: a branch whose number splits has a 2nd tier 1 box (<br>2, row 1; the
  // pick needs it): cut from the tier 1 box or the capstone (its 4th item, '1' or '3': old saves that own that box get
  // it free). Costs rise down a branch: M.WT_COST [tier 1, 2nd tier 1, pick, capstone]; a branch of 4 boxes: M.WT_COST4.
  M.WT_COST = [15, 25, 40, 65];
  M.WT_COST4 = [25, 40, 65];
  // [branch name, [tier 1], [X], [Y], [capstone], [2nd tier 1]?]; each node [name, fx, text].
  M.WT = {
    sword: [
      ['Flurry', ['Quick Hands', { per: 1, less: 8 }, 'The Sword takes a 2nd die a turn. Swings after the 1st deal 8 less.'],
        ['Even Pace', { less: -2 }, 'Later swings deal only 5 less.'], ['Guard Swing', { blk: 1 }, 'Every Sword swing also blocks 1.'],
        ['Spin Cut', { per: 1 }, 'The Sword takes a 3rd die a turn.'], ['Steady Hands', { less: -1 }, 'Later swings deal 1 more (7 less).', '1']],
      ['Heavy', ['Keen Edge I', { six: 1 }, 'A 6 on the Sword deals 1 more.'],
        ['Finisher', { low: 1 }, 'The Sword deals 1 more to a foe at half health or less.'], ['Guard Break', { pierce: 5 }, 'A 5 or 6 on the Sword goes through the foe\u2019s guard.'],
        ['Great Blow', { furyX: 0.5, six: 0 }, 'Fury on the Sword counts half again (round down).'], ['Keen Edge II', { six: 1 }, 'A 6 on the Sword deals 1 more again (2 in all).', '1']]
    ],
    dual: [
      ['Rend', ['Triple Cut I', { tri: 1 }, 'A 1 on the Dual Swords hits three times.'],
        ['Deep Cuts', { cor12: 1, corTo: 1 }, 'A 1 gives the foe Corrode 1 if it has none (every hit it takes +1).'], ['Blood Up', { fury: 1 }, 'Each use: Fury +1 for your next attack.'],
        ['Twin Storm', { low: 1 }, 'The Dual Swords deal 1 more to a foe at half health or less.'], ['Triple Cut II', { tri: 1 }, 'A 2 on the Dual Swords hits three times too.', '1']],
      // v1.39.0 (#10): the Heavy Hilt curse is gone; Light Hilt (no curse) became Blade Fence, Cross Guard blocks 1 (was 2).
      ['Fence', ['Blade Fence', { blk: 1 }, 'Every Dual Swords use also blocks 1 (any die they take: 1\u20134, more with Wide Grip).'],
        ['Cross Guard', { blk: 1 }, 'Each use also blocks 1 more.'], ['Wide Grip', { hi: 1 }, 'The Dual Swords take 1 more: 1\u20135 (++: 1\u20136). A 5 or 6: the 2nd hit deals 1 less.'],
        ['Parry', { parry: 1 }, 'Each foe hit you block (even in part) costs the foe 1.']]
    ],
    long: [
      // v1.32.1: Quick Return was tier 1 (every other turn a full dodge); now a pick, and its throw turn is a leap.
      ['Javelin', ['Heavy Tip I', { throw: 2 }, 'A throw deals 2 more (8, not 6).'],
        ['Quick Return', { back: -1, leap: 1 }, 'A thrown Long Sword is back 5 turns later, not 6. But it is a leap: each hit that turn still deals \u00bc (round up), and block does not help.'],
        ['Long Throw', { throw: 4 }, 'A throw deals 4 more again.'],
        ['Daze', { tweak: 3, throw: 3 }, 'A throw deals 3 more and leaves the foe Dazed 3: its hits deal 30% less.'], ['Heavy Tip II', { throw: 2 }, 'A throw deals 2 more again (10).', '1']],
      ['Stance', ['Wide Stance I', { tot: 1 }, 'Deal + block add up to 1 more.'],
        ['High Guard', { blk: 2, add: 2 }, 'The Long Sword blocks 2 more and deals 2 more.'], ['Low Cut', { add: 4 }, 'The Long Sword deals 4 more.'],
        ['Two Stances', { per: 1, add: 3 }, 'The Long Sword takes 2 dice a turn and deals 3 more.'], ['Wide Stance II', { tot: 1 }, 'Deal + block add up to 1 more again (2 in all).', '1']]
    ],
    fire: [
      ['Inferno', ['Dry Wood', { fireMax: 1 }, 'Burn goes up to 6, not 5.'],
        ['Blaze Up', { fireMax: 1 }, 'Burn goes up to 7.'], ['Deep Burn', { burnX: 0.2 }, 'Burn deals a fifth more when it ticks (round down).'],
        ['Embers', { embers: 1 }, 'A foe that dies burning passes a quarter of its burn to the next foe.']],
      ['Blaze', ['Flame Lick', { hit: 1 }, 'The Fire Sword also hits for 1.'],
        ['Flash Point', { spillX: 0.5 }, 'The hit past the burn cap deals half again as much (round down).'], ['Heat Ward', { blk: 1 }, 'The Fire Sword also blocks 1.'],
        ['Ember Guard', { blk: 1 }, 'The Fire Sword also blocks 1 more.']]
    ],
    short: [
      ['Volley', ['Pin Shot', { pin: 1, pinAt: 5 }, 'The 1st shot each turn, if a 5 or more, leaves the foe Dazed 1.'],
        ['Light Draw', { hi: 1, five: 2 }, 'The Short Bow takes a 5 too; it deals 1.'], ['Extra Arrow', { per: 1, blk1: 1 }, 'One more shot a turn, and the 1st shot each turn blocks 1.'],
        ['Rising Shots', { at: 6, atAdd: 1 }, 'A shot of 6 deals 1 more.']],
      ['Skirmish', ['Hit and Run', { blk1: 1, blk1Lo: 2 }, 'The 1st shot each turn, if a 1 or 2, also blocks 1.'],
        ['Barbs', { cor12: 1, corTo: 1 }, 'A 1 shot gives the foe Corrode 1 if it has none.'], ['Sidestep', { evade4: 3 }, 'Three times a fight, a 4 shot also Ducks one hit of the next move.'],
        ['Calm Shot', { aim: 1 }, 'An aimed die on the Short Bow deals 1 more.']]
    ],
    longbow: [
      ['Big Draw', ['Heavy String', { full: 1 }, 'A 3-die shot deals 1 more.'],
        ['Full Draw', { full: 2 }, 'A 3-die shot deals 2 more again.'], ['Quick Draw', { single: 1 }, 'The 1st die of a shot deals 1 more.'],
        ['Through Shot', { pierce: 1 }, 'The 1st die of a Long Bow shot goes through the foe\u2019s guard.']],
      ['Hunter', ['Ready Nock', { nock: 1 }, 'Nock gives the Long Bow 1 more.'],
        ['Bleeding Arrow', { cor: 1, corTo: 1 }, 'A shot gives the foe Corrode 1 if it has none.'], ['Pinning Arrow', { weak10: 3 }, 'A shot of 8 or more leaves the foe Dazed 3.'],
        ['Quiver of Four', { per: 1 }, 'A shot takes 1 more die.']]
    ],
    cross: [
      ['Bolts', ['Oiled Crank', { nocrank: 1 }, 'No Slow Crank curse.'],
        ['Heavy Bolt', { six: 1 }, 'A 6 on the Crossbow deals 1 more.'], ['Light Bolt', { lo: 1, six: 1 }, 'The Crossbow takes 1 lower (3\u20136, +: 2\u20136), and a 6 deals 1 more.'],
        ['Second Bolt', { per: 1, perOff: 1, less: 10 }, 'Every other turn (turns 1, 3, 5...) the Crossbow takes 2 dice; the 2nd deals 10 less.']],
      ['Hunter', ['Steady Aim', { aim: 1 }, 'An aimed die on the Crossbow deals 1 more.'],
        ['Pinning Bolt', { pin: 1, pinAt: 1 }, 'The 1st bolt each turn leaves the foe Dazed 1.'], ['Barbed Bolt', { cor: 1, corTo: 1 }, 'A bolt gives the foe Corrode 1 if it has none.'],
        ['Last Bolt', { low: 1 }, 'The Crossbow deals 1 more again to a foe at half health or less (2 in all).'], ['Low Bolt', { low: 1 }, 'The Crossbow deals 1 more to a foe at half health or less.', '3']]
    ],
    acid: [
      ['Corrosion', ['Strong Acid I', { corMax: 1 }, 'Corrode goes up to 6, not 5.'],
        ['Eat Through', { pierce: 1, low: 0 }, 'Acid Bow shots go through the foe\u2019s guard.'], ['Acid Pool', { pool: 1 }, 'At the end of your turn the foe takes half its Corrode.'],
        ['Dissolve', { cor: 1, corFirst: 1 }, 'The 1st shot each turn gives Corrode +1 more.'], ['Strong Acid II', { corMax: 1 }, 'Corrode goes up to 7 (Etch Drip++: 9).', '1']],
      ['Venom', ['Sharp Tip', { at: 5, atAdd: 1 }, 'An Acid Bow shot of 5 or 6 deals 1 more.'],
        ['Weakening Acid', { weakC: 1, weakCAt: 5 }, 'A shot on a foe with Corrode 5+ leaves it Dazed 1.'], ['Fumes', { blk1: 1 }, 'The 1st shot each turn also blocks 1.'],
        ['Twin Vials', { per: 1, perOff: 1, less: 3 }, 'Every other turn (turns 1, 3, 5...) the Acid Bow takes 2 dice; the 2nd deals 3 less.']]
    ],
    oak: [
      ['Growth', ['Deep Roots I', { manaMax: 2 }, 'Mana goes up to 2 more.'],
        ['Sap Flow', { low12: 1 }, 'A 1 or 2 in the well gives 1 more mana.'], ['Oak Hide', { bark1: 2 }, 'A 1 in the well also gives 2 Aura.'],
        ['Old Growth', { mstart: 3 }, 'Start each fight with 3 more mana.'], ['Deep Roots II', { manaMax: 1 }, 'Mana goes up to 1 more again (3 in all).', '1']],
      ['Mixed', ['Frost Bark', { lanceCost: 2 }, 'Frost Lance costs 2 less.'],
        ['Deep Frost', { lanceChill: 2 }, 'Frost Lance gives Chill +3, not +1.'], ['Static Lance', { lanceShock: 1 }, 'Frost Lance also gives Shock +1.'],
        ['Storm Oak', { lanceChill: 1 }, 'Frost Lance gives Chill +1 more.']]
    ],
    firestaff: [
      ['Pyre', ['Hot Coals', { fireMax: 1 }, 'Burn goes up to 6, not 5.'],
        ['Big Fireball', { fbAdd: 3 }, 'Fireball deals 3 more.'], ['Quick Fireball', { fbNeed: 1 }, 'Fireball needs 1 less mana.'],
        ['Coal Bed', { fireMax: 1 }, 'Burn goes up to 1 more.']],
      ['Fire Coat', ['Thick Coat I', { coatAura: 2 }, 'Fire Coat gives 2 more Aura.'],
        ['Hot Coat', { coatBurn: 3, coatAura: 1 }, 'Fire Coat burns 3 more when the foe attacks and gives 1 more Aura.'], ['Ember Coat', { coatCost: 2 }, 'Fire Coat costs 2 less.'],
        ['Coat of Flames', { coatPer: 1 }, 'Fire Coat: 3 casts a turn.'], ['Thick Coat II', { coatAura: 1 }, 'Fire Coat gives 1 more Aura again (3 in all).', '1']]
    ],
    rune: [
      ['Frost', ['Deep Cold', { chillMax: 1 }, 'Chill goes up to 5.'],
        ['Cold Bite', { bite: 1 }, 'At the end of your turn the foe takes 1 for each 2 Chill.'], ['Cold Grip', { handChill: 3 }, 'Cold Hand gives Chill +4, not +1.'],
        ['Sharp Frost', { lancePer: 1 }, 'Frost Lance deals 1 more for each Chill.']],
      ['Runes', ['Rune Ward I', { wardAdd: 2 }, 'Ward gives 2 more Aura.'],
        ['Cheap Ward', { wardCost: 2, wardAdd: 1 }, 'Ward costs 2 less and gives 1 more Aura.'], ['Frost Skin', { wardChill: 3, wardAdd: 4 }, 'Ward also gives Chill +3 and 4 more Aura.'],
        ['Cold Aura', { auraChill: 2 }, 'A foe hit that meets your Aura gives it Chill +2 (once a turn).'], ['Rune Ward II', { wardAdd: 2 }, 'Ward gives 2 more Aura again (4 in all).', '1']]
    ],
    storm: [
      ['Lightning', ['Live Wire', { joltAdd: 1 }, 'Jolt deals 1 more.'],
        ['Held Charge', { keepShock: 1 }, 'A third of your Shock (round down) stays for next turn.'], ['Chain Arc', { arcHits: 1 }, 'At Shock 5 or more, Arc hits three times, not twice.'],
        ['Storm Ward', { wardAdd: 1 }, 'Ward gives 1 more Aura.']],
      ['Blood', ['Thick Blood', { bloodMax: 1 }, 'Blood Price: 2 a turn at most, not 3.'],
        ['Blood Rite', { bloodAura: 3 }, 'Each Blood Price you pay gives 3 Aura.'], ['Blood Mana', { bloodMana: 2 }, 'Each Blood Price you pay gives 2 mana.'],
        ['Blood Debt', { bloodHit: 1 }, 'Each Blood Price you pay hits the foe for 1 more (2 in all).'], ['Blood Sting', { bloodHit: 1 }, 'Each Blood Price you pay also hits the foe for 1.', '3']]
    ],
    tower: [
      ['Wall', ['Light Plate', { noplate: 1 }, 'No Heavy Plate curse.'],
        ['Bulwark', { blk: 1 }, 'The Tower Shield blocks 1 more.'], ['Spiked Wall', { thorns: 2, blk: 1 }, 'The Tower Shield gives Thorns +2 more and blocks 1 more.'],
        ['Fortress', { keep: 1 }, 'A turn you use it: block left after the foe\u2019s move stays (6 at most).']],
      ['Counter', ['Shield Edge', { hit: 1 }, 'The Tower Shield also hits for 1.'],
        ['Grudge Wall', { ghalf: 1 }, 'It also hits for a quarter of your Grudge (you keep it).'], ['Low Wall', { lo: 1, blk: 2 }, 'The Tower Shield takes 1 lower (3\u20136, +: 2\u20136) and blocks 2 more.'],
        ['Twin Walls', { per: 1, perOff: 1, less: 5 }, 'Every other turn (turns 1, 3, 5...) the Tower Shield takes 2 dice; the 2nd blocks 5 less.']]
    ],
    spiked: [
      ['Thorns', ['Long Spikes I', { thornsMax: 1 }, 'Thorns go up to 1 more.'],
        ['Deep Spikes', { thorns: 0, blk: 1 }, 'The Spiked Shield blocks 1 more.'], ['Sting Back', { thornsX: 1 }, 'The 1st foe hit each turn meets 1 more Thorn.'],
        ['Iron Briar', { noFadeT: 1 }, 'Thorns do not drop.'], ['Long Spikes II', { thornsMax: 1 }, 'Thorns go up to 1 more again (2 in all).', '1']],
      ['Guard', ['Wide Shield', { hi: 1 }, 'The Spiked Shield takes 1\u20134 (++: 1\u20135).'],
        ['Firm Stand', { blk: 1 }, 'The Spiked Shield blocks 1 more.'], ['Barbed Rim', { hit: 1, thorns: 1 }, 'The Spiked Shield also hits for 1 and gives Thorns +1 more.'],
        ['Double Spike', { per: 1 }, 'The Spiked Shield takes 2 dice a turn.']]
    ],
    mace: [
      ['Wrath', ['Long Grudge I', { grudgeMax: 2 }, 'Grudge goes up to 2 more.'],
        ['Keep Some', { keepHalf: 1 }, 'The Mace keeps half your Grudge (round down).'], ['Heavy Head', { gX: 1 }, 'The Mace deals 1 more for each 2 Grudge it spends.'],
        ['Rage Start', { gstart: 2 }, 'Start each fight with Grudge 2 more.'], ['Long Grudge II', { grudgeMax: 1 }, 'Grudge goes up to 1 more again (3 in all).', '1']],
      ['Bruiser', ['Iron Cap', { six: 1 }, 'A 6 on the Mace deals 1 more.'],
        ['Stun Blow', { weak12: 2 }, 'A Mace hit of 10 or more leaves the foe Dazed 2.'], ['Brace Swing', { blk: 1 }, 'The Mace also blocks 1.'],
        ['Second Swing', { per: 1, less: 4 }, 'The Mace takes 2 dice a turn; the 2nd deals 4 less.']]
    ],
    bash: [
      ['Shove', ['Hard Shove', { shove6: 1 }, 'A shove of 6 or more deals 1 more.'],
        ['Firm Grip', { spend: 0.15 }, 'Only 35% of your block is used up, not half.'], ['Spiked Edge', { thorns: 1 }, 'Each shove gives Thorns +1.'],
        ['Shield Rush', { shove6: 1 }, 'A shove of 6 or more deals 1 more again.']],
      ['Pile Up', ['Wide Shove', { hi: 1 }, 'The Shove Shield takes 1\u20134 (+: 1\u20135).'],
        ['Stack Up', { blk: 1 }, 'The Shove Shield blocks 1 more.'], ['Grudge Shove', { ghalf: 1 }, 'It also hits for a quarter of your Grudge (you keep it).'],
        ['Held Wall', { keep: 1 }, 'A turn you use it: block left after the foe\u2019s move stays (6 at most).']]
    ],
    // v1.58.0 Druid beasts. Keys: bAtk / bBlk (the boost deals / blocks more), restDie (the Grove takes that many dice while it
    // rests: the pips wait), rest1, owlRR, owlDice (the Owl's turn: more dice), firstX2 (the first Grove die each fight
    // counts double), emberG (each Grove die burns the foe), and the on-transform keys of D.PATHS (+ otBlk: block, otHeal: heal).
    bear: [
      ['Hide', ['Thick Pelt I', { bBlk: 1 }, 'Bear boosts block 1 more.'],
        ['Den Grove', { restDie: 1 }, 'The Grove takes 1 die a turn while it rests (its pips wait for it to open).'], ['Slow Heart', { otBlk: 4 }, 'When you transform, block 4.'],
        ['Waking Bear', { rest1: 1 }, 'The Grove rests 1 turn less.'], ['Thick Pelt II', { bBlk: 1 }, 'Bear boosts block 1 more again (2 in all).', '1']],
      ['Maul', ['Heavy Paw I', { bAtk: 1 }, 'Bear boosts deal 1 more.'],
        ['Big Paws', { bAtk: 1 }, 'Bear boosts deal 1 more again.'], ['Crush', { otWeak: 1 }, 'When you transform, the foe is Dazed 1.'],
        ['War Growl', { otWeak: 1 }, 'When you transform, the foe is Dazed 1 (it adds to Crush).'], ['Heavy Paw II', { bAtk: 1 }, 'Bear boosts deal 1 more (2 in all).', '1']]
    ],
    wolf: [
      ['Pack', ['Snap', { bAtk: 1 }, 'Wolf boosts deal 1 more a hit.'],
        ['Pack Call', { otBlk: 3 }, 'When you transform, block 3.'], ['Long Run', { rest1: 1 }, 'The Grove rests 1 turn less.'],
        ['Howl Back', { otDie: 1 }, 'When you transform, block 1 for each die put in the Grove.']],
      ['Hunt', ['Scent', { otCor: 1 }, 'When you transform, the foe gets Corrode 1.'],
        ['Red Trail', { otBurn: 2 }, 'When you transform, the foe burns 2.'], ['Lunge', { firstX2: 1 }, 'The first die you put in the Grove each fight counts double.'],
        ['Feast', { otHeal: 1 }, 'When you transform, heal 1 more (2 in all).'], ['Small Feast', { otHeal: 1 }, 'When you transform, heal 1.', '3']]
    ],
    wyvern: [
      ['Fire', ['Hot Scales', { fireMax: 1 }, 'Burn goes up to 4 (Breath++: 6).'],
        ['Fire Skin', { otImm: 1 }, 'When you transform, no Weak or Clumsy on you until the Grove opens.'], ['Hot Ash', { emberG: 1 }, 'Each die you put in the Grove burns the foe 1.'],
        ['Ember Grove', { otBurn: 1 }, 'When you transform, the foe burns 1 more (2 in all).'], ['Warm Grove', { otBurn: 1 }, 'When you transform, the foe burns 1.', '3']],
      ['Wing', ['Glide', { missFull: 1 }, 'A boosted block card makes the next foe hit miss, not deal half.'],
        ['Tail Lash', { otWeak: 2 }, 'When you transform, the foe is Dazed 2.'], ['Updraft', { bAtk: 1 }, 'Wyvern boosts deal 1 more.'],
        ['Sky Grove', { rest1: 1 }, 'The Grove rests 1 turn less.']]
    ],
    owl: [
      ['Sight', ['Clear Eye', { owlRR: 1 }, 'The Owl gets 1 more free re-roll a turn.'],
        ['Night Watch', { owlDie: 1 }, 'As the Owl, roll 1 more die a turn.'], ['Still Gaze', { otHeal: 3 }, 'When you become the Owl, heal 3.'],
        ['Quick Owl', { owlDice: 1 }, 'The turn you become the Owl, roll 1 more die again (2 in all).'], ['Early Wings', { owlDice: 1 }, 'The turn you become the Owl, roll 1 more die.', '3']],
      ['Talon', ['Silent Wing I', { otDie: 1 }, 'When you become the Owl, block 1 for each die put in the Grove.'],
        ['Swoop', { otCor: 2 }, 'When you become the Owl, the foe gets Corrode 2.'], ['Night Eyes', { otBurn: 3 }, 'When you become the Owl, the foe burns 3.'],
        ['Early Owl', { firstX2: 1 }, 'The first die you put in the Grove each fight counts double.'], ['Silent Wing II', { otDie: 1 }, 'Silent Wing blocks 1 more for each die (2 in all).', '1']]
    ],
    // v1.70.0 the Magician's one subclass (dice.js D.handEval reads these).
    hands: [
      ['Odds', ['Ember Odds', { oddX: 1 }, 'An odd Pair burns 1 more.'],
        ['Ash Card', { highBurn: 1 }, 'High Card also burns 1.'], ['Two Fires', { twoX: 1 }, 'Two Pair deals 1 more.'],
        ['Bonfire', { fireMax: 1 }, 'Burn goes up to 6.']],
      ['Evens', ['Iron Evens', { evenBlk: 1 }, 'Even Pairs and even Flushes block 1 more.'],
        ['Long Weak', { weakX: 1 }, 'An even Pair also makes the foe Dazed 1.'], ['Wall of Three', { threeBlk: 2 }, 'Three of a Kind also blocks 2.'],
        ['Grand Four', { fourHeal: 1 }, 'Four of a Kind also heals 1 more (2 in all).'], ['Small Four', { fourHeal: 1 }, 'Four of a Kind also heals 1.', '3']]
    ],
    // v1.94.0 the Armsmaster (secret Magician subclass; dice.js reads these as W(s, key)). README-v2.1 §6, as its own tree:
    // the Magician tree stays the Cardician's. uHit: every hit +1; uOpen: the fight's first hit; uSec: the 2nd hit a turn;
    // uWeak: the foe starts Weak; uGuard: block on turn 1; uTrap: the first foe hit of 5+ past block misses; uBlk: the first
    // block a turn; uFin: the Finale more; uCards: 1 more Temper pick in battle rewards.
    arms: [
      ['Strikes', ['Sharp Hands I', { uHit: 1 }, 'Every hit you deal is 1 more.'],
        ['Sharp Hands II', { uHit: 1 }, 'Every hit is 1 more again (2 in all).'], ['Grand Finale', { uFin: 2 }, 'The form that ends a box\u2019s cycle hits and blocks 2 more (Finale +5).'],
        ['Encore Hit', { uSec: 2 }, 'Your 2nd hit each turn deals 2 more.'], ['Opening Act', { uOpen: 3 }, 'Your first hit of each fight deals 3 more.', '1']],
      ['Cover', ['Guard Up', { uGuard: 3 }, 'Block 3 on turn 1 of each fight.'],
        ['Trapdoor', { uTrap: 1 }, 'Once a fight, the first foe hit of 5 or more past your block misses.'], ['Smoke Puff', { uBlk: 1 }, 'Your first block each turn is 1 more.'],
        ['Keen Eye', { uCards: 1 }, 'Battle rewards show 1 more Temper pick.'], ['Snare Net', { uWeak: 1 }, 'Each foe starts Dazed 1.', '1']]
    ]
  };
  // ---- pacts (v1.33.0): strong, each with a downside. The Pacts tab of the hero tree; hold M.PACT_MAX at most ----
  // A pact you hold is on in every run it fits (fits: classes / weapons; none = every class). A pact whose downside
  // only costs some builds fits only them (Small Change: big-dice weapons). fx: the run's s.pact (dice.js P(s, key)):
  //   hit: every hit +n (f.glass); hpCut: max health less; chain: top-face dice roll more (a turn at most), 1s cost 1;
  //   heavy / fewer: each die 1 higher / dice fewer; rr / rrHurt: re-rolls a fight / health a re-roll; corner: hits at half
  //   health or less +n, above it -1 (gold / camp: gold x(1 + n), camp sleep less: no pact uses them now); bond / bondCut: two-dice cards +n / one-die attacks -n; small: +1 die,
  //   two d6 become d4; spellCut / wellPer: spells cost less / the well's dice a turn; thornsX / blockCut: Thorns x(1 + n) /
  //   block less; fury: each Fury stack +n.
  M.PACT_COST = 30;
  M.PACT_MAX = 2;
  M.BIG_DICE = ['sword', 'fire', 'longbow', 'cross', 'tower', 'mace'];
  M.PACTS = [
    { id: 'p-glass', name: 'Glass Heart', fx: { hit: 1, hpCut: 12 }, up: 'Every hit you deal is 1 more.', down: 'Max health \u221212.' },
    { id: 'p-chain', name: 'Chain Roll', fx: { chain: 2, chainOnes: 2 }, up: 'A die on its top face (6; a d4: 4) rolls 1 more die (2 a turn at most). The Magician: a 10 in the turn\u2019s roll gives 1 more re-roll.', down: 'A turn you roll two or more 1s costs 1 health (the Magician: three or more 1s in the turn\u2019s roll).' },
    { id: 'p-heavy', name: 'Heavy Dice', fx: { heavy: 1, fewer: 1 }, up: 'Each die rolls 1 higher (the top face stays top).', down: 'You roll 1 die fewer each turn (the Magician: 1 re-roll a turn, not 2).' },
    { id: 'p-paid', name: 'Paid Rolls', fx: { rr: 3, rrHurt: 1 }, up: '3 more re-rolls in every fight (level 3 too).', down: 'Each re-roll costs 1 health.' },
    { id: 'p-corner', name: 'Cornered', fx: { corner: 1, cornerDown: 2 }, up: 'At half health or less, every hit you deal is 1 more.', down: 'Above half health, every hit you deal is 2 less.' },
    { id: 'p-bond', name: 'Twin Bond', cls: ['warrior', 'archer', 'guardian', 'druid'], fx: { bond: 2, bondCut: 1 }, up: 'Two-dice cards count 2 more.', down: 'One-die attack cards (not your weapon) deal 1 less.' },
    { id: 'p-small', name: 'Small Change', weapons: M.BIG_DICE, fx: { small: 1 }, up: '+1 die.', down: 'Two of your d6 become d4 (1\u20134).' },
    // v1.70.0 the Magician's pact (dice.js D.HAND.wager, D.handRR).
    { id: 'p-wager', name: 'Heavy Wager', cls: ['magician'], fx: { wager: 1 }, up: 'Three of a Kind or better deals half again.', down: '1 re-roll a turn, not 2.' },
    // Foe dice round 2: locked until you own the Guardian's Sentry Die box (needBox; no run challenge).
    // v1.85.0 the shop's pact (user pick): 3 item types into a run, at full strength; no Herbs (dice.js D.herbMax).
    { id: 'p-pack', name: 'Packrat', fx: { pack: 1, noHerb: 1 }, up: 'Carry 3 shop item types into a run, not 2 (still 2 of each).', down: 'No Herbs in a run: none to start, none to find. A Herbs reward is +5 max health instead.' },
    { id: 'p-sentry', name: 'Sentry Oath', cls: ['warrior', 'archer', 'mage', 'druid', 'magician'], fx: { sentry: 1, noDie: 1 }, up: 'From level 2: the Sentry Die in every fight (1 more d4 each turn, foe dice only).', down: 'Dice you gain are d4s (the Mage and the Magician: you never gain a die).' }
  ];
  // ---- v1.87.0 signature boxes (pacts round 2, design offline-apps-design/research-pacts/ROUND2.md c2): each class tree has
  // one locked box, its Great power (Wild Fury, Thorn Oath, Lean Spells and Feral Oath moved out of the pact list; Volley
  // and the Magician's box are new). It opens with a task done as a DIFFERENT class (by), then costs Pips like a box and
  // takes no pact slot. Ids kept from the pacts, so a save that held or opened one owns or opens the box (no loss).
  // fx: read by dice.js as pact perks (P(s, key), M.pperks). Tasks: s.ach.sig[id], set in the run by dice.js (D.sigDone).
  M.SIG_COST = 30;
  M.OATH_X = 3;   // v1.132.0 (default x3 until the user picks; x4 or x2 is this one line) Thorn Oath: Thorns hit this many times as hard (pact fx thornsX = M.OATH_X - 1)
  M.SIGS = [
    { id: 'p-wild', cls: 'warrior', by: 'guardian', name: 'Wild Fury', fx: { fury: 4, hpCut: 6 }, up: 'Each Fury stack deals 4 more.', down: 'Max health \u22126.',
      task: 'As the Guardian, fill your Grudge to 10 or more 3 times in one run.' },
    { id: 'p-volley', cls: 'archer', by: 'mage', name: 'Volley', fx: { volley: 4, hpCut: 4 }, up: 'Each hit after your first in a turn deals 4 more.', down: 'Max health \u22124.',
      task: 'As the Mage, land 5 spell hits in one turn (level 3 or up; an Arc that hits twice counts 2).' },
    { id: 'p-lean', cls: 'mage', by: 'druid', name: 'Lean Spells', fx: { spellCut: 1, wellPer: 2 }, up: 'Spells cost 1 less (not all-mana spells).', down: 'Your well takes 2 dice a turn at most.',
      task: 'As the Druid, fill the Grove twice in one fight (transform twice).' },
    // v1.132.0 Thorn Oath: Thorns xM.OATH_X (the user's pact number; x3 or x2 is a one-line change of M.OATH_X).
    { id: 'p-oath', cls: 'guardian', by: 'warrior', name: 'Thorn Oath', fx: { thornsX: M.OATH_X - 1, blockCut: 1 }, up: 'Thorns hit ' + M.OATH_X + ' times as hard.', down: 'Every block you gain is 1 less.',
      task: 'As the Warrior, win a fight after taking 8 or more hits in it (level 3 or up).' },
    { id: 'p-feral', cls: 'druid', by: 'magician', name: 'Feral Oath', fx: { formHeal: 3, grove: 4 }, up: 'Each transform heals 3.', down: 'The Grove needs 16 pips, not 12.',
      task: 'As the Magician, heal 10 or more in one fight (level 2 or up).' },
    { id: 'p-billing', cls: 'magician', by: 'archer', name: 'Top Billing', fx: { kRank: 1.5 }, up: 'Bigger hands hit more: Pair +1, Two Pair +3, Three of a Kind +4, Flush +6, Straight +7, Full House +9, Four of a Kind +10.', down: 'None.',
      task: 'As the Archer, Aim on every turn of a boss fight but the last (level 3 or up).' }
  ];
  M.SIG_BOX = {};
  M.SIGS.forEach(function (x) { M.SIG_BOX[x.cls] = x.id; });
  // ---- pact challenges (v1.38.0): each pact is locked until its challenge is done; then it still costs Pips to hold ----
  // st.ach: { pact id: count }; done at count >= need. A run counts once, when it ends (M.achRun), and only a run from
  // v1.38.0 on (s.ach: what it did, kept by dice.js); Zen and the tutorial count for none. A pact held from before stays held.
  // s.ach keys: die (an extra die taken: Big / Small Die, Pebble Pouch, Early Die), hurt (health lost on floor 1 or 2),
  // sleep (a camp sleep), chest (a chest room taken), buy (gold paid at a camp), spells (most spells in one turn),
  // bossT (fewest turns a boss took), low (a boss beaten at 3 health or less).
  M.CHAIN_TURNS = 1;   // Chain Roll: a boss in this many turns. 1 is in reach: the bot (Storm Well, full legal tree, L3) does it on floor 1
  function won(s) { return !!(s.over && s.over.won); }
  function l5t(s) { return s.level === D.TOP && M.threatPts(s.thrPick) >= 2; }   // v1.89.0: level 3 (was 5)
  M.ACH = [
    { id: 'p-heavy', need: 1, lbl: 'Done', text: 'Win level 3 as the Warrior with 2+ threat points, and never take an extra die (no Big or Small Die, Pebble Pouch or Early Die).', test: function (s, a) { return won(s) && s.cls === 'warrior' && l5t(s) && !a.die; } },
    { id: 'p-bond', need: 8, lbl: 'Archer L3+ wins', text: 'Win level 3 or up as the Archer, 8 times.', test: function (s, a) { return won(s) && s.cls === 'archer' && s.level >= 3; } },
    { id: 'p-chain', need: 1, lbl: 'Done', text: 'Beat a floor boss in ' + (M.CHAIN_TURNS === 1 ? 'one turn' : M.CHAIN_TURNS + ' turns') + ' (level 3 or up).', test: function (s, a) { return s.level >= 3 && (a.bossT || 99) <= M.CHAIN_TURNS; } },
    { id: 'p-corner', need: 1, lbl: 'Done', text: 'Beat a boss with 3 health or less left.', test: function (s, a) { return !!a.low; } },
    { id: 'p-glass', need: 1, lbl: 'Done', text: 'Win level 3 with no camp sleep and no chest room.', test: function (s, a) { return won(s) && s.level >= 3 && s.level !== D.ZEN && !a.sleep && !a.chest; } },
    { id: 'p-paid', need: 1, lbl: 'Done', text: 'Win a run without paying gold for a camp upgrade.', test: function (s, a) { return won(s) && !a.buy; } },
    { id: 'p-wager', need: 1, lbl: 'Done', text: 'As the Magician, play a Straight, a Flush, a Full House and a Four of a Kind in one fight (level 2 or up).', test: function (s, a) { return s.cls === 'magician' && s.level >= 2 && (a.hands || 0) >= 4; } },
    // Foe dice round 2: Sentry Oath opens with a tree box, not a run (box: owned in st.own).
    { id: 'p-sentry', need: 1, lbl: 'Sentry Die box', box: 'g-sentry', text: 'Own the Guardian\u2019s Sentry Die box (Guardian tree, Firm Footing side).', test: function () { return false; } },
    // v1.85.0 Packrat suits the Guardian best (block and Thorns, few heals); its challenge is the Mage's.
    { id: 'p-pack', need: 1, lbl: 'Done', text: 'As the Mage, win level 2 or up and use 3 shop items in that run.', test: function (s, a) { return won(s) && s.cls === 'mage' && s.level >= 2 && (a.items || 0) >= 3; } },
    { id: 'p-small', need: 3, lbl: 'Runs ended with 100+ gold', text: 'End 3 runs (won or lost) with 100 gold or more.', test: function (s, a) { return (s.gold || 0) >= 100; } }
  ].concat(M.SIGS.map(function (x) { return { id: x.id, need: 1, lbl: 'Task', sig: true, text: x.task, test: function (s, a) { return !!(a.sig && a.sig[x.id]); } }; }));
  M.ach = function (id) { for (var i = 0; i < M.ACH.length; i++) if (M.ACH[i].id === id) return M.ACH[i]; return null; };
  M.achN = function (st, id) { var a = M.ach(id); if (a.box) return st.own && st.own.indexOf(a.box) >= 0 ? 1 : 0; return Math.min(a.need, (st.ach && st.ach[id]) || 0); };
  M.achDone = function (st, id) { var a = M.ach(id); return !a || M.achN(st, id) >= a.need; };
  // 'Archer L3+ wins: 5/8'
  M.achProgress = function (st, id) { var a = M.ach(id); return a.lbl + ': ' + M.achN(st, id) + '/' + a.need; };
  // A run that ended: count it for each challenge it meets (not done yet). Returns { got: [ids counted], done: [ids now done] }.
  M.achRun = function (st, s) {
    var out = { got: [], done: [] };
    if (!s || !s.ach || typeof s.ach !== 'object' || s.tut || s.level === D.ZEN || !s.over) return out;
    st.ach = st.ach || {};
    M.ACH.forEach(function (a) {
      if (a.box || M.achDone(st, a.id) || !a.test(s, s.ach)) return;
      st.ach[a.id] = M.achN(st, a.id) + 1;
      out.got.push(a.id);
      if (M.achDone(st, a.id)) out.done.push(a.id);
    });
    return out;
  };
  // Retry fight (the run is back on): take back what achRun counted, except a challenge it finished (that stays done).
  M.achUndo = function (st, ids) {
    (ids || []).forEach(function (id) { if (M.ach(id) && !M.achDone(st, id) && st.ach[id] > 0) st.ach[id]--; });
  };
  M.PACTS.forEach(function (p) {
    p.tree = 'pact'; p.cost = M.PACT_COST; p.req = [];
    p.text = p.up + ' But: ' + p.down.charAt(0).toLowerCase() + p.down.slice(1);
    M.NODES.push(p);
  });
  // The signature boxes: one per class tree, its own branch 'S' (the tree screen: under A and B).
  M.SIGS.forEach(function (x) {
    M.NODES.push({ id: x.id, tree: x.cls, br: 'S', sig: true, by: x.by, row: 0, name: x.name, cost: M.SIG_COST, req: [], fx: x.fx, up: x.up, down: x.down,
      text: x.up + (x.down === 'None.' ? '' : ' But: ' + x.down.charAt(0).toLowerCase() + x.down.slice(1)) });
  });
  M.isSig = function (n) { return !!(n && n.sig); };
  // 'Signature boxes open: 2/6' (Stats, the tree).
  M.sigOpen = function (st) { return M.SIGS.filter(function (x) { return M.achDone(st, x.id); }).length; };
  // Does pact p fit a run of class cls with weapon w?
  M.pactFits = function (p, cls, w) {
    if (p.cls && p.cls.indexOf(cls) < 0) return false;
    if (p.weapons && p.weapons.indexOf(w) < 0) return false;
    return true;
  };
  // Who a pact fits, in words ('' = everyone).
  M.pactFor = function (p) {
    if (p.weapons) return 'Only: ' + p.weapons.map(function (w) { return D.weapon(w).name; }).join(', ') + '.';
    if (p.cls) return 'Only the ' + p.cls.map(function (c) { return D.cls(c).name; }).join(', the ') + '.';
    return '';
  };
  M.pactsHeld = function (st) { return st.own.filter(function (id) { var n = M.node(id); return n && n.tree === 'pact'; }); };
  // v1.88.2 the pact switch (user: 'no way to disable Pacts'): st.off = { pact id: 1 } for a held pact switched off.
  // Off: held, no effect, no slot. Free, any time; a run keeps the pacts it started with (dice-ui s.perkOwn). The slots
  // (M.PACT_MAX) count the pacts on. Signature boxes are class tree boxes (n.sig, no slot): they have no switch.
  M.pactOn = function (st, id) { return M.owns(st, id) && M.node(id).tree === 'pact' && !(st.off && st.off[id]); };
  M.pactsOn = function (st) { return M.pactsHeld(st).filter(function (id) { return !(st.off && st.off[id]); }); };
  // What a new run gets: st.own without the pacts switched off.
  M.activeOwn = function (st) { return st.own.filter(function (id) { return !(st.off && st.off[id]); }); };
  // v1.168.0 a hero tree switched off (user: 'disable common or class or subclass tree, instead of refund, to simulate
  // a run'): st.toff = { tree id: 1 } ('common', a class id, a weapon id). Off: its boxes stay bought (no refund) and
  // a new run starts without them, the class's signature box too (it sits in that tree). Free, any time, kept for the
  // next runs. Pips, XP, quests and records are the same as a run with the tree on (never more).
  M.treeKind = function (tree) { return tree === 'common' ? 'common' : M.WT[tree] ? 'sub' : M.CLASS_IDS.indexOf(tree) >= 0 ? 'class' : null; };
  M.treeOn = function (st, tree) { return !(st && st.toff && st.toff[tree]); };
  M.treeSwitch = function (st, tree, on) {
    if (!M.treeKind(tree)) return false;
    st.toff = st.toff || {};
    if (on) delete st.toff[tree]; else st.toff[tree] = 1;
    return true;
  };
  // own without the boxes of the trees off (off: { tree id: 1 }) or of the kinds off (kinds: ['common', 'class', 'sub']).
  M.dropTrees = function (own, off, kinds) {
    return (own || []).filter(function (id) { var n = M.node(id), k = n && M.treeKind(n.tree); return !n || !k || !((off && off[n.tree]) || (kinds && kinds.indexOf(k) >= 0)); });
  };
  // What a new run gets: st.own without the pacts and the trees switched off.
  M.runOwn = function (st) { return M.dropTrees(M.activeOwn(st), st.toff); };
  // The kinds a run of class cls with weapon w loses boxes from, in order: [] when none.
  M.offKinds = function (st, cls, w) {
    var a = M.activeOwn(st), out = [];
    [['common', 'common'], [cls, 'class'], [w, 'sub']].forEach(function (x) { if (!M.treeOn(st, x[0]) && a.some(function (id) { return M.node(id).tree === x[0]; })) out.push(x[1]); });
    return out;
  };
  // '' or why held pact id cannot be switched on (on: true) or off now.
  M.cantSwitch = function (st, id, on) {
    var n = M.node(id);
    if (!n || n.tree !== 'pact' || !M.owns(st, id)) return 'You do not hold that pact.';
    if (on === M.pactOn(st, id)) return '';
    if (on && M.pactsOn(st).length >= M.PACT_MAX) return M.PACT_MAX + ' pacts are on. Switch one off first.';
    if (!on && id === 'p-pack' && M.kitN(st) > M.KIT_TYPES) return 'You carry ' + M.kitN(st) + ' shop item kinds. Take one back first.';
    return '';
  };
  M.pactSwitch = function (st, id, on) {
    if (M.cantSwitch(st, id, on)) return false;
    st.off = st.off || {};
    if (on) delete st.off[id]; else st.off[id] = 1;
    return true;
  };
  // The pact perks a run gets (the held pacts that fit it), or null.
  M.pperks = function (own, cls, w) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || !(n.sig ? n.tree === cls : n.tree === 'pact' && M.pactFits(n, cls, w))) return;   // v1.87.0 + the class's signature box
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  M.WEAPON_IDS = [];
  Object.keys(M.WT).forEach(function (w) {
    M.WEAPON_IDS.push(w);
    M.WT[w].forEach(function (b, bi) {
      var br = bi ? 'B' : 'A', p = w + '-' + br.toLowerCase(), two = b[5], pr = two ? p + '2' : p + '1', C = two ? M.WT_COST : [M.WT_COST4[0], 0, M.WT_COST4[1], M.WT_COST4[2]];
      var t = [[b[1], '1', 1, [], null, 0, C[0]]].concat(two ? [[two, '2', 1, [p + '1'], null, 1, C[1]]] : [], [[b[2], 'x', 2, [pr], null, two ? 2 : 1, C[2]], [b[3], 'y', 2, [pr], null, two ? 2 : 1, C[2]], [b[4], '3', 3, [], [p + 'x', p + 'y'], two ? 3 : 2, C[3]]]);
      if (two) M.SPLIT[p + two[3]] = (M.SPLIT[p + two[3]] || []).concat(p + '2');
      t.forEach(function (x) {
        var n = { id: p + x[1], tree: w, br: br, tier: x[2], row: x[5], name: x[0][0], cost: x[6], req: x[3], fx: x[0][1], text: x[0][2] };
        if (x[2] === 2) n.pick = p;
        if (x[4]) n.any = x[4];
        M.NODES.push(n);
      });
    });
  });
  M.branchName = function (tree, br) {
    if (M.BRANCHES[tree]) return M.BRANCHES[tree][br];
    var b = M.WT[tree];
    return b ? b[br === 'B' ? 1 : 0][0] : '';
  };
  M.isWeaponTree = function (tree) { return !!M.WT[tree]; };
  // The weapon trees of a class, in the class's weapon order.
  M.weaponTrees = function (cls) { return D.cls(cls).weapons.map(function (w) { return w.id; }).filter(function (id) { return !!M.WT[id]; }); };
  M.node = function (id) { for (var i = 0; i < M.NODES.length; i++) if (M.NODES[i].id === id) return M.NODES[i]; return null; };
  M.treeNodes = function (tree) { return M.NODES.filter(function (n) { return n.tree === tree; }); };
  M.treeCost = function (tree) { return M.treeNodes(tree).reduce(function (a, n) { return a + n.cost; }, 0); };

  // ---- foe threats (level 3 only, shown as L3+N; v1.89.0, was level 5): foe numbers only ----
  M.THREATS = [
    { id: 'hp', name: 'Hardy Foes', ranks: 3, pts: 1, text: 'Foes have 10% more health a rank.' },
    { id: 'hit', name: 'Sharp Teeth', ranks: 2, pts: 2, text: 'Foe hits deal 1 more a rank.' },
    { id: 'eblock', name: 'Elite Guard', ranks: 1, pts: 1, text: 'Elites start each fight with 3 block.' },
    { id: 'boss', name: 'Stout Bosses', ranks: 2, pts: 2, text: 'Bosses have 20% more health a rank.' },
    { id: 'camp', name: 'Cold Camps', ranks: 1, pts: 1, text: 'Sleeping at a camp heals a quarter less.' },
    { id: 'gold', name: 'Thin Purse', ranks: 1, pts: 1, text: 'Battles give a quarter less gold.' },
    { id: 'weak', name: 'Tired Legs', ranks: 1, pts: 2, text: 'You start each fight Weak 1.' },
    // v1.31.0: guard (block a foe gets back each turn) and traits (dice.js D.TRAITS).
    { id: 'guard', name: 'Foe Guard', ranks: 2, pts: 1, text: 'Every foe has 1 more guard a rank.' },
    { id: 'trait', name: 'More Traits', ranks: 1, pts: 2, text: 'Every foe has 1 more trait.' },
    // v1.41.0 (design name Boss Curse: a Megabonk shrine and a Yu-Gi-Oh! Rogue Duelist curse): dice.js D.WARDS.
    { id: 'crown', name: 'Bitter Crown', ranks: 1, pts: 1, text: 'A boss\u2019s statuses get past your charms (Steady Charm, Warm Coal, Clang Bell, Catch Knot).' },
    // Foe dice (dice.js D.FDICE): each fight starts with a curse die of its floor; summon dice come in 1 higher.
    { id: 'fdice', name: 'Foe Dice', ranks: 1, pts: 2, text: 'Each fight starts with one curse die of its floor on you. Summon dice come in 1 higher.' }
  ];
  M.threat = function (id) { for (var i = 0; i < M.THREATS.length; i++) if (M.THREATS[i].id === id) return M.THREATS[i]; return null; };
  // A clean pick: { id: rank } with ranks in range only.
  M.cleanThreats = function (t) {
    var o = {};
    M.THREATS.forEach(function (x) { var r = t && t[x.id]; if (r === (r | 0) && r > 0) o[x.id] = Math.min(x.ranks, r); });
    return o;
  };
  M.threatPts = function (t) { t = M.cleanThreats(t); return M.THREATS.reduce(function (a, x) { return a + (t[x.id] || 0) * x.pts; }, 0); };
  M.MAX_PTS = M.THREATS.reduce(function (a, x) { return a + x.ranks * x.pts; }, 0);
  // What a run gets from a threat pick (dice.js reads these numbers), or null for none.
  M.threats = function (t) {
    t = M.cleanThreats(t);
    if (!M.threatPts(t)) return null;
    return { hp: 0.1 * (t.hp || 0), hit: t.hit || 0, eblock: t.eblock ? 3 : 0, boss: 0.2 * (t.boss || 0), camp: t.camp ? 0.25 : 0, gold: t.gold ? 0.25 : 0, weak: t.weak ? 1 : 0, guard: t.guard || 0, trait: t.trait ? 1 : 0, crown: t.crown ? 1 : 0, fdice: t.fdice ? 1 : 0 };
  };
  // 'L3+4' for a level 3 run with 4 threat points, else ''.
  M.threatLabel = function (s) { var p = s && s.level === D.TOP ? M.threatPts(s.thrPick) : 0; return p ? 'L' + D.TOP + '+' + p : ''; };

  // ---- the player's saved state ----
  // { pips: wallet, earned: all time, own: [node ids], played: { cls: true }, used: { weapon id: true } (v1.32.0), threats: { id: rank } }
  // v1.85.0: tv (tree version M.TV), paid: { node id: Pips paid } (a respec gives back M.REFUND of it), fw: { weapon id: 1 }
  // (the first win with it paid its bonus, M.FIRST_WIN), kit: { shop item id: units } (carried into the next run, M.kitAdd).
  M.blank = function () { return { pips: 0, earned: 0, own: [], played: {}, used: {}, threats: {}, ach: {}, tv: M.TV, paid: {}, fw: {}, kit: {}, off: {}, toff: {} }; };   // v1.38.0 ach: pact challenges
  // v1.74.0: the old class 'starts plain' boxes (now the Common box Honed): a save that owns one gets its Pips back.
  // Once: M.clean drops ids that are no longer nodes, so the next save no longer has them.
  M.OLD_WUP = { 'w-wup': 10, 'a-wup': 10, 'm-wup': 10, 'g-wup': 10, 'd-wup': 10, 'k-wup': 10 };
  M.clean = function (o) {
    var st = M.blank();
    if (!o || typeof o !== 'object') return st;
    st.pips = Math.max(0, o.pips | 0); st.earned = Math.max(st.pips, o.earned | 0);
    if (Array.isArray(o.own)) o.own.forEach(function (id, i, a) { if (M.OLD_WUP.hasOwnProperty(id) && a.indexOf(id) === i) { st.pips += M.OLD_WUP[id]; st.wupBack = (st.wupBack || 0) + M.OLD_WUP[id]; } });
    st.earned = Math.max(st.earned, st.pips);
    st.own = (Array.isArray(o.own) ? o.own : []).filter(function (id, i, a) { return M.node(id) && a.indexOf(id) === i; });
    if (o.played && typeof o.played === 'object') D.CLASSES.forEach(function (k) { if (o.played[k.id]) st.played[k.id] = true; });
    if (o.used && typeof o.used === 'object') M.WEAPON_IDS.forEach(function (w) { if (o.used[w]) st.used[w] = true; });
    // v1.32.0: one node of each exclusive pick (the first kept), so an edited save cannot hold both.
    st.own = st.own.filter(function (id, i, a) { var n = M.node(id); return !n.pick || !a.slice(0, i).some(function (x) { return M.node(x).pick === n.pick; }); });
    // v1.85.0: a save from before the split trees gets the new parts of its boxes free; what it paid is the old cost.
    var old = o.tv !== M.TV, paid = o.paid && typeof o.paid === 'object' ? o.paid : {};
    st.own.slice().forEach(function (id) {
      var n = M.node(id);
      st.paid[id] = n.tree === 'pact' || n.sig ? M.PACT_COST : !old ? Math.max(0, Math.min(n.cost, paid.hasOwnProperty(id) ? paid[id] | 0 : n.cost)) : M.V1_COST.hasOwnProperty(id) ? M.V1_COST[id] : M.WT[n.tree] ? M.V1_WT[n.tier - 1] : n.cost;
      if (old) (M.SPLIT[id] || []).forEach(function (x) { if (st.own.indexOf(x) < 0 && !M.takenBy(st, x)) { st.own.push(x); st.paid[x] = 0; } });
    });
    if (old && o.own && o.own.length) st.split = true;   // dice-ui says so once
    // v1.88.2 the pacts switched off: held pacts only; an old save has none (every held pact on, as before). At most
    // M.PACT_MAX on (an edited save): the later ones go off.
    var off = o.off && typeof o.off === 'object' ? o.off : {};
    M.pactsHeld(st).forEach(function (id) { if (off[id]) st.off[id] = 1; });
    M.pactsOn(st).slice(M.PACT_MAX).forEach(function (id) { st.off[id] = 1; });
    if (o.toff && typeof o.toff === 'object') Object.keys(o.toff).forEach(function (t) { if (o.toff[t] && M.treeKind(t)) st.toff[t] = 1; });   // v1.168.0; an old save: every tree on
    if (o.toffWins > 0) st.toffWins = o.toffWins | 0;
    if (o.fw && typeof o.fw === 'object') M.WEAPON_IDS.forEach(function (w) { if (o.fw[w]) st.fw[w] = 1; });
    st.kit = M.cleanKit(o.kit, st);
    if (o.won) st.won = M.cleanWon(o.won);   // v1.88.0 won before (M.winAdd)
    if (o.wonV) st.wonV = 1;
    st.threats = M.cleanThreats(o.threats);
    if (o.ach && typeof o.ach === 'object') M.ACH.forEach(function (a) { var n = o.ach[a.id] | 0; if (n > 0) st.ach[a.id] = Math.min(a.need, n); });
    // v1.80.0 the Library (dice-lib.js): what the player has met ({ c, a, g, f, d: { id: 1 } }) and Show all. Kept as is,
    // only known ids (the Library checks them again).
    if (o.seen && typeof o.seen === 'object') {
      var T = { c: D.CARDS, a: D.ARTS, g: D.GIFTS, f: D.FOES, d: D.FDICE }; st.seen = {};
      Object.keys(T).forEach(function (k) { var x = o.seen[k], y = st.seen[k] = {}; if (x && typeof x === 'object') for (var id in x) if (x[id] && T[k] && T[k].hasOwnProperty(id)) y[id] = 1; });
    }
    if (o.libAll) st.libAll = true;
    if (o.armsOpen) st.armsOpen = 1;   // v1.94.0 the Armsmaster opened (stays)
    M.armsCheck(st);   // an old save with the 16 wins opens it at once
    return st;
  };
  // The hero tree opens with a run won (any level, not Zen): lv is the page's level record ({ won }).
  M.treeOpen = function (lv) { return !!lv && lv.won >= 0; };
  // A class tree also needs a run played with that class (won or lost); a weapon tree (v1.32.0) a run with that weapon.
  M.tabOpen = function (st, lv, tree) { return M.treeOpen(lv) && (tree === 'common' || tree === 'pact' || (M.WT[tree] ? !!(st.used && st.used[tree]) : !!st.played[tree])); };
  // The node of n's exclusive pick that is owned (not n), or null.
  M.takenBy = function (st, id) {
    var n = M.node(id);
    if (!n || !n.pick) return null;
    for (var i = 0; i < st.own.length; i++) { var o = M.node(st.own[i]); if (o && o.id !== id && o.pick === n.pick) return o; }
    return null;
  };
  // Threats open with a level 3 win (v1.89.0; was level 5; an old best of 4 or 5 is 3).
  M.threatsOpen = function (lv) { return !!lv && lv.won >= D.TOP; };
  M.owns = function (st, id) { return st.own.indexOf(id) >= 0; };
  // '' or why node id cannot be bought now.
  M.cantBuy = function (st, lv, id) {
    var n = M.node(id);
    if (!n) return 'No such node.';
    if (M.owns(st, id)) return 'You have it.';
    if (!M.treeOpen(lv)) return 'Win a run to open the hero tree.';
    if (!M.tabOpen(st, lv, n.tree)) return M.WT[n.tree] ? 'Use the ' + D.weapon(n.tree).name + ' in a run to open this tree.' : 'Play a run as the ' + D.cls(n.tree).name + ' to open this tree.';
    if (n.tree === 'pact' && !M.achDone(st, id)) return 'Locked: ' + M.ach(id).text + ' ' + M.achProgress(st, id) + '.';
    if (n.sig && !M.achDone(st, id)) return 'Locked: ' + M.ach(id).text;
    if (n.tree === 'pact' && M.pactsOn(st).length >= M.PACT_MAX) return M.PACT_MAX + ' pacts are on. Switch one off first.';   // v1.88.2 (was: hold 2)
    var tk = M.takenBy(st, id);
    if (tk) return 'Taken: ' + tk.name + '. Respec to switch.';
    var need = n.req.filter(function (r) { return !M.owns(st, r); });
    if (need.length) return 'Get ' + need.map(function (r) { return M.node(r).name; }).join(' and ') + ' first.';
    if (n.any && !n.any.some(function (r) { return M.owns(st, r); })) return 'Get ' + n.any.map(function (r) { return M.node(r).name; }).join(' or ') + ' first.';
    if (st.pips < n.cost) return 'Needs ' + n.cost + ' Pips. You have ' + st.pips + '.';
    return '';
  };
  M.buy = function (st, lv, id) {
    if (M.cantBuy(st, lv, id)) return false;
    st.pips -= M.node(id).cost;
    st.own.push(id);
    st.paid = st.paid || {}; st.paid[id] = M.node(id).cost;
    return true;
  };
  // v1.85.0 respec (user): every box of the tab back, M.REFUND of the Pips paid for them back (round down; was free).
  // tree: one tab only, or all. spentOn: the Pips paid (st.paid; a free split part paid 0); refund: what comes back.
  M.REFUND = 0.7;
  M.spentOn = function (st, tree) { return st.own.reduce(function (a, id) { var n = M.node(id); return a + (!tree || n.tree === tree ? (st.paid && st.paid.hasOwnProperty(id) ? st.paid[id] : n.cost) : 0); }, 0); };
  M.refund = function (st, tree) { return Math.floor(M.spentOn(st, tree) * M.REFUND); };
  M.respec = function (st, tree) {
    var back = M.refund(st, tree);
    st.own = st.own.filter(function (id) { var keep = tree && M.node(id).tree !== tree; if (!keep && st.paid) delete st.paid[id]; if (!keep && st.off) delete st.off[id]; return keep; });
    st.pips += back;
    return back;
  };
  // The perks a run with weapon w gets from its weapon tree (v1.32.0), or null for none.
  M.wperks = function (own, w) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || n.tree !== w) return;
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  // The perks a run of class cls gets from the nodes owned (Common + that class), or null for none.
  M.perks = function (own, cls) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || n.sig || (n.tree !== 'common' && n.tree !== cls)) return;   // v1.87.0 a signature box: pact perks (M.pperks)
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  // v1.74.0 'Your perks': the boxes a run of class cls with weapon w gets from own, grouped Common / the class / that
  // weapon's tree / the pacts that fit (other weapons' trees and pacts that do not fit are left out), and the totals
  // of the numbers that add up. { groups: [{ tree, boxes: [node] }] (empty groups left out), sums: [[label, n]] }.
  M.PERK_SUMS = [['Max health', function (t, p) { return (t.hp || 0) - (p.hpCut || 0); }], ['Start gold', function (t) { return t.gold || 0; }],
    ['Re-rolls a fight', function (t, p) { return (t.rr || 0) + (p.rr || 0); }], ['Block on turn 1', function (t) { return t.block || 0; }],
    ['Camp sleep heals', function (t) { return t.camp || 0; }], ['Heal after a battle won', function (t) { return t.winHeal || 0; }]];
  M.perkList = function (own, cls, w) {
    own = own || [];
    var groups = ['common', cls, w, 'pact'].map(function (tree) {
      return { tree: tree, boxes: M.NODES.filter(function (n) { return n.tree === tree && own.indexOf(n.id) >= 0 && (tree !== 'pact' || M.pactFits(n, cls, w)); }) };
    }).filter(function (g) { return g.boxes.length; });
    var t = M.perks(own, cls) || {}, p = M.pperks(own, cls, w) || {};
    return { groups: groups, sums: M.PERK_SUMS.map(function (x) { return [x[0], x[1](t, p)]; }).filter(function (x) { return x[1]; }) };
  };
  // ---- v1.85.0 first win with a subclass (user): the first won run with each starting weapon (a beast, the hands),
  // any level (not Zen, not the tutorial), pays M.FIRST_WIN Pips once (st.fw). Pushes players to try the others.
  M.FIRST_WIN = 50;
  M.firstWin = function (st, s) {
    if (!s || s.tut || s.level === D.ZEN || !(s.over && s.over.won) || !M.WT[s.weapon] || (st.fw && st.fw[s.weapon])) return 0;
    st.fw = st.fw || {}; st.fw[s.weapon] = 1;
    return M.FIRST_WIN;
  };
  // ---- v1.88.0 won before (user): the start screen marks each class, subclass and level you have won ----
  // st.won = { c: { class id: { level key: pts } }, w: { weapon id: { level key: pts } } }. Level keys '0'-'3', 'z' (Zen),
  // '?' (won, level not known: a back-filled win). pts: the most threat points of a win at that level (L3 only, else 0).
  // v1.89.0: an old '4' or '5' key is read as '3' (the most points of the three).
  // st.wonV = 1 once old saves were read into it (M.winFill).
  M.WIN_KEYS = ['0', '1', '2', '3', 'z', '?'];
  var OLD_WIN = { '4': '3', '5': '3' };
  M.CLASS_IDS = D.CLASSES.map(function (k) { return k.id; });
  M.cleanWon = function (o) {
    var out = { c: {}, w: {} };
    if (!o || typeof o !== 'object') return out;
    [['c', M.CLASS_IDS], ['w', M.WEAPON_IDS]].forEach(function (p) {
      var src = o[p[0]] && typeof o[p[0]] === 'object' ? o[p[0]] : {};
      p[1].forEach(function (id) {
        var m = src[id];
        if (!m || typeof m !== 'object') return;
        M.WIN_KEYS.concat(Object.keys(OLD_WIN)).forEach(function (k) {
          if (!m.hasOwnProperty(k)) return;
          var to = OLD_WIN[k] || k, o2 = out[p[0]][id] = out[p[0]][id] || {}, v = Math.max(0, Math.min(M.MAX_PTS, m[k] | 0));
          o2[to] = Math.max(o2[to] || 0, v);
        });
        if (out[p[0]][id] && Object.keys(out[p[0]][id]).length > 1) delete out[p[0]][id]['?'];
      });
    });
    return out;
  };
  function winLv(l) { l = D.lvFix(l); return l === D.ZEN ? 'z' : l >= 0 && l <= D.TOP ? String(l) : null; }
  function winSet(map, id, k, pts) { var m = map[id] = map[id] || {}; m[k] = Math.max(m[k] || 0, pts | 0); if (k !== '?') delete m['?']; else if (Object.keys(m).length > 1) delete m['?']; }
  M.winPut = function (st, cls, w, level, pts) {
    var k = winLv(level);
    if (!k || M.CLASS_IDS.indexOf(cls) < 0) return false;
    st.won = st.won || { c: {}, w: {} };
    pts = D.lvFix(level) === D.TOP ? Math.max(0, pts | 0) : 0;
    winSet(st.won.c, cls, k, pts);
    if (M.WEAPON_IDS.indexOf(w) >= 0) winSet(st.won.w, w, k, pts);
    return true;
  };
  // A won run (not the tutorial): its class, weapon and level, with its threat points on level 3. Zen counts here.
  M.winAdd = function (st, s) {
    if (!s || s.tut || !(s.over && s.over.won)) return false;
    var ok = M.winPut(st, s.cls || 'warrior', s.weapon, s.level || 0, M.threatPts(s.thrPick));
    if (ok && s.toff && s.toff.length) st.toffWins = (st.toffWins || 0) + 1;   // v1.168.0 Your progress: wins with a tree off
    M.armsCheck(st);   // v1.94.0
    return ok;
  };
  // Old saves (once, st.wonV): lv = og.dice.level.v1 ({ won, wonA, wonM, wonG, wonD, wonK }), sums = Stats sums
  // (win_<class>, win_<weapon>), runs = Record stats runs ({ cls, weapon, level, end, threat }), st.fw (first wins).
  // Exact: Record runs; each class's best level (the Warrior's only when lv.won beats every other class);
  // a class with one known won subclass gives it the class's best level. Else a win with level '?'.
  M.WON_LV = { archer: 'wonA', mage: 'wonM', guardian: 'wonG', druid: 'wonD', magician: 'wonK' };
  M.winFill = function (st, src) {
    src = src || {};
    var lv = src.lv || {}, sums = src.sums || {}, runs = Array.isArray(src.runs) ? src.runs : [];
    st.won = M.cleanWon(st.won);
    runs.forEach(function (r) { if (r && r.end === 'won') M.winPut(st, r.cls || 'warrior', r.weapon, r.level | 0, r.threat); });
    var best = {}, other = -1;
    Object.keys(M.WON_LV).forEach(function (c) { var v = lv[M.WON_LV[c]]; if (typeof v === 'number' && v >= 0) { best[c] = Math.min(D.TOP, v); other = Math.max(other, v); } });
    if (typeof lv.won === 'number' && lv.won > other) best.warrior = Math.min(D.TOP, lv.won);
    D.CLASSES.forEach(function (k) {
      var ws = k.weapons.filter(function (w) { return !w.secret; }).map(function (w) { return w.id; });   // v1.94.0: the secret Armsmaster never takes an old win
      ws.forEach(function (w) { if ((sums['win_' + w] | 0) > 0 || (st.fw && st.fw[w])) { if (!st.won.w[w]) winSet(st.won.w, w, '?', 0); } });
      var known = ws.filter(function (w) { return st.won.w[w]; });
      known.forEach(function (w) { Object.keys(st.won.w[w]).forEach(function (x) { winSet(st.won.c, k.id, x, st.won.w[w][x]); }); });
      if (best.hasOwnProperty(k.id)) {
        winSet(st.won.c, k.id, String(best[k.id]), 0);
        if (ws.length === 1 && !known.length) known = ws;
        if (known.length === 1) winSet(st.won.w, known[0], String(best[k.id]), 0);
      }
      if (known.length || (sums['win_' + k.id] | 0) > 0) { if (!st.won.c[k.id]) winSet(st.won.c, k.id, '?', 0); }
      if (ws.length === 1 && st.won.c[k.id]) Object.keys(st.won.c[k.id]).forEach(function (x) { winSet(st.won.w, ws[0], x, st.won.c[k.id][x]); });
    });
    st.wonV = 1;
    return st;
  };
  // v1.94.0 the Armsmaster's secret unlock: a won run (any level, Zen too; never the tutorial) with each of these 16
  // weapons (st.won.w: v1.88.0 marks, old saves back-filled by M.winFill). Once met, st.armsOpen = 1 stays.
  M.ARMS_NEED = ['sword', 'dual', 'long', 'fire', 'short', 'longbow', 'cross', 'acid', 'tower', 'spiked', 'mace', 'bash', 'oak', 'firestaff', 'rune', 'storm'];
  M.armsMissing = function (st) { return M.ARMS_NEED.filter(function (w) { return !M.wonOf(st, 'w', w).any; }); };
  // true when open (writes st.armsOpen the first time the 16 are met; returns whether it changed in .now).
  M.armsCheck = function (st) {
    if (!st) return false;
    if (st.armsOpen) return true;
    if (M.armsMissing(st).length) return false;
    st.armsOpen = 1;
    return true;
  };
  // What a class or weapon has won: { any, best: highest level 0-3 (-1 none), zen, lv: { key: pts } }.
  M.wonOf = function (st, kind, id) {
    var m = (st && st.won && st.won[kind] && st.won[kind][id]) || {}, best = -1;
    for (var i = D.TOP; i >= 0 && best < 0; i--) if (m.hasOwnProperty(String(i))) best = i;
    return { any: Object.keys(m).length > 0, best: best, zen: m.hasOwnProperty('z'), lv: m };
  };

  // ---- v1.85.0 the Pip shop (user): one-run items (dice.js D.SHOP), bought before a run, carried into the next one ----
  // At most M.KIT_TYPES kinds (Packrat: one more) and D.SHOP_MAX_N of each. A run takes them all (M.carry); what is
  // left at its end is gone. Before a run you can take one back for its Pips.
  M.KIT_TYPES = 2;
  M.kitTypes = function (st) { return M.KIT_TYPES + (st && st.own && st.own.indexOf('p-pack') >= 0 && !(st.off && st.off['p-pack']) ? 1 : 0); };   // v1.88.2 Packrat switched off: 2
  M.cleanKit = function (k, st) {
    var o = {}, n = 0, max = M.kitTypes(st);
    if (k && typeof k === 'object') D.SHOP_IDS.forEach(function (id) { var u = Math.min(D.SHOP_MAX_N, k[id] | 0); if (u > 0 && n < max) { o[id] = u; n++; } });
    return o;
  };
  M.kitN = function (st) { return Object.keys(st.kit || {}).length; };
  // '' or why a unit of shop item id cannot be bought now.
  M.cantShop = function (st, id) {
    var it = D.SHOP[id], k = st.kit || {};
    if (!it) return 'No such item.';
    if ((k[id] || 0) >= D.SHOP_MAX_N) return 'You carry ' + D.SHOP_MAX_N + ' already (the most of one item).';
    if (!k[id] && M.kitN(st) >= M.kitTypes(st)) return 'You carry ' + M.kitTypes(st) + ' kinds already' + (M.kitTypes(st) > M.KIT_TYPES ? '.' : ' (Packrat: 3).');
    if (st.pips < it.cost) return 'Needs ' + it.cost + ' Pips. You have ' + st.pips + '.';
    return '';
  };
  M.shopBuy = function (st, id) {
    if (M.cantShop(st, id)) return false;
    st.kit = st.kit || {}; st.kit[id] = (st.kit[id] || 0) + 1; st.pips -= D.SHOP[id].cost;
    return true;
  };
  M.shopBack = function (st, id) {
    if (!st.kit || !st.kit[id]) return false;
    st.pips += D.SHOP[id].cost;
    if (--st.kit[id] <= 0) delete st.kit[id];
    return true;
  };
  // A new run takes the kit onto its belt (not the tutorial or Zen: the kit waits). Returns the units taken.
  M.carry = function (st, s) {
    if (!s || s.tut || s.level === D.ZEN || !M.kitN(st)) return 0;
    var n = 0, k = M.cleanKit(st.kit, st);
    s.belt = s.belt || [];
    Object.keys(k).forEach(function (id) { s.belt.push({ id: id, n: k[id], shop: true }); n += k[id]; });
    st.kit = {};
    return n;
  };
  // Pips for a finished run go in the wallet; the class counts as played. v1.85.0: + the first-win bonus (s.fwGot).
  M.earn = function (st, s) {
    var fw = M.firstWin(st, s), n = M.pips(s) + fw;
    if (s) s.fwGot = fw;
    st.pips += n; st.earned += n;
    if (s && s.cls) st.played[s.cls] = true;
    if (s && s.weapon && M.WT[s.weapon] && !s.tut) { st.used = st.used || {}; st.used[s.weapon] = true; }   // v1.32.0: opens its weapon tree
    return n;
  };

  // ---- a run ----
  // Give a new run (D.newRun) its perks and threats. Called once, before the first room.
  // own: node ids; thr: the threat pick (used on level 3 runs only). Nothing owned and no threats: no change.
  M.apply = function (s, own, thr) {
    if (!s) return s;
    var p = M.perks(own, s.cls), t = s.level === D.TOP ? M.cleanThreats(thr) : {};
    s.tree = p;
    // v1.32.0 weapon tree: perks for this run's weapon (s.wt). A curse node takes the weapon's curse away.
    var w = M.wperks(own, s.weapon);
    if (w) s.wt = w; else delete s.wt;
    if (w && s.arts) s.arts = s.arts.filter(function (a) { return !((a === 'crank' && w.nocrank) || (a === 'plate' && w.noplate) || (a === 'blood' && w.noBlood)); });
    s.thr = M.threats(t);
    s.thrPick = s.thr ? t : null;
    // v1.33.0 pacts that fit this run (s.pact): max health, Small Change's dice.
    var pp = M.pperks(own, s.cls, s.weapon);
    if (pp) s.pact = pp; else delete s.pact;
    if (pp && pp.hpCut) { s.maxHp = Math.max(1, s.maxHp - pp.hpCut); s.hp = Math.min(s.hp, s.maxHp); }
    if (pp && pp.small) {
      D.addDie(s, 6);
      var ds = D.diceSides(s), cut = 0;
      for (var i = 0; i < ds.length && cut < 2; i++) if (ds[i] === 6) { ds[i] = 4; cut++; }
    }
    if (p) {
      if (p.hp) { s.maxHp += p.hp; s.hp += p.hp; }
      if (p.gold) s.gold += p.gold;
      if (p.wup && D.locked(s, 0)) delete s.gear[0].dn;   // v1.33.0: 'starts +' boxes start at base (then + and ++)
    }
    return s;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.DiceMeta = M;
})(typeof window !== 'undefined' ? window : globalThis);
