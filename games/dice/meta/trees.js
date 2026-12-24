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
//
// Part 1 of the meta (games/dice/meta/, in load order; see CODE-STRUCTURE.md): Pips and the hero trees.
// It makes M (window.DiceMeta) and M._p.
(function (root) {
  'use strict';
  var D = root.Dice || (typeof require === 'function' ? require('../dice.js') : null);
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


  var priv = {};
  Object.defineProperty(M, '_p', { value: priv });   // not enumerable: Object.keys(M) and JSON are as before
  priv.D = D;

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.DiceMeta = M;
})(typeof window !== 'undefined' ? window : globalThis);
