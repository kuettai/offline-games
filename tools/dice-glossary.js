#!/usr/bin/env node
// Pip Climb glossary: reads the rules tables in games/dice/dice.js (the way the tests load
// it) and the icon symbols in games/dice/index.html, and writes games/dice/glossary.html,
// one static page that opens from disk. Every number comes from the data, so the page stays
// true after a rules change: run it again. Output is gitignored.
// Run: node tools/dice-glossary.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const D = require(path.join(ROOT, 'games/dice/dice.js'));
const OUT = path.join(ROOT, 'games/dice/glossary.html');
const page = fs.readFileSync(path.join(ROOT, 'games/dice/index.html'), 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Icons: the game's own <symbol>s, only the ones this page uses.
const SYM = {};
page.replace(/<symbol id="([^"]+)"[\s\S]*?<\/symbol>/g, (m, id) => { SYM[id] = m; return m; });
const used = new Set();
function ic(id) {
  if (!SYM['i-' + id]) return '';
  used.add('i-' + id);
  return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
}

const C = D.CARDS;
// up: 0 / 1 (+) / 2 (++, starting weapons only, v1.25.0).
const lvUp = (up) => (up === 2 ? 2 : !!up);
const card = (id, up) => D.card({ id: id, up: lvUp(up) });
const takes = (id, up) => D.costText({ id: id, up: lvUp(up) });   // v1.26.0: a spell's mana cost, 'staff'
const does = (id, up) => D.cardText({ id: id, up: lvUp(up) });
// by: whose wins count ('' = any run; bows count Archer wins only).
function opens(n, by) { by = by ? by + ' ' : ''; return n < 0 ? 'Always' : n === 0 ? 'Win ' + (by ? (/^[AEIOU]/.test(by) ? 'an ' : 'a ') + by : 'a ') + 'run' : 'Win level ' + n + (by ? ' as ' + by.trim() : ''); }
function uses(id, up) {
  const c = card(id, up), t = [];
  if (c.once) t.push('once a fight');
  if (c.spell) { t.push(c.per === 1 ? 'tap to cast, once a turn' : c.per < 99 ? 'tap to cast, ' + c.per + '\u00d7 a turn' : 'tap to cast, as often as mana pays'); return t.join(', '); }
  if (c.well) { t.push('any number of dice a turn'); return t.join(', '); }
  if (c.many) t.push('1 to ' + c.per + ' dice, one shot');
  else if (c.per > 1) t.push(c.per + '\u00d7 a turn');
  if (c.two) t.push('1 or 2 dice');
  if (c.duo) t.push('2 dice: ' + D.duoWords(c.duo) + '; the 1st waits on the card');
  if (c.lines) t.push('the die picks the line');
  if (c.cool) t.push('rests ' + c.rest + (c.rest === 1 ? ' turn' : ' turns'));
  return t.join(', ');
}
function name(id) { return '<span class="nm">' + ic(C[id].icon) + esc(C[id].name) + '</span>'; }
// Card types (v1.24.0): the game's tag shapes and colours, then the words; the + when it differs.
// v1.25.0: the game's 12px coloured mark, no box.
function tyOne(t) { used.add('i-ty-' + t); return '<i class="ty ty-' + t + '"><svg viewBox="0 0 12 12" aria-hidden="true"><use href="#i-ty-' + t + '"/></svg></i>'; }
function tyCell(id) {
  const a = D.cardTypes({ id }), b = D.cardTypes({ id, up: true });
  const one = (t) => '<span class="nm">' + t.map(tyOne).join('') + esc(t.map((x) => D.TYPES[x].name).join(' + ')) + '</span>';
  return one(a) + (a.join() !== b.join() ? '<div class="sub">+: ' + one(b) + '</div>' : '');
}

// One table: head = column names, rows = arrays of cell HTML (already escaped).
function table(head, rows, cls) {
  return '<div class="wrap"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' +
    head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('\n') +
    '</tbody></table></div>';
}
const sections = [];
function section(id, title, body) { sections.push({ id, title, html: '<section id="' + id + '"><h2>' + esc(title) + '</h2>' + body + '</section>' }); }

// ---- Classes ----
section('classes', 'Classes', table(['Class', 'Health', 'Opens', 'Kit', 'Weapons', 'Special'],
  D.CLASSES.map((k) => [
    ic('cls-' + k.id) + '<b>' + esc(k.name) + '</b>', String(k.hp), opens(k.open, k.openCls ? D.cls(k.openCls).name : ''),
    k.kit.length ? k.kit.map(name).join('<br>') : k.weapons.filter((w) => w.kit).map((w) => esc(w.name) + ': ' + w.kit.map(name).join(', ')).join('<br>'), k.weapons.map((w) => esc(w.name)).join(', '),
    esc(k.rule) + (k.aim ? ' <span class="tag">Aim</span>' : '') + (k.fury ? ' <span class="tag">Fury</span>' : '') + (k.mana ? ' <span class="tag">Mana</span> <span class="tag">Aura</span>' : '') +
      (k.hands ? ' <span class="tag">Hands</span><div class="sub">' + D.HAND.rr + ' re-rolls a turn, 10 d10, two zones of 5</div>' : '') +
      (k.grove ? ' <span class="tag">Grove</span> <span class="tag">Boosts</span><div class="sub">Grove: up to ' + D.GROVE_DICE + ' dice a turn, ' + D.GROVE_NEED + ' pips to transform, rests ' + D.GROVE_REST + ' turns</div>' : '') +
      (k.grudge ? ' <span class="tag">Grudge</span> <span class="tag">Thorns</span><div class="sub">Grudge max ' + k.grudgeMax + ' (start ' + k.grudgeStart + '); Thorns max ' + k.thornsMax + ', drop ' + k.thornsFade + ' a turn</div>' : '')
  ])));

