// Pip Ember & Ribbon chapter 3: normal foes and their fixed groups (foes mock foes.md, ch3). Soren, Lila, Dob, Lv 6-10.
// Knots (CONTRACT.md 2): the party has every kind (Sword, Ember, Fan, Gale, Drum, Frost), so a foe may be weak to any two.
// Foe moves run in order by round (no dice in what a foe picks). `knot: N` = ties N more Knots on itself. `heal: N`
// = heals itself N% (data-ch2-3/ENGINE-NEEDS.md 3; with `wait` a plain wait until then). Heave's Soot sends a hero to
// the end of the strip (the mock's "pushes a hero to the end"). Kell is Soren's Challenge duel (c3_g_duel).
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/foes.js',
    foes: {
      c3_bandit: { name: 'Road Bandit', lv: 6, hp: 120, atk: 14, def: 7, aim: 12, dodge: 8, will: 2, gold: 15, drop: ['c3_bandana'],
        knots: 3, weak: ['fan', 'drum'],
        moves: [{ name: 'Club', power: 1, target: 'front', look: 'bonk' }, { name: 'Toll', power: 0.6, target: 'lowest', status: 'soot', base: 40, look: 'slash' }] },
      c3_wickling: { name: 'Wickling', lv: 7, hp: 100, atk: 13, def: 6, aim: 12, dodge: 9, will: 3, gold: 16, drop: ['c3_lampoil'],
        knots: 3, weak: ['frost', 'gale'],
        moves: [{ name: 'Flare', power: 0.9, target: 'front', status: 'burn', base: 35, look: 'burst' }, { name: 'Glow', wait: true, heal: 8 },
          { name: 'Flare', power: 0.9, target: 'last', status: 'burn', base: 35, look: 'burst' }] },
      c3_snatch: { name: 'Snatchling', lv: 8, hp: 110, atk: 15, def: 6, aim: 13, dodge: 14, will: 2, fast: 1, gold: 20, drop: ['c3_purse'],
        knots: 2, weak: ['sword', 'fan'],
        moves: [{ name: 'Pickpocket', power: 0.8, target: 'lowest', status: 'soot', base: 45, look: 'slash' }, { name: 'Dash', power: 1, target: 'front', look: 'bite' }] },
      c3_confetti: { name: 'Confetti Sprite', lv: 9, hp: 90, atk: 14, def: 5, aim: 14, dodge: 12, will: 3, gold: 22, drop: ['c3_paperstar'],
        knots: 2, weak: ['ember', 'gale'],
        moves: [{ name: 'Pop', power: 0.6, target: 'all', look: 'burst' }, { name: 'Dazzle', power: 0.5, target: 'front', status: 'soot', base: 45, look: 'burst' }] },
      c3_brute: { name: 'Dock Brute', lv: 10, hp: 300, atk: 20, def: 10, aim: 12, dodge: 4, will: 3, gold: 40, drop: ['c3_hook'],
        knots: 4, weak: ['fan', 'frost'],
        moves: [{ name: 'Shove', power: 0.8, target: 'front', look: 'bonk' }, { name: 'Crush', power: 1.6, target: 'front', look: 'bonk' },
          { name: 'Heave', power: 0.8, target: 'front', status: 'soot', base: 60, look: 'bonk' }] },
      c3_toll: { name: 'Toll Captain', lv: 8, hp: 450, atk: 18, def: 9, aim: 12, dodge: 6, will: 3, gold: 50, exp: 600, elite: true,
        drop: ['c3_bandana', 'bigsalve'], knots: 5, weak: ['drum', 'ember'],
        moves: [{ name: 'Club', power: 1, target: 'front', look: 'bonk' }, { name: 'Big Swing', power: 1.4, target: 'front', look: 'slash' },
          { name: 'Brace', wait: true, knot: 2 }] },
      // Challenge duel (Soren's town move on Kell, CONTRACT.md 5): win once for the Juggler's Pin; lose = back to the talk, full HP.
      c3_kell: { name: 'Kell', lv: 8, hp: 380, atk: 16, def: 8, aim: 14, dodge: 12, will: 3, gold: 0, exp: 300,
        knots: 3, weak: ['sword'],
        moves: [{ name: 'Knife Toss', power: 1, target: 'front', look: 'shot' }, { name: 'Juggle', wait: true, knot: 1 }, { name: 'Triple Toss', power: 1.3, target: 'front', look: 'shot' }] }
    },
    groups: {
      c3_g_bandit2: { foes: ['c3_bandit', 'c3_bandit'] },
      c3_g_bandit3: { foes: ['c3_bandit', 'c3_bandit', 'c3_bandit'] },
      c3_g_wick2: { foes: ['c3_wickling', 'c3_wickling'] },
      c3_g_banditwick: { foes: ['c3_bandit', 'c3_wickling'] },
      c3_g_wickconf: { foes: ['c3_wickling', 'c3_confetti'] },
      c3_g_toll: { foes: ['c3_toll', 'c3_bandit'] },
      c3_g_brutesnatch: { foes: ['c3_brute', 'c3_snatch'] },
      c3_g_snatchconf: { foes: ['c3_snatch', 'c3_confetti', 'c3_snatch'] },
      c3_g_conf2: { foes: ['c3_confetti', 'c3_confetti'] },
      c3_g_brute: { foes: ['c3_brute'] },
      c3_g_duel: { foes: ['c3_kell'], duel: true }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
