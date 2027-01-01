// Pip Star Crew data: the chapter 3 boss, Salt Wyrm (DESIGN 5.2 boss sheet: Lv 13, 3,400 HP in three parts; tuned in integrate-ch3: Head 2,400, ATK 56 / 42 / 34).
// Head 2,400 (`core`: the main body; KO ends the fight). Tail 600 hits back when struck by a plain Hit (`counter`,
// never techs). Salt Crust 400 is a shell: plain Hits do nothing (`hard: 0`), any tech or combo breaks it
// (`breakBy: 'tech'`). Brine Wave on round 6, then every 5 (all heroes 60% max HP, may Chill). Nothing stops it:
// Guard, Ward II and Mend All answer it. At 30% the Head dives for 1 round (`dive`: no part can be targeted), and
// the next round Brine Wave comes at once, then every 5 again (`phases`). Very weak to Frost (x2), weak to Gust
// (x1.5), resists Spark, so Ice Gale (Frost + Gust: every part at once) is the plan it teaches.
// Drop: Brine Staff (Lumo), Skiff Key, 800 gold. Field names are REVIEW A6 / D (ENGINE NEEDS 4).
(function (root) {
  'use strict';
  var EL = { frost: 2, gust: 1.5, spark: 0.5 };
  var T = {
    file: 'bosses/saltwyrm.js',
    foes: {
      c3_wyrmhead: { name: 'Salt Wyrm', lv: 13, hp: 2400, atk: 56, def: 14, aim: 17, dodge: 6, will: 6, part: true, core: true, boss: true,
        gold: 800, drop: ['c3_brinestaff', 'c3_skiffkey'], el: EL,
        moves: [{ name: 'Bite', power: 1, target: 'front', look: 'bite' }, { name: 'Brine Spit', el: 'frost', power: 0.8, target: 'lowest', status: 'chill', base: 40, look: 'shot' },
          { name: 'Salt Roar', power: 0.5, target: 'all', look: 'burst' }] },
      c3_wyrmtail: { name: 'Wyrm Tail', lv: 13, hp: 600, atk: 42, def: 12, aim: 15, dodge: 8, will: 5, part: true, exp: 0, gold: 0, el: EL,
        counter: { power: 0.8 },
        moves: [{ name: 'Tail Slam', power: 1.1, target: 'last' }, { name: 'Coil Up', wait: true }] },
      c3_wyrmcrust: { name: 'Salt Crust', lv: 13, hp: 400, atk: 34, def: 30, aim: 14, dodge: 0, will: 8, part: true, exp: 0, gold: 0, el: EL,
        hard: 0, breakBy: 'tech',
        moves: [{ name: 'Salt Spray', el: 'frost', power: 0.4, target: 'all', status: 'chill', base: 30, look: 'burst' }, { name: 'Harden', wait: true }] }
    },
    groups: { c3_g_wyrm: { foes: ['c3_wyrmtail', 'c3_wyrmhead', 'c3_wyrmcrust'], boss: 'c3_saltwyrm' } },
    bosses: {
      c3_saltwyrm: { name: 'Salt Wyrm', lv: 13,
        big: { name: 'Brine Wave', at: 6, every: 5, warn: 4, pct: 60, status: 'chill', base: 40, hint: 'Guard, Ward II or Mend All' },
        dive: { below: 30, rounds: 1, part: 'c3_wyrmhead', text: 'The Salt Wyrm dives under the salt!' },
        phases: [{ below: 30, big: 1, every: 5, status: 'chill' }],
        teach: 'icegale' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