// ---- Weapons ----
let wb = '';
D.CLASSES.forEach((k) => {
  // v1.56.0: the + step is a pick of two paths (D.PATHS); each cell: the path, its + and its ++.
  const pathCell = (id, k) => { const P = D.PATHS[id][k], one = (up) => { const g = { id, up, path: k }; return '<div class="sub">' + (up === 2 ? '++' : '+') + ' ' + esc(D.costText(g)) + ': ' + esc(D.cardText(g).slice(P.name.length + 2)) + '</div>'; };
    return '<b>' + esc(P.name) + '</b> <span class="tag">' + esc(require(path.join(ROOT, 'games/dice/dice-meta.js')).branchName(id, k)) + '</span>' + one(true) + one(2); };
  wb += '<h3>' + ic('cls-' + k.id) + esc(k.name) + '</h3>' + table(['Weapon', 'Letter', 'Type', 'Takes', 'Does', 'Uses', 'Path A (+, ++)', 'Path B (+, ++)', 'Opens'],
    k.weapons.map((w) => [name(w.id) + '<div class="sub">' + esc(w.rule) + '</div>', '<code>' + esc(w.ch) + '</code>', tyCell(w.id),
      takes(w.id), esc(does(w.id)), esc(uses(w.id)), pathCell(w.id, 'A'), pathCell(w.id, 'B'), opens(w.open, w.cls !== 'warrior' ? D.cls(w.cls).name : '')]));
});
section('weapons', 'Weapons per class', '<p class="note">v1.25.0: the starting weapon is locked in the first gear slot all run (never moved, dropped or swapped). ' +
  'v1.33.0: it starts at - (Sword-) and each boss beaten lifts it one step: - then plain (floor 1 boss) then + (floor 2 boss); the Common box Honed (v1.74.0; was a class box: Honed Edge, Strung Bow, Tuned Well, Braced Shield) starts it plain, then + and ++. v1.56.0: the step that makes it + is a pick of two paths (Path A: its weapon tree\u2019s branch A theme, Path B: branch B), for the run; ++ adds to the same path. Camps never offer it. v1.30.0: the Mage\u2019s weapon is its well (staff and Mana Well in one): it takes any number of dice a turn as mana. The Mage rolls ' + D.cls('mage').dice + ' dice of 1\u20134.</p>' + wb +
  '<h3>Weapon- (v1.33.0)</h3>' + table(['Weapon-', 'Takes', 'Does', 'What the - takes away'], D.WEAPONS.concat(D.BOWS, D.STAFFS, D.SHIELDS, D.BEASTS, D.HANDS_W).map((w) => {
    const g = { id: w.id, up: false, dn: true };
    return [esc(D.card(g).name), esc(D.costText(g)), esc(D.cardText(g)), esc(D.minusText(w.id))];
  })));

// ---- Gear cards ----
const weaponIds = new Set(D.WEAPONS.concat(D.BOWS, D.STAFFS, D.SHIELDS, D.BEASTS, D.HANDS_W).map((w) => w.id));
const kitOf = {};
D.START_GEAR.forEach((id) => { if (!weaponIds.has(id)) kitOf[id] = 'Warrior kit'; });
D.CLASSES.forEach((k) => k.kit.forEach((id) => { kitOf[id] = k.name + ' kit'; }));
// v1.39.0: a Warrior weapon with its own kit (the Fire Sword: the Ember Fan in place of the Torch).
D.WEAPONS.forEach((w) => (w.kit || []).forEach((id) => { if (!kitOf[id]) kitOf[id] = 'Warrior kit: ' + w.name; }));
// v1.30.0: a Mage's kit comes with its well.
D.STAFFS.forEach((w) => w.kit.forEach((id) => { kitOf[id] = (kitOf[id] ? kitOf[id] + ', ' : 'Mage kit: ') + w.name; }));
function where(id) {
  const t = [];
  if (kitOf[id]) t.push(kitOf[id]);
  if (D.POOL.indexOf(id) >= 0) t.push('Warrior pool');
  if (D.POOL.indexOf(id) < 0 && D.FPOOL && D.FPOOL.indexOf(id) >= 0) t.push('Fire Sword pool');   // v1.71.0: Fire Sword runs only (rules 3)
  if (D.RARE.indexOf(id) >= 0) t.push('Warrior rare');
  if (D.APOOL.indexOf(id) >= 0) t.push('Archer pool');
  if (D.ARARE.indexOf(id) >= 0) t.push('Archer rare');
  if (D.MPOOL.indexOf(id) >= 0) t.push('Mage pool');
  if (D.MRARE.indexOf(id) >= 0) t.push('Mage rare');
  if (D.GPOOL.indexOf(id) >= 0) t.push('Guardian pool');
  if (D.GRARE.indexOf(id) >= 0) t.push('Guardian rare');
  if (D.DPOOL.indexOf(id) >= 0) t.push('Druid pool');
  if (D.DRARE.indexOf(id) >= 0) t.push('Druid rare');
  return t;
}
const gearIds = Object.keys(C).filter((id) => !weaponIds.has(id) && where(id).length && id !== 'herbs');   // v1.35.0: Herbs is a potion (Fixed numbers)
let gb = '<p class="note">Rare: a Warrior elite drops it already +. An Archer keyed chest gives Archer rare gear; an Archer elite gives it +. ' +
  'A camp upgrade costs ' + D.UP_COST + ' gold. Type (the strip on the card): ' + tyOne('atk') + 'Attack deals damage or burn, ' + tyOne('def') +
  'Defense blocks, dodges, heals or slows the foe, ' + tyOne('util') + 'Utility changes or saves dice or boosts the next hit. A card can be two. ' +
  'v1.26.0 Mage: a spell takes no die (Takes = its mana cost); a Mage keyed chest gives Mage rare cards, a Mage elite gives them +.</p>' +
  table(['Card', 'Type', 'Takes', 'Does', 'Uses', 'Takes +', 'Does +', 'Where'],
    gearIds.map((id) => [name(id), tyCell(id), takes(id), esc(does(id)), esc(uses(id)), takes(id, 1), esc(does(id, 1)),
      where(id).map((w) => '<span class="tag' + (/rare/.test(w) ? ' rare' : '') + '">' + esc(w) + '</span>').join(' ')]));
