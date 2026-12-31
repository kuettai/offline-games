// Pip Knights24 runes (K5), Suikoden II model (15.8, 15.18).
// spell: 4 levels, each a fixed effect. Level n opens at hero level tune.spellOpen[n-1] unless the rune has its own
// open: [4 numbers] and openBy ('lv' default, or 'seats' for Heartwood: seats lit). Uses per battle come from the
// hero's level (tune.usesAt), never from the rune. power / heal scale with hero level in k24Damage (spellLvPct).
// level fields: name, target (foe1|foeRow|foeAll|ally1|allyRow|allyAll|self), power?, heal?, status?, turns?, raise?,
// cure?, breakClasp?, drain? (part of damage healed to the caster).
// attach: { kind: 'attach', on: 'weapon'|'body', pct, effect, text, price } - the % is stated on the card.
// field: { kind: 'field', effect, text } - works on route boards, not in battle (Chart Eye, Ink Sight). NEW kind: K1 / K4 read it.
// fixed: hero id (cannot be removed); foe: true for foe-only runes (Clasp Heart, Void Knot, the Clasp soldier rune).
// name: the word on the card (cast/CAST.md names the fixed ones).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('runes', {
    // shared spell runes: any free slot (head / rhand / lhand). Sold at the Rune Hall and rune shops (data/shops.js).
    ember: { name: 'Ember', kind: 'spell', el: 'fire', fixed: null, price: 200, levels: [
      { name: 'Spark', target: 'foe1', power: 16 }, { name: 'Blaze', target: 'foeRow', power: 14 },
      { name: 'Fire Wall', target: 'foeAll', power: 16, status: 'burn', turns: 3 }, { name: 'Sun Fall', target: 'foeAll', power: 36 }] },
    brook: { name: 'Brook', kind: 'spell', el: 'water', fixed: null, price: 200, levels: [
      { name: 'Mend', target: 'ally1', heal: 30 }, { name: 'Rain', target: 'allyAll', heal: 16 },
      { name: 'Wash', target: 'allyAll', heal: 10, cure: 'all' }, { name: 'Spring', target: 'allyAll', heal: 30, raise: 0.5 }] },
    gust: { name: 'Gust', kind: 'spell', el: 'wind', fixed: null, price: 220, levels: [
      { name: 'Cut Wind', target: 'foe1', power: 15 }, { name: 'Haste', target: 'allyRow', status: 'haste', turns: 3 },
      { name: 'Gale', target: 'foeAll', power: 15 }, { name: 'Sky Rend', target: 'foe1', power: 60 }] },
    stone: { name: 'Stone', kind: 'spell', el: 'earth', fixed: null, price: 220, levels: [
      { name: 'Wall', target: 'allyRow', status: 'guard', turns: 2 }, { name: 'Quake', target: 'foeRow', power: 15 },
      { name: 'Stone Skin', target: 'ally1', status: 'skin', turns: 3 }, { name: 'Fortress', target: 'allyAll', status: 'guard', turns: 3 }] },
    thorn: { name: 'Thorn', kind: 'spell', el: 'thorn', fixed: null, price: 240, levels: [
      { name: 'Briar', target: 'foe1', status: 'bind', turns: 2 }, { name: 'Sting', target: 'foeRow', power: 8, status: 'poison', turns: 3 },
      { name: 'Wither', target: 'foeAll', power: 13, status: 'weak', turns: 3 }, { name: 'Bramble Hall', target: 'foeAll', power: 30, status: 'bind', turns: 1 }] },
    lamp: { name: 'Lamp', kind: 'spell', el: 'light', fixed: null, price: 240, levels: [
      { name: 'Flash', target: 'foeRow', status: 'blind', turns: 2 }, { name: 'Glow', target: 'foe1', status: 'open', turns: 3, breakClasp: true },
      { name: 'Ward', target: 'allyAll', status: 'ward', turns: 3 }, { name: 'Dawn', target: 'foeAll', power: 34, breakClasp: true }] },
    // fixed runes (cannot be removed). Heartwood grows with seats lit (DESIGN 5.1), not hero level.
    heartwood: { name: 'Heartwood', kind: 'spell', el: 'wood', fixed: 'aled', price: 0, openBy: 'seats', open: [1, 8, 16, 24], levels: [
      { name: 'Root Guard', target: 'allyAll', status: 'guard', turns: 1 }, { name: 'Sap Mend', target: 'allyAll', heal: 20 },
      { name: 'Ring Bark', target: 'foeAll', power: 22 }, { name: 'Full Bloom', target: 'allyAll', heal: 45, breakClasp: true }] },
    kilnmark: { name: 'Kinstone', kind: 'spell', el: 'fire', fixed: 'hedda', price: 0, levels: [
      { name: 'Kin Spark', target: 'foe1', power: 17 }, { name: 'Kin Light', target: 'foeRow', power: 13, status: 'blind', turns: 1 },
      { name: 'Kiln Ward', target: 'allyAll', status: 'ward', turns: 3 }, { name: 'Kinfire', target: 'foeAll', power: 38, status: 'burn', turns: 2 }] },
    inkmoon: { name: 'Tide Ink', kind: 'spell', el: 'ink', fixed: 'saffi', price: 0, levels: [
      { name: 'Ink Drop', target: 'foe1', power: 17 }, { name: 'Tide', target: 'foeRow', power: 15 },
      { name: 'Bend Ink', target: 'foe1', status: 'open', turns: 3, breakClasp: true }, { name: 'Moon Tide', target: 'foeAll', power: 38 }] },
    oathsteel: { name: 'Free Hand', kind: 'spell', el: 'wind', fixed: 'linnet', price: 0, levels: [
      { name: 'Feint', target: 'foe1', power: 18 }, { name: 'Riposte', target: 'self', status: 'counter', turns: 2 },
      { name: 'Lunge Line', target: 'foeRow', power: 18 }, { name: 'Free Oath', target: 'foe1', power: 66, breakClasp: true }],
      // before she breaks it (duels and fights as a foe, until c8_linnet3)
      early: { name: 'Clasp Glove', until: 'c8_linnet3', levels: [
        { name: 'Clasp Feint', target: 'foe1', power: 18 }, { name: 'Bind Parry', target: 'self', status: 'counter', turns: 2 },
        { name: 'Chain Lunge', target: 'foeRow', power: 18, status: 'bind', turns: 1 }, { name: 'Iron Oath', target: 'foe1', power: 66 }] } },
    nightblood: { name: 'Moon Thorn', kind: 'spell', el: 'thorn', fixed: 'gloamwell', price: 0, levels: [
      { name: 'Moon Bite', target: 'foe1', power: 17, drain: 0.5 }, { name: 'Night Veil', target: 'self', status: 'dodge', turns: 2 },
      { name: 'Thorn Moon', target: 'foeRow', power: 16, drain: 0.3 }, { name: 'Gloaming', target: 'foeAll', power: 34, drain: 0.3 }] },
    ironclasp: { name: 'Clasp Heart', kind: 'spell', el: 'clasp', fixed: 'odrec', foe: true, price: 0, levels: [
      { name: 'Bind Chain', target: 'foeRow', status: 'bind', turns: 1 }, { name: 'Chain Toll', target: 'foeAll', power: 14 },
      { name: 'Hold Fast', target: 'foeAll', status: 'bind', turns: 1 }, { name: 'Grey Pull', target: 'foeAll', power: 34 }] },
    voidknot: { name: 'Void Knot', kind: 'spell', el: 'ink', fixed: 'corve', foe: true, price: 0, levels: [
      { name: 'Ink Lance', target: 'foe1', power: 18 }, { name: 'Grey Rain', target: 'foeAll', power: 8, status: 'blind', turns: 2 },
      { name: 'Tile Fall', target: 'foeRow', power: 20 }, { name: 'Void Ring', target: 'foeAll', power: 34 }] },
    // field runes (route boards)
    pathmark: { name: 'Chart Eye', kind: 'field', fixed: 'wilda', price: 0, effect: { hidden: 'stops', edges: true },
      text: 'Shows hidden stops and secret edges on every route board.' },
    inksight: { name: 'Ink Sight', kind: 'field', fixed: null, price: 0, effect: { hidden: 'stops' },
      text: 'Shows hidden stops on the board you stand on. From the Void (Corve).' },
    // attach runes: weapon or body slot, set at the Rune Hall. Stated %, no hidden numbers (15.8).
    counter: { name: 'Payback', kind: 'attach', on: 'weapon', pct: 25, effect: { counter: 1 }, text: '25% to counter', price: 300 },
    fury: { name: 'Second Swing', kind: 'attach', on: 'weapon', pct: 20, effect: { twice: 1 }, text: '20% to hit twice', price: 900 },
    drain: { name: 'Leech Edge', kind: 'attach', on: 'weapon', pct: 30, effect: { drain: 0.25 }, text: '30% to heal a quarter of the damage', price: 700 },
    burnedge: { name: 'Burn Edge', kind: 'attach', on: 'weapon', pct: 25, effect: { status: 'burn', turns: 3 }, text: '25% Burn', price: 400 },
    venomedge: { name: 'Venom Edge', kind: 'attach', on: 'weapon', pct: 25, effect: { status: 'poison', turns: 3 }, text: '25% Poison', price: 450 },
    stunedge: { name: 'Stun Edge', kind: 'attach', on: 'weapon', pct: 15, effect: { status: 'daze', turns: 1 }, text: '15% Daze', price: 1200 },
    swift: { name: 'Quick Step', kind: 'attach', on: 'body', pct: 25, effect: { first: 1 }, text: '25% to act first in the round', price: 600 },
    guard: { name: 'Half Shield', kind: 'attach', on: 'body', pct: 20, effect: { halve: 1 }, text: '20% to take half damage', price: 800 },
    wardskin: { name: 'Ward Skin', kind: 'attach', on: 'body', pct: 40, effect: { resist: 'all' }, text: '40% to block a status', price: 1000 },
    thornskin: { name: 'Thorn Skin', kind: 'attach', on: 'body', pct: 30, effect: { reflect: 0.3 }, text: '30% to hit back 30% of a Short hit', price: 1500 },
    // foe-only: the Clasp rune each Clasp soldier carries (foes[].rune holds its break rule)
    clasp: { name: 'Clasp', kind: 'attach', on: 'body', foe: true, pct: 100, effect: { bound: 1 }, text: '100%: bound to Odrec until broken', price: 0 }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
