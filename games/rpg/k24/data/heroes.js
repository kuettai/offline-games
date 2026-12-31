// Pip Knights24 hero stats (K5). Who they are is K3's (story/people.js); numbers are here. Reach, weapon and fixed
// rune follow cast/CAST.md. Stat at level L = base + grow x (L - 1) (aim, dodge, will grow 0.3 / lv for all; K1 reads).
// Added fields (CONTRACT sec 2.8 allows adds): role, fight (false = castle / army seat only), wear (armor class:
// heavy | light | robe; armor.who lists hero ids from it), knack (rune kinds that give +1 use, DESIGN 5.1).
// Fixed rune ids keep ids.js names; the cast names them: heartwood = Heartwood (Aled), kilnmark = Kinstone (Hedda),
// inkmoon = Tide Ink (Saffi), pathmark = Chart Eye (Wilda), oathsteel = Clasp Glove / Free Hand (Linnet),
// nightblood = Moon Thorn (Sir Gloamwell, id gloamwell), ironclasp = Clasp Heart (Odrec, foe).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('heroes', {
    // lead: all-round, Mid pole, front
    aled: { hp: 40, atk: 9, def: 4, aim: 6, dodge: 4, will: 4, spd: 8, reach: 'M', shield: false, accs: 1, rune: 'heartwood',
      grow: { hp: 6.5, atk: 1.55, def: 1.1, spd: 0.3 }, row: 'front', role: 'lead', fight: true, wear: 'light', knack: ['stone'] },
    // 1 rune carver: caster, Short knife, back
    hedda: { hp: 32, atk: 6, def: 3, aim: 6, dodge: 4, will: 9, spd: 7, reach: 'S', shield: false, accs: 2, rune: 'kilnmark',
      grow: { hp: 5, atk: 1.1, def: 0.8, spd: 0.3 }, row: 'back', role: 'caster', fight: true, wear: 'robe', knack: ['ember', 'lamp'] },
    // 2 shield tank
    ewan: { hp: 50, atk: 8, def: 7, aim: 5, dodge: 2, will: 3, spd: 5, reach: 'S', shield: true, accs: 1, rune: null,
      grow: { hp: 8, atk: 1.35, def: 1.5, spd: 0.2 }, row: 'front', role: 'tank', fight: true, wear: 'heavy', knack: ['stone'] },
    // 3 camp cook: healer, ladle + pot lid (shield)
    tansy: { hp: 36, atk: 6, def: 4, aim: 5, dodge: 4, will: 8, spd: 6, reach: 'S', shield: true, accs: 1, rune: null,
      grow: { hp: 5.5, atk: 1.1, def: 1, spd: 0.25 }, row: 'back', role: 'healer', fight: true, wear: 'light', knack: ['brook'] },
    // 4 fen thief: fast, steals
    rook: { hp: 34, atk: 8, def: 3, aim: 8, dodge: 9, will: 3, spd: 11, reach: 'S', shield: false, accs: 2, rune: null,
      grow: { hp: 5.5, atk: 1.5, def: 0.8, spd: 0.45 }, row: 'front', role: 'thief', fight: true, wear: 'light', knack: ['gust'] },
    // 5 smith: heavy hitter
    ottilie: { hp: 46, atk: 11, def: 5, aim: 5, dodge: 2, will: 3, spd: 4, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 7.5, atk: 1.9, def: 1.2, spd: 0.15 }, row: 'front', role: 'power', fight: true, wear: 'heavy', knack: ['ember', 'stone'] },
    wat: { hp: 30, atk: 5, def: 4, aim: 4, dodge: 3, will: 4, spd: 5, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 4, atk: 0.8, def: 0.8, spd: 0.2 }, row: 'back', role: 'works', fight: false, wear: 'light', knack: [] },
    // 7 fen hunter: archer
    wyn: { hp: 32, atk: 9, def: 3, aim: 10, dodge: 6, will: 4, spd: 9, reach: 'L', shield: false, accs: 1, rune: null,
      grow: { hp: 5, atk: 1.5, def: 0.8, spd: 0.35 }, row: 'back', role: 'archer', fight: true, wear: 'light', knack: ['gust'] },
    clem: { hp: 28, atk: 4, def: 3, aim: 4, dodge: 2, will: 6, spd: 4, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 3.5, atk: 0.7, def: 0.7, spd: 0.15 }, row: 'back', role: 'rally', fight: false, wear: 'light', knack: [] },
    marta: { hp: 26, atk: 4, def: 3, aim: 5, dodge: 3, will: 7, spd: 5, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 3.5, atk: 0.7, def: 0.7, spd: 0.2 }, row: 'back', role: 'scout', fight: false, wear: 'robe', knack: [] },
    // 10 axe knight: slow power
    dunstan: { hp: 52, atk: 12, def: 6, aim: 5, dodge: 1, will: 3, spd: 3, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 8, atk: 1.95, def: 1.3, spd: 0.15 }, row: 'front', role: 'power', fight: true, wear: 'heavy', knack: ['stone'] },
    bee: { hp: 26, atk: 4, def: 3, aim: 4, dodge: 4, will: 6, spd: 5, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 3.5, atk: 0.7, def: 0.7, spd: 0.2 }, row: 'back', role: 'supply', fight: false, wear: 'light', knack: [] },
    kit: { hp: 24, atk: 4, def: 2, aim: 5, dodge: 7, will: 3, spd: 9, reach: 'S', shield: false, accs: 2, rune: null,
      grow: { hp: 3, atk: 0.7, def: 0.6, spd: 0.3 }, row: 'back', role: 'scout', fight: false, wear: 'light', knack: [] },
    mags: { hp: 34, atk: 6, def: 4, aim: 5, dodge: 3, will: 4, spd: 5, reach: 'M', shield: false, accs: 1, rune: null,
      grow: { hp: 4.5, atk: 0.9, def: 0.8, spd: 0.2 }, row: 'back', role: 'works', fight: false, wear: 'light', knack: [] },
    // 14 street bard: support, harp (Long)
    iolo: { hp: 30, atk: 6, def: 3, aim: 7, dodge: 6, will: 8, spd: 8, reach: 'L', shield: false, accs: 2, rune: null,
      grow: { hp: 4.5, atk: 1.05, def: 0.8, spd: 0.35 }, row: 'back', role: 'support', fight: true, wear: 'light', knack: ['gust', 'lamp'] },
    rosamund: { hp: 26, atk: 4, def: 3, aim: 4, dodge: 3, will: 8, spd: 5, reach: 'S', shield: false, accs: 2, rune: null,
      grow: { hp: 3.5, atk: 0.7, def: 0.7, spd: 0.2 }, row: 'back', role: 'supply', fight: false, wear: 'robe', knack: [] },
    // 16 stable master: lance, rides (Mid), front
    ned: { hp: 44, atk: 10, def: 5, aim: 7, dodge: 4, will: 3, spd: 8, reach: 'M', shield: false, accs: 1, rune: null,
      grow: { hp: 7, atk: 1.7, def: 1.1, spd: 0.35 }, row: 'front', role: 'lancer', fight: true, wear: 'heavy', knack: ['gust'] },
    // 17 herbalist: thorn darts (Long), poisons
    sorrel: { hp: 30, atk: 8, def: 3, aim: 9, dodge: 6, will: 6, spd: 9, reach: 'L', shield: false, accs: 1, rune: null,
      grow: { hp: 4.5, atk: 1.35, def: 0.8, spd: 0.35 }, row: 'back', role: 'poison', fight: true, wear: 'light', knack: ['thorn'] },
    // 18 miner girl: pick, breaks guard
    nell: { hp: 42, atk: 10, def: 5, aim: 6, dodge: 4, will: 3, spd: 6, reach: 'S', shield: false, accs: 1, rune: null,
      grow: { hp: 7, atk: 1.75, def: 1.1, spd: 0.25 }, row: 'front', role: 'breaker', fight: true, wear: 'heavy', knack: ['stone'] },
    // 19 fen monk: healer, revive, staff (Mid)
    anselm: { hp: 38, atk: 7, def: 5, aim: 5, dodge: 3, will: 10, spd: 5, reach: 'M', shield: false, accs: 1, rune: null,
      grow: { hp: 6, atk: 1.2, def: 1, spd: 0.2 }, row: 'back', role: 'healer', fight: true, wear: 'robe', knack: ['brook', 'lamp'] },
    // 20 Clasp captain: spear (Mid) and shield
    horne: { hp: 48, atk: 11, def: 7, aim: 6, dodge: 3, will: 4, spd: 6, reach: 'M', shield: true, accs: 1, rune: null,
      grow: { hp: 7.5, atk: 1.8, def: 1.35, spd: 0.25 }, row: 'front', role: 'spear', fight: true, wear: 'heavy', knack: ['stone', 'thorn'] },
    // 21 map maker: Chart Eye (field rune, hidden stops)
    wilda: { hp: 26, atk: 4, def: 3, aim: 6, dodge: 4, will: 7, spd: 6, reach: 'S', shield: false, accs: 1, rune: 'pathmark',
      grow: { hp: 3.5, atk: 0.7, def: 0.7, spd: 0.2 }, row: 'back', role: 'scout', fight: false, wear: 'light', knack: [] },
    // 22 big shepherd: crook (Mid), guards others
    tam: { hp: 56, atk: 9, def: 8, aim: 5, dodge: 2, will: 4, spd: 3, reach: 'M', shield: false, accs: 1, rune: null,
      grow: { hp: 9, atk: 1.4, def: 1.6, spd: 0.15 }, row: 'front', role: 'tank', fight: true, wear: 'heavy', knack: ['stone', 'brook'] },
    // 23 ink witch: caster, ink brush (Long)
    saffi: { hp: 30, atk: 7, def: 3, aim: 7, dodge: 5, will: 11, spd: 8, reach: 'L', shield: false, accs: 2, rune: 'inkmoon',
      grow: { hp: 4.5, atk: 1.15, def: 0.8, spd: 0.3 }, row: 'back', role: 'caster', fight: true, wear: 'robe', knack: ['lamp', 'gust'] },
    // 24 rival: rapier, fast duelist
    linnet: { hp: 40, atk: 12, def: 5, aim: 9, dodge: 10, will: 6, spd: 12, reach: 'S', shield: false, accs: 2, rune: 'oathsteel',
      grow: { hp: 6.5, atk: 1.85, def: 1.1, spd: 0.45 }, row: 'front', role: 'duelist', fight: true, wear: 'light', knack: ['gust', 'lamp'] },
    // night recruit Sir Gloamwell (id gloamwell): sabre, Moon Thorn heals from damage dealt
    gloamwell: { hp: 46, atk: 12, def: 6, aim: 7, dodge: 6, will: 6, spd: 9, reach: 'S', shield: false, accs: 1, rune: 'nightblood',
      grow: { hp: 7, atk: 1.85, def: 1.2, spd: 0.3 }, row: 'front', role: 'knight', fight: true, wear: 'heavy', knack: ['thorn'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