if (D.MAGIC) {
  gb += '<h3>' + ic(C.magic ? C.magic.icon : '') + 'Magic Quiver arrows</h3>' + table(['Die', 'Arrow', 'Does'],
    D.MAGIC.map((m) => [m.lo + '\u2013' + m.hi, esc(m.name), esc(m.text)]));
}
gb += '<h3>Two-dice cards (v1.33.0)</h3><p class="note">Put a die on the card: it waits there (tap the card to take it back). The 2nd die must make the pair with it: a total, a pair (same number) or two in a row. Then the card works with both. A die still waiting at the end of the turn is used up. Shared ones are in every class\u2019s pool (not Heave for the Mage). v1.73.0 (#15): Heave takes any two dice; Dead Eight rests 1 turn after it hits.</p>';
gb += '<h3>Dice (v1.33.0)</h3>' + table(['Pick', 'Where', 'Does'], [
  [ic('die4') + 'Small Die', 'Some fight and chest rewards (3rd pick)', 'One more d4 (1\u20134) each turn. Drawn as a triangle.'],
  [ic('dice') + 'Big Die', 'Boss rewards', 'One more d6 each turn (the Mage too).'],
  [ic('art-pebble') + 'Pebble Pouch', 'Artifact (rules 3)', esc(D.ARTS.pebble.text)],
  [ic('art-early') + 'Early Die', 'Artifact (rules 3)', esc(D.ARTS.early.text)]]) +
  '<p class="note">' + D.MAX_DICE + ' dice a turn at most from the run (Sling Stone, Early Die and Chain Roll go on top). A d4 shows 1\u20134, so it never fits a 5\u20136 card.</p>';
// v1.39.0 quests (D.QUESTS): every number from the table.
gb += '<h3>Quests (v1.39.0; class quests v1.43.0)</h3><p class="note">A quest item (no +, never upgraded) starts its quest when you hold it. Win the count of battles while you hold it (any battle: fights, elites, bosses, the first fight); the card shows \u201cQuest 3/12\u201d. At the last win the reward comes at once. Drop the item before that and the quest fails (\u201cQuest failed\u201d): the item stays a plain card, and it cannot start again that run.</p>' +
  table(['Quest', 'Hold', 'Whose', 'Wins', 'Reward'], D.QUESTS.map((q) => {
    const n = q.needs, who = [n.weapon ? n.weapon.map((w) => D.weapon(w).name).join(', ') : '', n.notWeapon ? 'not the ' + n.notWeapon.map((w) => D.weapon(w).name).join(', ') : '', n.cls ? n.cls.map((c) => D.cls(c).name).join(', ') : ''].filter(Boolean).join('; ') || 'any';
    const rw = q.reward.map((r) => r.k === 'consume' ? 'the ' + D.card({ id: r.gear }).name + ' is used up' : r.k === 'mod' ? (r.mod === 'lit' ? 'your weapon is ' : '') + D.WMODS[r.mod].name + ': ' + D.WMODS[r.mod].text.charAt(0).toLowerCase() + D.WMODS[r.mod].text.slice(1) : r.k === 'art' ? 'artifact ' + D.ARTS[r.id].name + ': ' + D.ARTS[r.id].text : r.k === 'gold' ? r.n + ' gold' : r.k).join('; ');
    return [esc(q.name), name(n.gear), esc(who), String(q.on.count), esc(rw)];
  }));
// v1.62.0 notches (D.NOTCHES): every name and text from the table.
gb += '<h3>Notches (v1.62.0)</h3><p class="note">One lasting change cut into one card, one a card, ' + D.NOTCH_MAX + ' a run (rules 3 codes). An elite\u2019s 3rd pick, levels 0\u20132: 2 plain + 1 twisted. A camp with Notch Knife (hero tree): ' + D.NOTCH_GOLD + ' gold, 2 plain (no Twice). Never on a quest item; the weapon takes no Twice or Again and 3 dice a turn at most.</p>' +
  table(['Notch', 'Kind', 'Does'], D.NOTCH_IDS.concat(D.TWIST_IDS).map((k) => [esc(D.NOTCHES[k].name), D.NOTCHES[k].tw ? 'Twisted' : 'Plain', esc(D.NOTCHES[k].text)]));
section('gear', 'Gear cards', gb);

// v1.70.0 the Magician's hands (D.handRules, D.HONE): no gear, so these are its cards.
section('hands', 'Magician hands', '<p class="note">The Magician (v1.70.0; v1.82.0 two zones) has no gear. Each turn: roll 10 d10, re-roll the ones not placed up to ' + D.HAND.rr +
  ' times (shared; spare re-rolls after that), put 5 in Zone A and 5 in Zone B, then play both. A zone is the best one its dice make, in this order. Numbers round down, 1 at least. ' +
  'Hone (a gear pick, a camp for ' + D.UP_COST + ' gold): the hand deals 1 more a level, ' + D.HONE_MAX + ' levels.</p>' +
  table(['Hand', 'Does', 'Hone'], D.handRules().map((r) => { const hid = { 'High Card': 'high', 'Pair (odd)': 'pair', 'Pair (even)': 'pair', 'Two Pair': 'two', 'Three of a Kind': 'three', 'Flush (all odd)': 'flush', 'Flush (all even)': 'flush', Straight: 'straight', 'Full House': 'full', 'Four of a Kind': 'four' }[r[0]]; return [esc(r[0]), esc(r[1]), hid ? '+' + D.HONE[hid] + ' a level' : '\u2013']; })));

