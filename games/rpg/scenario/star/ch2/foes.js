// Pip Star Crew chapter 2 data: Wind Road foes (Lv 4-8), the job boss and their fixed groups. Owner: foes job.
// moves: a fixed pattern, one a round in order. target: front | lowest | last | all. fast: pin after the Nth hero.
// el: 1.5 weak, 0.5 resist. EXP comes from the level (EXP-CURVE.md) unless `exp` is set. drop: fixed, every time.
// look: the move's animation (CONTRACT.md 5).
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/foes.js',
    foes: {
      hopper: { name: 'Sand Hopper', lv: 4, hp: 40, atk: 11, def: 5, aim: 11, dodge: 10, will: 1, gold: 8, drop: ['grit'],
        el: { frost: 1.5 },
        moves: [{ name: 'Hop Kick', power: 1, target: 'front' }, { name: 'Sand Kick', power: 1, target: 'lowest', look: 'bite' }] },
      gustmoth: { name: 'Gust Moth', lv: 5, hp: 38, atk: 12, def: 3, aim: 13, dodge: 13, will: 2, fast: 1, gold: 9, drop: ['wingdust'],
        el: { frost: 1.5 },
        moves: [{ name: 'Flutter', power: 1, target: 'front' }, { name: 'Grit Wind', el: 'gust', power: 0.5, target: 'all', status: 'daze', base: 30, look: 'burst' }] },
      scorp: { name: 'Glass Scorp', lv: 6, hp: 62, atk: 14, def: 10, aim: 12, dodge: 8, will: 2, gold: 12, drop: ['scorpglass'],
        el: { snap: 1.5 },
        moves: [{ name: 'Pinch', power: 1, target: 'front' }, { name: 'Sting', power: 1, target: 'lowest', status: 'burn', base: 35, look: 'bite' }] },
      wisp: { name: 'Dust Wisp', lv: 6, hp: 44, atk: 13, def: 4, aim: 14, dodge: 15, will: 3, gold: 11, drop: ['wingdust'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Swirl', el: 'gust', power: 0.8, target: 'lowest', status: 'daze', base: 35, look: 'burst' }, { name: 'Puff', el: 'gust', power: 0.6, target: 'all', look: 'burst' }] },
      kitehawk: { name: 'Sand Kite', lv: 7, hp: 58, atk: 16, def: 6, aim: 15, dodge: 14, will: 2, fast: 2, gold: 14, drop: ['kitefeather'],
        moves: [{ name: 'Dive', power: 1.2, target: 'last' }, { name: 'Peck', power: 1, target: 'front', look: 'bite' }] },
      grub: { name: 'Rock Grub', lv: 7, hp: 96, atk: 15, def: 16, aim: 11, dodge: 4, will: 3, gold: 15, drop: ['grubshell'],
        el: { snap: 1.5 },
        moves: [{ name: 'Roll', power: 1.1, target: 'front' }, { name: 'Curl Up', wait: true }] },
      cavemoth: { name: 'Cave Moth', lv: 8, hp: 64, atk: 17, def: 6, aim: 16, dodge: 15, will: 3, fast: 1, gold: 16, drop: ['wingdust'],
        el: { frost: 1.5 },
        moves: [{ name: 'Flutter', power: 1, target: 'front' }, { name: 'Sleep Dust', power: 0.6, target: 'lowest', status: 'daze', base: 40, look: 'burst' }] },
      mothguard: { name: 'Moth Guard', lv: 8, hp: 190, atk: 19, def: 12, aim: 15, dodge: 8, will: 4, gold: 50, exp: 1000, elite: true,
        drop: ['cookgel', 'scorpglass'], el: { frost: 1.5 },
        moves: [{ name: 'Wing Slam', el: 'gust', power: 0.7, target: 'all', look: 'burst' }, { name: 'Bash', power: 1.3, target: 'lowest' }, { name: 'Fan Wings', wait: true }] },
      burrower: { name: 'Dune Burrower', lv: 9, hp: 340, atk: 21, def: 14, aim: 15, dodge: 6, will: 5, gold: 80, exp: 700, elite: true,
        drop: ['grubshell', 'cookgel'], el: { frost: 1.5 },
        moves: [{ name: 'Burrow', wait: true }, { name: 'Erupt', power: 0.9, target: 'all', look: 'burst' }, { name: 'Bite', power: 1.4, target: 'lowest', look: 'bite' }] }
    },
    groups: {
      g2_hop3: { foes: ['hopper', 'hopper', 'hopper'] },
      g2_mothhop: { foes: ['gustmoth', 'hopper', 'gustmoth'] },
      g2_scorp2: { foes: ['scorp', 'scorp'] },
      g2_kitejob: { foes: ['gustmoth', 'gustmoth', 'gustmoth'] },
      g2_wisp2scorp: { foes: ['wisp', 'scorp', 'wisp'] },
      g2_burrower: { foes: ['burrower'] },
      g2_kite2: { foes: ['kitehawk', 'kitehawk'] },
      g2_mothguard: { foes: ['mothguard', 'gustmoth'] },
      g2_cavehop: { foes: ['gustmoth', 'hopper', 'hopper'] },
      g2_scorpwisp: { foes: ['scorp', 'wisp'] },
      g2_grubmoth: { foes: ['grub', 'cavemoth'] },
      g2_cave3: { foes: ['cavemoth', 'cavemoth', 'wisp'] },
      g2_grubscorp: { foes: ['grub', 'scorp', 'cavemoth'] },
      g2_kitecave: { foes: ['kitehawk', 'cavemoth', 'kitehawk'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
