// Pip Knights24 engine tests: a small fixture scenario (OWNER: K1). The K5 tables are one-row samples tonight, so the
// engine tests run on their own numbers. Shapes follow CONTRACT.md sec 4.
'use strict';
const RPG = require('../games/rpg/k24/index.js');

function fixture() {
  const D = {
    rules: { rows: true, unite: true, runes: 'k24', duelBluffs: false },
    heroes: {
      aled: { hp: 60, atk: 24, def: 6, aim: 6, dodge: 4, will: 3, spd: 11, reach: 'M', shield: false, accs: 1, rune: 'heartwood', grow: { hp: 6, atk: 2, def: 1, spd: 0.5 }, row: 'front' },
      ewan: { hp: 70, atk: 18, def: 8, aim: 5, dodge: 3, will: 2, spd: 9, reach: 'S', shield: true, accs: 1, rune: null, grow: { hp: 7, atk: 2, def: 1 }, row: 'front' },
      rook: { hp: 50, atk: 16, def: 4, aim: 8, dodge: 8, will: 2, spd: 13, reach: 'S', shield: false, accs: 2, rune: null, grow: { hp: 5, atk: 2 }, row: 'front' },
      hedda: { hp: 40, atk: 8, def: 3, aim: 5, dodge: 4, will: 8, spd: 8, reach: 'S', shield: false, accs: 1, rune: null, grow: { hp: 4, atk: 1 }, row: 'back' },
      wyn: { hp: 45, atk: 15, def: 3, aim: 9, dodge: 6, will: 3, spd: 14, reach: 'L', shield: false, accs: 1, rune: null, grow: { hp: 4, atk: 2 }, row: 'back' },
      tansy: { hp: 42, atk: 9, def: 3, aim: 4, dodge: 4, will: 6, spd: 7, reach: 'S', shield: false, accs: 1, rune: null, grow: { hp: 4, atk: 1 }, row: 'back' }
    },
    weapons: {
      aled: { name: 'Ferry Pole', reach: 'M', lv: [{ atk: 0, mats: {} }, { atk: 3, mats: { fenwood: 2 } }, { atk: 6, mats: { iron: 2 } }, { atk: 9, mats: {} }, { atk: 12, mats: {} }, { atk: 15, mats: {} }] }
    },
    people: { aled: { name: 'Aled' }, ewan: { name: 'Ewan' } },
    unites: {
      ferry: { heroes: ['aled', 'ewan'], rows: { aled: 'front', ewan: 'front' }, reach: 'S1', mult: 1.6, cd: 2, effect: { cover: { by: 'ewan', of: 'aled', rounds: 1 } }, down: null },
      banners: { heroes: ['aled', 'rook'], rows: { aled: 'front', rook: 'front' }, reach: 'any1', mult: 2.5, cd: 'once', effect: { ignoreGuard: true }, down: 'once' },
      snatch: { heroes: ['rook', 'aled'], rows: { rook: 'front' }, reach: 'S1', mult: 1.3, effect: { steal: true }, down: 'open' },
      kindled: { heroes: ['hedda', 'wyn'], rows: {}, reach: 'backRow', mult: 1.4, atkOf: ['wyn'], effect: { status: 'burn' }, down: { cast: 'hedda', rune: 'ember' } }
    },
    runes: {
      heartwood: { kind: 'spell', el: 'wood', fixed: 'aled', price: 0, seatsAt: [1, 8, 16, 24], levels: [
        { name: 'Root Guard', target: 'allyAll', status: 'guardUp' }, { name: 'Sap Mend', target: 'allyAll', heal: 20 },
        { name: 'Ring Bark', target: 'foeAll', power: 40 }, { name: 'Full Bloom', target: 'allyAll', heal: 60 }] },
      ember: { kind: 'spell', el: 'fire', fixed: null, price: 200, levels: [
        { name: 'Spark', target: 'foe1', power: 18 }, { name: 'Blaze', target: 'foeRow', power: 24 },
        { name: 'Fire Wall', target: 'foeAll', power: 30, status: 'burn' }, { name: 'Sun Fall', target: 'foeAll', power: 52 }] },
      brook: { kind: 'spell', el: 'water', fixed: null, price: 200, levels: [
        { name: 'Mend', target: 'ally1', heal: 25 }, { name: 'Rain', target: 'allyAll', heal: 20 }, { name: 'Wash', target: 'ally1', cure: true }, { name: 'Spring', target: 'ally1', raise: true, heal: 30 }] },
      counter: { kind: 'attach', on: 'weapon', pct: 25, effect: { counter: 1 }, text: '25% to counter', price: 300 },
      guard: { kind: 'attach', on: 'body', pct: 100, effect: { guard: 1 }, text: '100% to halve', price: 300 },
      fury: { kind: 'attach', on: 'weapon', pct: 100, effect: { status: 'burn' }, text: '100% to burn', price: 300 }
    },
    items: { herb: { heal: 30, price: 10, target: 'hero', battle: true }, down: { raise: 50, price: 40, target: 'hero', battle: true } },
    armor: { cap: { slot: 'head', def: 1, price: 40, who: null }, mail: { slot: 'body', def: 4, mods: { spd: -1 }, price: 90, who: null },
      kite: { slot: 'shield', def: 3, price: 80, who: ['ewan'] } },
    accs: { boots: { mods: { spd: 2 }, pct: null, price: 60 }, ring: { mods: {}, pct: 10, price: 90 } },
    mats: { iron: { price: 8 }, fenwood: { price: 5 } },
    foes: {
      soldier: { lv: 3, hp: 60, atk: 12, def: 8, aim: 4, dodge: 0, will: 0, spd: 10, row: 'front', reach: 'S', el: {}, gold: 10, exp: 12, drop: ['iron'], moves: [{ name: 'Cut', power: 1, target: 'hero' }], rune: 'clasp' },
      archer: { lv: 3, hp: 40, atk: 11, def: 4, aim: 6, dodge: 2, will: 0, spd: 12, row: 'back', reach: 'L', el: { fire: 1.5 }, gold: 8, exp: 10, drop: [], moves: [{ name: 'Arrow', power: 1, target: 'hero' }], rune: null },
      brute: { lv: 3, hp: 50, atk: 14, def: 2, aim: 4, dodge: 0, will: 0, spd: 5, row: 'back', reach: 'S', el: {}, gold: 5, exp: 8, drop: [], moves: [{ name: 'Smash', power: 1, target: 'hero' }], rune: null },
      dummy: { lv: 1, hp: 999, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, spd: 1, row: 'front', reach: 'S', el: {}, gold: 0, exp: 0, drop: [], moves: [{ name: 'Wait', power: 0.01, target: 'hero' }], rune: null },
      rat: { lv: 1, hp: 14, atk: 5, def: 1, aim: 2, dodge: 2, will: 0, spd: 6, row: 'front', reach: 'S', el: {}, gold: 3, exp: 4, drop: ['fenwood'], moves: [{ name: 'Bite', power: 1, target: 'hero' }], rune: null }
    },
    groups: {
      g_soldier: { foes: [{ id: 'soldier', row: 'front' }] },
      g_mix: { foes: [{ id: 'soldier', row: 'front' }, { id: 'archer', row: 'back' }] },
      g_brute: { foes: [{ id: 'rat', row: 'front' }, { id: 'brute', row: 'back' }] },
      g_rats: { foes: [{ id: 'rat', row: 'front' }, { id: 'rat', row: 'front' }, { id: 'rat', row: 'back' }] },
      g_dummy: { foes: [{ id: 'dummy', row: 'front' }, { id: 'archer', row: 'back' }] },
      g_boss: { foes: [{ id: 'soldier', row: 'front' }], boss: 'soldier' }
    },
    duels: {
      du_rook: { grit: 5, script: ['lunge', 'cut', 'guard', 'guard'], tells: { lunge: 'Too slow, ferry boy.', cut: 'Watch my hands.', guard: 'Come on, then.' },
        bluff: null, rounds: 0, win: 'grit', hint: 'Rook always says "Come on, then." before he guards.' },
      du_rook5: { grit: 5, script: ['lunge', 'cut', { say: 'guard', tic: true }, 'guard', { say: 'lunge', tic: true }, 'cut'],
        tells: { lunge: 'Too slow, ferry boy.', cut: 'Watch my hands.', guard: 'Come on, then.' }, bluff: { from: 1, tic: 'wink' }, rounds: 0, win: 'grit' },
      du_linnet1: { grit: 7, script: ['cut', 'lunge', 'guard', 'cut'], tells: { cut: 'a', lunge: 'b', guard: 'c' }, bluff: null, rounds: 8, win: 'points' },
      du_linnet3: { grit: 8, script: ['lunge'], tells: { lunge: 'Again!', cut: '', guard: '' }, bluff: null, rounds: 0, win: 'guard', guards: 4 },
      du_horne: { grit: 7, script: [{ pose: 'lunge' }, { pose: 'guard' }], tells: { poses: { lunge: 'helm tilt', guard: 'chain shift', cut: 'stillness' } }, bluff: null, rounds: 0, win: 'grit' }
    },
    status: {}, bonds: {}
  };
  return D;
}

function save(over) {
  const st = { seed: 'test', gold: 0, bag: {}, flags: {}, seats: {}, smithTier: 0,
    heroes: { aled: { lv: 10, exp: 0, wlv: 0, gear: {}, runes: {} }, ewan: { lv: 10, exp: 0, wlv: 0, gear: {}, runes: {} },
      rook: { lv: 10, exp: 0, wlv: 0, gear: {}, runes: {} }, hedda: { lv: 10, exp: 0, wlv: 0, gear: {}, runes: {} },
      wyn: { lv: 10, exp: 0, wlv: 0, gear: {}, runes: {} }, tansy: { lv: 2, exp: 0, wlv: 0, gear: {}, runes: {} } },
    party: ['aled', 'ewan', 'rook', 'hedda', 'wyn'], formation: { front: ['aled', 'ewan', 'rook'], back: ['hedda', 'wyn'] } };
  return Object.assign(st, over || {});
}

module.exports = { RPG, fixture, save };