// ---- Artifacts ----
const artIds = D.ART_IDS.concat(Object.keys(D.ARTS).filter((id) => D.ART_IDS.indexOf(id) < 0));
const artTag = (id, a) => a.quest ? '<span class="tag rare">Quest</span>' : a.curse ? '<span class="tag rare">Curse</span>' : a.cls ? '<span class="tag rare">' + esc(D.cls(a.cls).name) + ' only</span>' : a.mage ? '<span class="tag">Mage only</span>' : a.guardian ? '<span class="tag">Guardian only</span>' : a.druid ? '<span class="tag">Druid only</span>' : a.magician ? '<span class="tag">Magician only</span>' : D.ART_IDS.indexOf(id) < 0 ? '<span class="tag">Rules 3</span>' : 'Artifact';
const dudOf = { archer: ', or the Lantern', mage: ', or the Wolf Tooth', guardian: ', the Oiled Edge, or the Wolf Tooth with the Tower or Spiked Shield', druid: ', or the Wolf Tooth', magician: ', or Brace, Pebble Pouch, Early Die' };
section('artifacts', 'Artifacts', '<p class="note">Passive, no gear slot, hold ' + D.MAX_ARTS + '. From elites, bosses and keyed chests (a quest artifact only from its quest). A curse is never offered and never lost.</p>' +
  table(['Artifact', 'Type', 'Does'], artIds.map((id) => {
    const a = D.ARTS[id];
    return [ic('art-' + id) + esc(a.name), artTag(id, a),
      esc(a.text) + (a.cls ? ' Rare: shows at an elite, boss or keyed chest in place of a pick that would be +5 health (an artifact you hold' + (dudOf[a.cls] || '') + '). Rules 2 and 3 codes.' : '') +
      (a.mage ? ' In Mage runs it takes the Lantern\u2019s or the Oiled Edge\u2019s place in the draw.' : '') + (a.guardian ? ' In Guardian runs it takes the Lantern\u2019s place in the draw.' : '') + (a.druid ? ' In Druid runs it takes the ' + (id === 'moult' ? 'Oiled Edge' : 'Lantern') + '\u2019s place in the draw.' : '') + (a.magician ? ' In Magician runs it takes the ' + (id === 'glove' ? 'Oiled Edge' : 'Lantern') + '\u2019s place in the draw.' : '') + (id === 'brace' ? ' In the shared draw of rules 3 runs only (new runs from v1.26.0, Mage codes).' : '')];
  })));

// v1.63.0 Trail Gifts (D.GIFTS): from the Trail Map box (Common tree).
section('gifts', 'Trail Gifts', '<p class="note">Buy Trail Map (Common tree) and floors 2 and 3 start with a pick of 3: 1 safe, 1 strong (with a downside), 1 safe or odd. Each lasts the run. Not artifacts: no artifact slot. Never one you hold, never one that doubles a pact you hold (same key), and none takes away a threat or a curse.</p>' +
  table(['Gift', 'Kind', 'Does', 'But'], D.GIFT_IDS.map((id) => { const g = D.GIFTS[id]; return [ic(g.icon) + esc(g.name), esc(g.kind.charAt(0).toUpperCase() + g.kind.slice(1)) + (g.floors ? ' (floor ' + g.floors.join(', ') + ' only)' : ''), esc(g.up) + (g.up5 ? ' Level 5: ' + esc(g.up5) : ''), esc(g.down || '-')]; })));

