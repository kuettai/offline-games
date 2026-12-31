// Pip Knights24 army data (K2): the army battles of ch5-ch9 (DESIGN 7.6), main-path quality. Shapes and ground letters:
// see battles-ch3.js. Extra keys: cart (escort: { id, name, kind: 'cart', troops, col, row, to, roll }), reserve
// ({ turn, at: [[col, row]], max }: prep squads past `squads` wait and march in from the back edge), light
// ({ turn }: with all 24 seats lit, foe squads marked `bound` are freed on that turn).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('army.battles', {
    // ch5: Works and Supply. The town wall (X) has one gate on the road; break it, then Sedge's banner on the hill.
    ab_marketgate: {
      chapter: 'ch5', place: 'tallowmarket', title: 'The Market Gate', cols: 12, rows: 10, turns: 12, goal: 'banner', lv: 18, squads: 4,
      gold: 700, flag: 'c5_docks',
      intro: 'Capt. Sedge holds Tallowmarket behind its wall. Sappers break a gate twice as fast.',
      map: [
        '..w...X..hh.',
        '.ww...X..hh.',
        '......X.....',
        '..h...X..w..',
        'rrrrrrrrrrrr',
        '......X..w..',
        '.w....X.....',
        '.ww...X..hh.',
        '......X..hh.',
        '..h...X.....'
      ],
      start: [[1, 3], [1, 5], [2, 2], [2, 6], [0, 4]],
      prep: [['ewan', 'wat', 'tansy'], ['ned', 'ottilie'], ['wyn', 'hedda', 'rook'], ['iolo', 'mags', 'bee']],
      foes: [
        { id: 'gate', name: 'Market Gate', kind: 'gate', troops: 44, col: 6, row: 4, rule: 'still', guard: true, title: 'Iron-bound gate' },
        { id: 'sedge', name: 'Capt. Sedge', who: 'sedge', kind: 'bow', troops: 56, col: 10, row: 7, rule: 'hill', banner: true, cmd: true, guard: true, title: 'Iron Ring', kin: 'mags' },
        { id: 'gun1', name: 'Clasp Gunners', kind: 'bow', troops: 22, col: 9, row: 1, rule: 'hill' },
        { id: 'cf1', name: 'Clasp Foot', kind: 'foot', troops: 26, col: 8, row: 3, rule: 'bridge' },
        { id: 'cf2', name: 'Clasp Foot', kind: 'foot', troops: 26, col: 8, row: 5, rule: 'bridge' },
        { id: 'ch', name: 'Dock Horse', kind: 'horse', troops: 22, col: 10, row: 4, rule: 'rush', wake: 4 }
      ],
      hints: ['Ewan: "Put Wat or Mags in a squad at the gate: Sappers hit it x2."', 'Ewan: "Sedge has no weak side. Thunder Charge and Ember Volley still work on her."']
    },
    // ch6: escort and Scouts. Walk the miners' cart along the road to the east edge; Harl's crews hunt it.
    ab_mineroad: {
      chapter: 'ch6', place: 'mineroad', title: 'The Mine Road', cols: 12, rows: 10, turns: 12, goal: 'escort', lv: 22, squads: 4,
      gold: 800, flag: 'c6_mines',
      intro: 'Walk the miners\' cart to the far edge. If the cart breaks, the battle is lost.',
      cart: { id: 'cart', name: 'Miners\' cart', kind: 'cart', troops: 30, col: 0, row: 5, to: 11, roll: 1 },
      map: [
        '.ww..hh..ww.',
        '.w...hh...w.',
        '...X....X...',
        '..XX..w.XX..',
        '.....w......',
        'rrrrrrrrrrrr',
        '......w.....',
        '..XX....XX..',
        '...X..hh.X..',
        '.ww...hh..w.'
      ],
      start: [[1, 4], [1, 6], [0, 3], [0, 7], [0, 6]],
      prep: [['ewan', 'dunstan', 'marta'], ['ned', 'ottilie'], ['wyn', 'sorrel', 'kit'], ['hedda', 'iolo', 'tansy']],
      foes: [
        { id: 'harl', name: 'Foreman Harl', who: 'harl', kind: 'foot', troops: 37, col: 10, row: 5, rule: 'hunt', cmd: true, guard: true, title: 'Bound Foreman', kin: 'nell' },
        { id: 'mb1', name: 'Mine Bound', kind: 'foot', troops: 21, col: 6, row: 1, rule: 'hunt' },
        { id: 'mb2', name: 'Mine Bound', kind: 'foot', troops: 21, col: 6, row: 8, rule: 'hunt', wake: 2 },
        { id: 'mh', name: 'Clasp Horse', kind: 'horse', troops: 20, col: 11, row: 2, rule: 'hunt', wake: 3 },
        { id: 'mbw', name: 'Clasp Bow', kind: 'bow', troops: 15, col: 8, row: 8, rule: 'shoot' }
      ],
      hints: ['Ewan: "Keep a squad on each side of the cart. They can\'t hit what they can\'t reach."', 'Ewan: "Iron Wall on the squad next to the cart makes the cart take half too."']
    },
    // ch7: walls. Hold Ringmoot's keep for 12 turns against Warden Hask's siege.
    ab_siege: {
      chapter: 'ch7', place: 'ringmoot', title: 'The Siege of Ringmoot', cols: 12, rows: 10, turns: 12, goal: 'hold', lv: 26, squads: 6,
      gold: 900, flag: 'c7_siege',
      intro: 'Hold the keep for 12 turns. If a Clasp squad stands on the keep, Ringmoot falls.',
      map: [
        'kkW.....w...',
        'kkW..h......',
        'WWW.....ww..',
        '...W........',
        '...W..h...rr',
        '...W.....rr.',
        '...W........',
        'WWW.....ww..',
        'kkW..h......',
        'kkW.....w...'
      ],
      start: [[1, 1], [1, 8], [3, 3], [3, 6], [2, 2], [2, 7]],
      prep: [['ewan', 'dunstan', 'tam'], ['ottilie', 'nell'], ['ned', 'horne'], ['wyn', 'sorrel', 'bee'], ['hedda', 'iolo', 'tansy'], ['anselm', 'rook', 'clem']],
      foes: [
        { id: 'hask', name: 'Warden Hask', who: 'hask', kind: 'horse', troops: 34, col: 10, row: 4, rule: 'siege', cmd: true, guard: true, title: 'Hound Master', wake: 3 },
        { id: 'ram', name: 'Siege Ram', kind: 'foot', troops: 30, col: 9, row: 5, rule: 'siege', cmd: true, title: 'Ram' },
        { id: 'sk1', name: 'Clasp Knights', kind: 'foot', troops: 24, col: 8, row: 1, rule: 'siege' },
        { id: 'sk2', name: 'Clasp Knights', kind: 'foot', troops: 24, col: 8, row: 8, rule: 'siege' },
        { id: 'sb1', name: 'Clasp Bow', kind: 'bow', troops: 16, col: 10, row: 2, rule: 'shoot' },
        { id: 'sb2', name: 'Clasp Bow', kind: 'bow', troops: 16, col: 10, row: 7, rule: 'shoot' },
        { id: 'hh', name: 'Hounds', kind: 'horse', troops: 18, col: 11, row: 5, rule: 'rush', wake: 2 }
      ],
      hints: ['Ewan: "Stand on the walls: +2 def. Let them come to you."', 'Ewan: "Hask wakes on turn 3. Keep Thunder Charge for him."']
    },
    // ch8: split forces. Two roads round the crags, a banner at the end of each.
    ab_cragpass: {
      chapter: 'ch8', place: 'cragpass', title: 'The Crag Pass', cols: 12, rows: 10, turns: 12, goal: 'banner', lv: 30, squads: 6,
      gold: 1000, flag: 'c8_done',
      intro: 'Two roads, two banners. Break both.',
      map: [
        '...w....hhf.',
        'rrrrrrrrrrr.',
        '..w....w....',
        'XXXX..XXXXXX',
        'XXXXX..XXXXX',
        'XXXXX..XXXXX',
        'XXXX..XXXXXX',
        '..w....w....',
        'rrrrrrrrrrr.',
        '...w....hhf.'
      ],
      start: [[0, 1], [1, 0], [1, 2], [0, 8], [1, 7], [1, 9]],
      prep: [['ewan', 'tam', 'marta'], ['ned', 'ottilie'], ['wyn', 'sorrel'], ['dunstan', 'nell', 'bee'], ['horne', 'kit'], ['hedda', 'iolo', 'tansy']],
      foes: [
        { id: 'brask', name: 'Sgt. Brask', who: 'brask', kind: 'horse', troops: 50, col: 10, row: 0, rule: 'hold', banner: true, cmd: true, guard: true, title: 'Banner Guard' },
        { id: 'linnet', name: 'Linnet', who: 'linnet', kind: 'horse', troops: 50, col: 10, row: 9, rule: 'hold', banner: true, cmd: true, guard: true, title: 'Odrec\'s Champion' },
        { id: 'iw1', name: 'Iron Wolves', kind: 'horse', troops: 30, col: 7, row: 1, rule: 'rush', wake: 2 },
        { id: 'iw2', name: 'Iron Wolves', kind: 'horse', troops: 30, col: 7, row: 8, rule: 'rush', wake: 2 },
        { id: 'cb1', name: 'Crag Bow', kind: 'bow', troops: 24, col: 9, row: 0, rule: 'hill' },
        { id: 'cb2', name: 'Crag Bow', kind: 'bow', troops: 24, col: 9, row: 9, rule: 'hill' },
        { id: 'ck1', name: 'Clasp Knights', kind: 'foot', troops: 30, col: 5, row: 4, rule: 'bridge' }
      ],
      hints: ['Ewan: "Split three and three. The middle gap lets one side help the other."', 'Ewan: "Foot beats their Iron Wolves. Put a Foot squad up front on each road."']
    },
    // ch9: reserves, and the Round Oak's light. Break the Marshal's banner.
    ab_gallowfield: {
      chapter: 'ch9', place: 'gallowcrag', title: 'Gallowcrag Field', cols: 12, rows: 10, turns: 14, goal: 'banner', lv: 34, squads: 6,
      gold: 1500, flag: 'c9_lastcall',
      intro: 'Marshal Odrec\'s banner flies over Gallowcrag. Your reserves march in on turn 4.',
      reserve: { turn: 4, at: [[0, 2], [0, 4], [0, 5], [0, 7]], max: 4 },
      light: { turn: 6 },
      map: [
        '..w...h...hh',
        '.ww..hh..hfh',
        '.....w....hh',
        '..h.....w...',
        'rrrrrrrrrrr.',
        'rrrrrrrrrrr.',
        '..h.....w...',
        '.....w....hh',
        '.ww..hh..hfh',
        '..w...h...hh'
      ],
      start: [[1, 3], [1, 4], [1, 5], [1, 6], [2, 2], [2, 7]],
      prep: [['ewan', 'tam', 'marta'], ['ned', 'ottilie', 'clem'], ['wyn', 'sorrel', 'kit'], ['dunstan', 'nell', 'bee'], ['hedda', 'iolo', 'tansy'],
        ['horne', 'wilda'], ['linnet', 'rook'], ['saffi', 'wat'], ['anselm', 'rosamund'], ['mags']],
      foes: [
        { id: 'odrec', name: 'Marshal Odrec', who: 'odrec', kind: 'foot', troops: 130, col: 10, row: 1, rule: 'hold', banner: true, cmd: true, guard: true, title: 'Clasp Heart' },
        { id: 'banwick', name: 'Capt. Banwick', who: 'banwick', kind: 'foot', troops: 56, col: 10, row: 8, rule: 'hold', cmd: true, guard: true, title: 'Banner Guard', kin: 'dunstan' },
        { id: 'bm', name: 'Bound Marshal', kind: 'horse', troops: 48, col: 8, row: 4, rule: 'rush', cmd: true, title: 'Commander', wake: 2 },
        { id: 'cg1', name: 'Chain Guard', kind: 'foot', troops: 36, col: 7, row: 2, rule: 'bridge', bound: true },
        { id: 'cg2', name: 'Chain Guard', kind: 'foot', troops: 36, col: 7, row: 7, rule: 'bridge', bound: true },
        { id: 'gb1', name: 'Gallow Bow', kind: 'bow', troops: 30, col: 11, row: 3, rule: 'shoot', bound: true },
        { id: 'gb2', name: 'Gallow Bow', kind: 'bow', troops: 30, col: 11, row: 6, rule: 'shoot' },
        { id: 'gs', name: 'Gallow Shades', kind: 'rune', troops: 30, col: 9, row: 5, rule: 'bridge' }
      ],
      hints: ['Ewan: "Hold back on turns 1-3. The reserves come in on turn 4 from the left edge."', 'Ewan: "Odrec has no weak side. Save Thunder Charge and Ember Volley for his fort."']
    }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