// ---- Statuses ----
const stIcon = { weak: 'weak', clumsy: 'clumsy', freeze: 'freeze', mute: 'mute' };
const stRows = Object.keys(D.STATUS).map((k) => [ic(stIcon[k]) + esc(D.STATUS[k].name), k === 'mute' ? 'You (rules 3 foe moves, every elite\u2019s first hit)' : 'You (rules 2 foe moves)', esc(D.STATUS[k].text)]);
stRows.push([ic('mana') + 'Mana', 'You (Mage)', 'Dice in your well add their number. Stays between turns, ' + D.MANA_MAX + ' at most, 0 each fight (Mana Pearl: up to ' + D.PEARL_KEEP + ' carry on). Spells cost it.']);
stRows.push([ic('aura') + 'Aura', 'You (Mage)', 'The Mage\u2019s block: soaks up hits, stays between turns, ' + D.AURA_MAX + ' at most (Still Mind ' + D.AURA_CALM + '), 0 each fight. Block from a shared card is half as much Aura. Thick Boots and Iron Skin give their full number as Aura.']);
stRows.push([ic('chill') + 'Chill', 'Foe', 'Up to ' + D.CHILL_MAX + ' (Rune Well ' + (D.CHILL_MAX + 1) + '). Each foe attack uses 1: it hits once fewer, or deals 2 less if it hits once. A guard or other move waits. From Cold Hand and Frost Lance; Cold Crack deals ' + D.SPELL.shatter[0] + ' for each and clears it.']);
stRows.push([ic('spark') + 'Shock', 'You (Mage)', 'Jolt and Arc each add 1; Arc then hits twice for your Shock. Back to 0 at the end of your turn.']);
stRows.push([ic('mirror') + 'Mirror', 'You (Mage)', 'The foe\u2019s next hit goes back at it, and you take none of it.']);
stRows.push([ic('fire') + 'Burn', 'Foe', 'Loses its burn in health at the end of your turn; then burn drops by ' + D.BURN_FADE + ' (rules 2 and 3; rules 1 keeps it). Torch: ' + esc(does('torch')) + '. Fire Sword burn stops at ' + D.FIRE_MAX + ' (Torch can go on top); what would go past it hits at once. Every burn stops at ' + D.FIRE_MAX + ' (Fireball, Fire Coat, arrows).']);
stRows.push([ic('corrode') + 'Corrode', 'Foe', 'Every hit it takes deals 1 more per stack, up to ' + D.CORRODE_MAX + '. From the Acid Bow and acid arrows.']);
if (C.trap) stRows.push([ic('trap') + 'Weak (foe)', 'Foe', 'Each of its hits deals 1 less. Stacks in turns, ' + D.WEAK_MAX + ' at most (v1.37.0); drops 1 after each foe move. From Trap (' + esc(does('trap')) + '), Snag Shot, Burr Arrow, Sap and more. Wear Down and Prey Shot use it; Scout\u2019s Lens adds 1 a hit.']);
stRows.push([ic('up') + 'Fury', 'You (Warrior, rules 2)', 'Each foe hit on you gives +1, blocked or not, up to ' + D.FURY_MAX + '. Your next attack card (any card with the Attack type, the sword too; Thorn Shield counts) deals that much more, then Fury is 0. It starts at 0 each fight. A code with no letter (rules 1) has no Fury.']);
stRows.push([ic('grudge') + 'Grudge', 'You (Guardian)', '+1 for each foe hit you take, +2 if it gets past your block, ' + D.cls('guardian').grudgeMax + ' at most (Old Scar ' + D.SCAR_MAX + ', half carries on), 0 each fight. None from a Mute move; none spent while Mute. Spite Strike, Grudge Mace and Hit Back spend it all; Get Even adds half and keeps it.']);
stRows.push([ic('thorn') + 'Thorns', 'You (Guardian)', 'Each foe hit (blocked or not) costs the foe your Thorns. ' + D.cls('guardian').thornsMax + ' at most; drop by ' + D.cls('guardian').thornsFade + ' at the end of each turn. A kill by Thorns stops the move.']);
stRows.push([ic('taunt') + 'Taunted', 'Foe', 'Its next move is an attack: a Guard, Roar, Brew or Hex turns into its first attack (no status). The list still moves on by one.']);
stRows.push(['Guard', 'Foe', 'Blocks that much damage until its next move.']);
stRows.push([ic('hex') + 'Hex', 'You', 'You roll one die less next turn.']);
// v1.41.0 status charms (D.WARDS) and the Bitter Crown threat.
const wardOf = {};
Object.keys(D.WARDS).forEach((k) => { (wardOf[D.WARDS[k]] = wardOf[D.WARDS[k]] || []).push(k === 'hex' ? 'Hex' : D.STATUS[k].name); });
const crown = require('../games/dice/dice-meta.js').threat('crown');
section('statuses', 'Statuses', table(['Status', 'On', 'Does'], stRows) +
  '<h3>Status charms (v1.41.0, rules 3 artifacts)</h3>' +
  table(['Artifact', 'Stops', 'Does'], Object.keys(wardOf).map((id) => [ic('art-' + id) + esc(D.ARTS[id].name), esc(wardOf[id].join(', ')), esc(D.ARTS[id].text)])
    .concat([[ic('art-knot') + esc(D.ARTS.knot.name), 'any', esc(D.ARTS.knot.text) + ' A charm that stops a status keeps the knot for later.']])) +
  '<p class="note">Hex Touch (a trait) makes you Weak 1: that is Weak. Tired Legs (a threat) is a rule of the run, not a foe\u2019s status: no charm stops it. ' +
  esc(crown.name) + ' (a level 5 threat, ' + crown.pts + ' pt): ' + esc(crown.text) + ' Elites and other foes are still stopped.</p>');

// ---- Foes and bosses ----
let fb = '<p class="note">Health at Normal; level 1+ has 20% more. Elite: health \u00d7' + D.ELITE_HP + ', hits +' + D.ELITE_HIT +
  ' (+' + D.L4_ELITE_HIT + ' more at level 4+). Moves repeat in order. Rules 2 (a code with a weapon letter) adds the statuses in its column. ' +
  'Rules 3 (an N after the weapon, or a Mage or Guardian code) adds Mute on top, and every elite\u2019s first hit move Mutes too.</p>';
for (let f = 1; f <= D.FLOORS; f++) {
  const ids = D.FLOOR_FOES[f - 1].concat([D.BOSSES[f - 1]], D.NEW_FOES.fight[f], D.NEW_FOES.elite[f], D.NEW_FOES.boss[f]);   // v1.78.0 the new foes (foe dice, level 2+)
  fb += '<h3>Floor ' + f + ' <span class="sub">foe health \u00d7' + D.HP_MUL[f - 1] + ', hits +' + D.HIT_ADD[f - 1] + '</span></h3>' +
    table(['Foe', 'Health', 'Elite', 'Level 1+', 'Moves (rules 1)', 'Rules 2 adds', 'Rules 3 adds'], ids.map((id) => {
      const fo = D.FOES[id], fx = D.FX[id] || [], fx3 = D.FX3[id] || [];
      const extra3 = fo.moves.map((m, i) => fx3[i] ? esc(m.name) + ': Mute' : '').filter(Boolean);
      const mv = fo.moves.map((m, i) => esc(D.intentText({ foe: id, step: i, rage: 0, add: D.HIT_ADD[f - 1], fx: false, stun: false, fdLv: D.NEW_LV[id] ? 5 : 0, elite: !!fo.elite })));
      const extra = fo.moves.map((m, i) => fx[i] ? esc(m.name) + ': ' + Object.keys(fx[i]).map((k) => D.STATUS[k].name + (k === 'freeze' ? '' : ' ' + fx[i][k])).join(', ') : '').filter(Boolean);
      const nw = D.NEW_LV[id] ? ' <span class="tag">level ' + D.NEW_LV[id] + '+' + (fo.elite ? ', elite' : '') + '</span>' : '';
      return [(fo.boss ? ic('crown') + '<b>' + esc(fo.name) + '</b> <span class="tag rare">Boss</span>' : esc(fo.name)) + nw,
        String(D.foeHp(f, id, false, 0)), fo.boss ? '\u2013' : String(D.foeHp(f, id, true, 0)), String(D.foeHp(f, id, false, 1)),
        mv.join('<br>'), extra.join('<br>') || '\u2013', extra3.join('<br>') || '\u2013'];
    }));
}
section('foes', 'Foes and bosses', fb);

// ---- Guard and traits (v1.31.0) ----
const gRange = (k) => D.GUARD[k].map((g, i) => 'floor ' + (i + 1) + ': ' + (g[0] === g[1] ? g[0] : g[0] + '\u2013' + g[1])).join(', ');
const nTr = (x) => (x === 0.5 ? 'half 1' : String(x));
section('traits', 'Foe guard and traits', '<p class="note">Guard: the block a foe gets back at the start of each of its turns (drawn at the start of the fight). ' +
  'Your hits break it first; the Crossbow and the Steel Arrow go through. Fights ' + esc(gRange('fight')) + '. Elites ' + esc(gRange('elite')) + '. Bosses ' + esc(gRange('boss')) + '.</p>' +
  '<p class="note">Traits: the floor sets which can show, the level how many. A boss always has 1 boss trait too. Every code.</p>' +
  table(['Level', 'Fight', 'Elite', 'Boss (+ its boss trait)'], [0, 1, 2, 3, 4, 5].map((lv) => [String(lv), nTr(D.TRAIT_N.fight[lv]), nTr(D.TRAIT_N.elite[lv]), nTr(D.TRAIT_N.boss[lv])])) +
  table(['Trait', 'Floor', 'On', 'Does'], D.TRAIT_IDS.map((id) => { const x = D.TRAITS[id]; return [esc(x.name), String(x.stage), x.boss ? 'Bosses' : 'Any foe', esc(x.text)]; })));

// ---- Foe dice (v1.78.0): curse dice and summon dice ----
{
  const from = (id) => { const o = []; for (const foe in D.FD_MOVES) for (const i in D.FD_MOVES[foe]) { const m = D.FD_MOVES[foe][i]; if (m.id === id) o.push(D.FOES[foe].name + ' ' + D.FOES[foe].moves[i].name + ' (level ' + m.lv + '+' + (m.elite ? ', elites' : '') + ')'); } return o.join(', '); };
  section('fdice', 'Foe dice', '<p class="note">A foe move can put a foe die in your On you row (' + D.FD_MAX + ' at most; one more puts +1 on the lowest). Drop a die on it: your die \u2265 its number clears it, a lower die takes it down by the die. Never re-rolled; all gone when the fight ends. Scaled to your dice (the Mage smaller, the Magician bigger). Lancet: +' + D.FDT.lancet + ' once a turn. Clean Hands: 1 lower. Threat Foe Dice: a curse die from the start, summons +' + D.FDT.thrUp + '.</p>' +
    table(['Foe die', 'Kind', 'Size', 'From', 'Does'], D.FD_IDS.map((id) => { const x = D.FDICE[id]; return [esc(x.name), x.k === 'curse' ? 'Curse die' : 'Summon die', 'd' + x.sz, esc(from(id) || 'Call Help, the Goblin Bugler'), esc(x.text)]; })));
}

// ---- Event rooms (v1.47.0) ----
{
  const s = D.newRun('RSN-00000');
  section('events', 'Event rooms', '<p class="note">A ? room on the map: a short scene and 2 or 3 choices, no fight. Floor 1 has 1, floors 2 and 3 have 1 or 2 (rows 2\u20134). ' +
    'Each event at most once a run. It counts as a room (like a chest or camp), not a battle for the boss door. \u201cNext fight\u201d means your next battle of any kind.</p>' +
    table(['Event', 'Choices'], D.eventIds().map((id) => { const e = D.EVENTS[id]; s.phase = 'event'; s.ev = { id, step: '' }; return [esc(e.name), esc(D.eventLines(s).map((l) => l.say + (l.sub ? ' (' + l.sub + ')' : '')).join(' \u00b7 '))]; })));
}

// ---- Danger levels ----
section('levels', 'Danger levels', '<p class="note">Each level keeps the rules before it and adds its own: the levels add up (All in effect). ' +
  'Re-rolls: at most ' + D.MAX_REROLLS + ' a fight. ' + D.START_DICE + ' dice at every level.</p>' +
  table(['Level', 'Code mark', 'Its rule', 'All in effect', 'Re-rolls', 'Score \u00d7'], D.LEVELS.map((l) => [esc(l.name), l.ch ? '<code>' + esc(l.ch) + '</code>' : '\u2013',
    esc(l.rule), esc(D.levelSum(l.n).join(', ')), String(l.rr), l.zen ? 'no score' : String(l.mult)])) +
  '<h3>Fixed numbers</h3>' + table(['What', 'Rule'], [
    ['Elite', 'Health \u00d7' + D.ELITE_HP + ', hits +' + D.ELITE_HIT + '; level 4+: hits +' + D.L4_ELITE_HIT + ' more (+' + (D.ELITE_HIT + D.L4_ELITE_HIT) + ') and one more elite a floor'],
    ['Boss, level 5', 'Gets up once more with ' + D.PHASE2.hp * 4 + '/4 of its health; its hits +' + D.PHASE2.rage],
    ['XP', 'Battles won give XP (fight ' + D.XP.fight + ', elite ' + D.XP.elite + ', boss ' + D.XP.boss + '); at ' + D.XP_AT.join(' and ') + ' XP the weapon goes up a step. No boss door (v1.86.0)'],
    ['Reward picks, level 3+', 'The first ' + D.REWARD_PICKS + ' of the 3 the code makes (fights, elites, chests, bosses; camps keep theirs)'],
    ['Camp heal', Math.round(D.CAMP_HEAL[0] * 100) + '% of max health; level 2+: ' + Math.round(D.CAMP_HEAL[1] * 100) + '%'],
    // v1.35.0 (issue #3) healing
    ['Herbs (potion)', 'No card, no die. Heals ' + D.HERB.heal + ' a use (Mage Herbal box: +1); ' + D.HERB.uses + ' uses a floor, back on each new floor. Herbs+ (a reward, where the Herbs card was): ' + D.HERB.up + '. Use it on the map or in your turn.'],
    ['Boss won', 'Heals you to ' + Math.round(D.BOSS_HEAL[0] * 100) + '% of max health; level 3+: ' + Math.round(D.BOSS_HEAL[1] * 100) + '% (not the floor 3 boss)'],
    ['Elite won', 'Heals ' + D.ELITE_HEAL[0] + '; level 3+: ' + D.ELITE_HEAL[1]],
    ['Battle won', 'Max health +' + D.WIN_HP + ', not healed (v1.35.0; a fight heals nothing)'],
    ['Hot meal', 'Heals ' + D.MEAL],
    ['Foe health', 'Floor \u00d7' + D.HP_MUL.join(' / ') + '; a boss \u00d7' + D.BOSS_HP + ' more; level 1+: \u00d71.2 more']
  ]));

// ---- Hero tree, Pips, threats (v1.29.0, games/dice/dice-meta.js) ----
const M = require(path.join(ROOT, 'games/dice/dice-meta.js'));
section('tree', 'Hero tree and Pips', '<p class="note">Pips: ' + M.EARN.fight + ' a fight won, ' + M.EARN.elite + ' an elite, ' + M.EARN.boss + ' a boss, ' + M.EARN.win + ' a run won; times ' +
  M.MULT10.map((m, i) => 'L' + i + ' \u00d7' + m / 10).join(', ') + '; level 5: +' + M.THREAT_PCT + '% a threat point; round down; Zen none. ' +
  'The tree opens with a run won; a class tree with a run of that class; a weapon tree (v1.32.0, a subtab of its class) with a run using that weapon. ' +
  'In each branch of a class or weapon tree the two middle boxes are a pick: owning one shuts the other (respec frees it); the last box needs either. Respec is free. Tree and threats are the player\u2019s, never in the code.</p>' +
  M.TREES.filter((t) => t !== 'pact').concat(M.WEAPON_IDS).map((t) => {
    const w = M.isWeaponTree(t), title = t === 'common' ? 'Common' : w ? D.weapon(t).name + ' <span class="sub">(' + esc(D.cls(D.weapon(t).cls).name) + ' weapon tree)</span>' : D.cls(t).name;
    const after = (n) => n.req.map((r) => M.node(r).name).concat(n.any ? [n.any.map((r) => M.node(r).name).join(' or ')] : []).join(' + ') || '\u2013';
    const cols = M.treeNodes(t).some((n) => n.br) ? ['Node', 'Branch', 'Cost', 'After', 'Does'] : ['Node', 'Cost', 'After', 'Does'];
    // A tree with picks: the Pips to fill it (one box of each pick).
    const fill = M.treeNodes(t).filter((n) => !n.pick || M.treeNodes(t).find((m) => m.pick === n.pick) === n).reduce((a, n) => a + n.cost, 0);
    return '<h3>' + (w ? title : esc(title)) + ' (' + (fill === M.treeCost(t) ? M.treeCost(t) + ' Pips in all' : fill + ' Pips to fill, one box of each pick') + ')</h3>' +
      table(cols, M.treeNodes(t).map((n) => [esc(n.name)].concat(n.br ? [esc(M.branchName(t, n.br)) + (n.pick ? ' (pick 1 of 2)' : '')] : []).concat([String(n.cost), esc(after(n)), esc(n.text)])));
  }).join('') +
  '<h3>Pacts (v1.33.0: ' + M.PACT_COST + ' Pips each, ' + M.PACT_MAX + ' on at a time; v1.88.2 switch on or off for free)</h3>' +
  '<p class="note">Strong, each with a downside. A pact you hold works in every run it fits; one whose downside only costs some builds fits only them. Drop them on the Pacts tab (Pips back) to swap. v1.38.0: each is locked until its challenge is done (runs from v1.38.0 on count); then it still costs Pips.</p>' +
  table(['Pact', 'Up', 'Down', 'Fits', 'To open'], M.PACTS.map((x) => [esc(x.name), esc(x.up), esc(x.down), esc(M.pactFor(x).replace(/^Only:? (the )?/, '').replace(/\.$/, '') || 'Every class'), esc(M.ach(x.id).text)])) +
  '<h3>Foe threats (level 5, after a level 5 win; shown as L5+N)</h3>' +
  table(['Threat', 'Ranks', 'Points a rank', 'Does'], M.THREATS.map((x) => [esc(x.name), String(x.ranks), String(x.pts), esc(x.text)])) +
  '<p class="note">All threats: L5+' + M.MAX_PTS + '. Threats change foe numbers only: never the map, the foes or the dice.</p>');

// ---- Code formats ----
const ex = [];
const seed = '48213';
function exRow(code, what) { const p = D.parseCode(code); if (p) ex.push(['<code>' + esc(p.code) + '</code>', esc(what), esc(D.cls(p.cls).name), esc(D.weapon(p.weapon).name), esc(D.LEVELS[p.level].name), 'rules ' + p.rules]); }
exRow('R-' + seed, 'Random code, no letter (old form)');
exRow('R-261204', 'Daily code (yymmdd)');
D.LEVELS.forEach((l) => { if (l.ch) exRow('R' + l.ch + '-' + seed, 'Level mark'); });
D.CLASSES.forEach((k) => k.weapons.forEach((w) => exRow('R' + k.ch + w.ch + '-' + seed, k.name + ' + weapon letter')));
const lv3 = D.LEVELS[3];
if (lv3) D.CLASSES.forEach((k) => exRow('R' + lv3.ch + k.ch + k.weapons[k.weapons.length - 1].ch + '-' + seed, 'Level, class, weapon'));
exRow('RSN-' + seed, 'Warrior, rules 3 (N after the weapon, v1.26.0)');
exRow('R3AXN-' + seed, 'Archer, level 3, rules 3');
section('codes', 'Code formats', '<p class="note"><code>R</code>, then a level mark, then a class letter (the Warrior has none), then a weapon letter, a dash, and 5 digits (random) or 6 digits (a day). ' +
  'A code with a weapon letter plays rules 2. v1.26.0: an N after a Warrior or Archer weapon letter plays rules 3 (Mute, Brace); the page makes new runs that way. A Mage code (M + staff) or a Guardian code (G + weapon, v1.28.0) always plays rules 3. Each row below is read back by the game\u2019s own code reader.</p>' +
  table(['Code', 'Form', 'Class', 'Weapon', 'Level', 'Rules'], ex));

// ---- page ----
const syms = Array.from(used).map((id) => SYM[id]).join('\n');
const nav = sections.map((s) => '<a href="#' + s.id + '">' + esc(s.title) + '</a>').join('');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pip Climb glossary</title>
<script src="../../js/theme.js"></script>
<link rel="stylesheet" href="../../css/common.css">
<style>
body { margin: 0; padding: 0 12px 48px; max-width: 1100px; margin-inline: auto; }
header { padding: 10px 0 8px; margin-bottom: 8px; border-bottom: 2px solid var(--fg); }
#q { position: sticky; top: 0; z-index: 2; box-shadow: 0 6px 0 var(--bg); }
h1 { font-family: var(--serif); margin: 4px 0 6px; font-size: 1.6rem; }
h2 { font-family: var(--serif); border-bottom: 1px solid var(--fg); margin: 28px 0 8px; padding-bottom: 2px; scroll-margin-top: 48px; }
h3 { font-size: 1rem; margin: 16px 0 6px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
nav { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: .85rem; margin-bottom: 6px; }
nav a { color: var(--pencil); }
input[type=search] { width: 100%; box-sizing: border-box; font: inherit; padding: 6px 8px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--card); color: var(--fg); }
.wrap { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: .85rem; background: var(--card); }
th, td { text-align: left; vertical-align: top; padding: 5px 6px; border-bottom: 1px solid var(--line); }
th { font-size: .75rem; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); background: var(--card-2); }
td:first-child { white-space: nowrap; }
.ic { width: 16px; height: 16px; vertical-align: -3px; margin-right: 4px; }
.nm { white-space: nowrap; }
.sub { color: var(--muted); font-size: .78rem; font-weight: normal; white-space: normal; }
.note { color: var(--muted); font-size: .85rem; margin: 4px 0 8px; }
.tag { display: inline-block; font-size: .7rem; border: 1px solid var(--line); border-radius: 3px; padding: 0 4px; margin: 1px 0; white-space: nowrap; }
.tag.rare { border-color: var(--spot); color: var(--spot); }
code { font-family: var(--mono); }
.none { display: none; color: var(--muted); margin-top: 16px; }
@media (max-width: 640px) { table { min-width: 600px; } .wrap { margin-inline: -12px; padding-inline: 12px; } }
.gen { color: var(--muted); font-size: .75rem; margin-top: 32px; }
.ty { display: inline-flex; width: 12px; height: 12px; margin-right: 3px; vertical-align: -1px; }
.ty svg { width: 12px; height: 12px; }
.ty-atk { color: #b85c00; } .ty-def { color: var(--pencil); } .ty-util { color: #6b6b66; }
@media (prefers-contrast: more) { .ty { color: var(--fg); } }
@media (forced-colors: active) { .ty { color: CanvasText; } }
</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${syms}
</defs></svg>
<header>
<h1>Pip Climb glossary</h1>
<nav aria-label="Sections">${nav}</nav>
</header>
<input type="search" id="q" placeholder="Search (e.g. Corrode, 4+, Archer)" aria-label="Search the glossary">
<main>
${sections.map((s) => s.html).join('\n')}
<p class="none" id="none">Nothing matches.</p>
</main>
<p class="gen">Made by <code>node tools/dice-glossary.js</code> from games/dice/dice.js. Do not edit by hand.</p>
<script>
(function () {
  var q = document.getElementById('q'), rows = document.querySelectorAll('tbody tr');
  q.addEventListener('input', function () {
    var t = q.value.trim().toLowerCase(), any = false;
    rows.forEach(function (r) { var on = !t || r.textContent.toLowerCase().indexOf(t) >= 0; r.hidden = !on; any = any || on; });
    document.querySelectorAll('.wrap').forEach(function (w) { w.hidden = !!t && !w.querySelector('tbody tr:not([hidden])'); });
    document.querySelectorAll('main section').forEach(function (s) { s.hidden = !!t && !s.querySelector('tbody tr:not([hidden])'); });
    document.getElementById('none').style.display = any ? 'none' : 'block';
  });
})();
</script>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log('wrote ' + path.relative(ROOT, OUT) + ' (' + sections.length + ' sections, ' + used.size + ' icons)');
