// Bug Path data: the bugs (BUGS). sp = tiles a second, bite = lives lost if it gets out, split = what it breaks into.
// To add a bug: an entry here (and its rule flag in bugpath.js step() if it does something new), its look in
// ui/board.js drawBug, a chip tip (TIPS) in ui/screens.js, then put it in waves in data/worlds.js.
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};

  // Bugs. sp = tiles a second. bite = lives lost if it gets out. split = what it breaks into.
  var BUGS = DATA.BUGS = {
    ant:    { name: 'Ant', hp: 2, sp: 1.0, gold: 2, bite: 1 },
    mite:   { name: 'Mite', hp: 1, sp: 1.9, gold: 2, bite: 1 },
    beetle: { name: 'Beetle', hp: 5, sp: 0.8, gold: 5, bite: 2, shell: 1 },
    moth:   { name: 'Moth', hp: 3, sp: 1.3, gold: 3, bite: 1, fly: 1 },
    shade:  { name: 'Shade', hp: 3, sp: 1.2, gold: 3, bite: 1, hide: 1 },
    roach:  { name: 'Roach', hp: 5, sp: 0.9, gold: 3, bite: 2, split: ['ant', 'ant'] },
    grub:   { name: 'Grub', hp: 8, sp: 0.7, gold: 4, bite: 3, split: ['roach'] },
    nurse:  { name: 'Nurse Ant', hp: 6, sp: 0.8, gold: 5, bite: 2, heal: 1.5 },
    snail:  { name: 'Snail', hp: 26, sp: 0.55, gold: 8, bite: 4, split: ['beetle'] },
    queen:  { name: 'Queen Ant', hp: 50, sp: 0.45, gold: 25, bite: 10, boss: 1, split: ['ant', 'ant', 'ant', 'ant', 'ant', 'ant'] },
    stag:   { name: 'Stag Beetle', hp: 95, sp: 0.4, gold: 40, bite: 15, boss: 1, shell: 1, split: ['beetle', 'beetle', 'beetle'] },
    mother: { name: 'Moth Mother', hp: 130, sp: 0.5, gold: 50, bite: 15, boss: 1, fly: 1, split: ['moth', 'moth', 'moth', 'moth'] },
    hive:   { name: 'Hive Queen', hp: 400, sp: 0.33, gold: 0, bite: 20, boss: 1, heal: 3, split: ['snail', 'snail', 'nurse', 'nurse'] },
    // World 2. hop: every `hop` s it jumps HOP_D tiles on and out of any glue. leaf: its first `leaf` hits do nothing.
    // dig: every `dig` s it goes under for DIG_T s (nothing can hit it), then pops up DIG_D tiles on (v1.115.4: never inside the last DIG_END 4 tiles).
    hopper: { name: 'Hopper', hp: 4, sp: 0.9, gold: 4, bite: 1, hop: 5 },
    leaf:   { name: 'Leafcutter', hp: 5, sp: 0.85, gold: 4, bite: 1, leaf: 2 },
    mole:   { name: 'Mole Cricket', hp: 170, sp: 0.4, gold: 50, bite: 15, boss: 1, dig: 8, split: ['hopper', 'hopper'] },
    // World 3. small: takes a short cut lane where the map has one. halfGlue: feels half the glue.
    // Weevil: digs under for digFor s every `dig` s and comes up where it is (digJump 0).
    silver: { name: 'Silverfish', hp: 3, sp: 1.7, gold: 3, bite: 1, small: 1, halfGlue: 1 },
    weevil: { name: 'Weevil', hp: 7, sp: 0.7, gold: 5, bite: 2, dig: 6, digFor: 2, digJump: 0 },
    king:   { name: 'Roach King', hp: 220, sp: 0.4, gold: 60, bite: 15, boss: 1, split: ['silver', 'silver', 'silver', 'silver'] },
    // World 4. web: every `web` s it webs the `webs` nearest towers within `webR` (they stop for WEB_T s).
    spider: { name: 'Spider', hp: 6, sp: 0.8, gold: 5, bite: 1, web: 6, webs: 1, webR: 2.5 },
    wasp:   { name: 'Wasp', hp: 4, sp: 1.6, gold: 4, bite: 2, fly: 1 },
    // World 5 The Garage. curl: at half health it curls up once for `curl` s: a shell, and it walks x`curlSp`.
    // dash: when hit it jumps `dash` on (once every `dashCd` s). charge: every `charge` s it runs x`chargeSp` for
    // `chargeT` s, and no slow holds it then.
    pill:   { name: 'Pill Bug', hp: 7, sp: 0.75, gold: 5, bite: 2, curl: 3, curlSp: 1.6 },
    hfly:   { name: 'Horsefly', hp: 5, sp: 1.2, gold: 4, bite: 1, fly: 1, dash: 1, dashCd: 3 },
    rhino:  { name: 'Rhino Beetle', hp: 220, sp: 0.38, gold: 80, bite: 20, boss: 1, shell: 1, charge: 8, chargeT: 1.5, chargeSp: 2.5, split: ['pill', 'pill'] },
    // World 6 The Roof. noWet: never Wet; rainSp: x that speed on a wet square. landWet: while Wet it walks on the
    // ground (ground towers hit it). call: every `call` s `calls` Wasps come out where it is (`callMax` in all).
    strider: { name: 'Strider', hp: 6, sp: 0.95, gold: 4, bite: 1, noWet: 1, rainSp: 1.5 },
    crane:  { name: 'Crane Fly', hp: 14, sp: 0.6, gold: 6, bite: 3, fly: 1, landWet: 1 },
    hornet: { name: 'Hornet Queen', hp: 340, sp: 0.42, gold: 90, bite: 20, boss: 1, fly: 1, call: 8, calls: 2, callMax: 8, split: ['wasp', 'wasp', 'wasp'] },
    smother: { name: 'Spider Mother', hp: 260, sp: 0.38, gold: 70, bite: 20, boss: 1, web: 6, webs: 2, webR: 3, split: ['spider', 'spider', 'spider'] },
    // v1.149.0 trouble bugs (design bug-path-2/disruptors, the picks): one a world, they hit your towers (bugpath.js
    // step(), hit(), stopTower). stink: every `stink` s (first at half) a cloud where it stands, `stinkR` wide, `stinkT` s:
    // towers in it have `stinkX` less range (no puff while Wet; clouds never add up; a Sprinkler's spray clears them).
    // click: a tower hit that does not kill it jams that tower `clickT` s (once every `click` s). gnaw: every `gnaw` s
    // (first at half) the nearest tower within `gnawR` works one level lower for `gnawT` s. spray: when it dies (not Wet,
    // not eaten) the `sprays` nearest towers within `sprayR` stop `sprayT` s. ELITE_DIS: an Elite's or Leader's numbers.
    stink:  { name: 'Stink Bug', hp: 5, sp: 0.8, gold: 4, bite: 1, stink: 6, stinkR: 1.8, stinkT: 5, stinkX: 0.4 },
    click:  { name: 'Click Beetle', hp: 6.5, sp: 0.85, gold: 5, bite: 2, click: 4, clickT: 1.2 },
    termite: { name: 'Termite', hp: 8, sp: 0.7, gold: 5, bite: 2, gnaw: 5, gnawR: 1.5, gnawT: 4 },
    bomb:   { name: 'Bombardier Beetle', hp: 9, sp: 0.8, gold: 6, bite: 2, spray: 1, sprays: 2, sprayR: 1.2, sprayT: 2 }
  };
  DATA.ELITE_DIS = { stinkR: 2.2, clickT: 2, gnawT: 6, sprayR: 1.5 };
  // v1.149.0 the world each trouble bug belongs to (its own waves); from there on, RIDE_N of it walk with every boss.
  DATA.DIS_WORLD = { stink: 2, click: 3, spider: 4, termite: 5, bomb: 6 };
  DATA.RIDE_N = 2;
  // v1.130.0 boss auras (design bug-path-2/boss-combos sections 2b-2d with the user's answers). AURAS[k]: r = radius
  // (tiles); the rule lives in bugpath.js step() / hit(). A boss's aura is BUGS[k].aura, an Elder's `elderAura` when it
  // has one (else the same aura, harder: see ELDER). Bosses buff bosses; one of each kind on a bug; numbers do not grow
  // with Swarm marks. ground: ground bugs only; fly: flyers only.
  DATA.AURAS = {
    march: { name: 'March', r: 1.5, sp: 0.2, text: 'Bugs near her walk 20% faster.' },
    shield: { name: 'Shield Wall', r: 1.5, text: 'Bugs near him get 1 shield: their next hit does nothing. Once only.', elderText: 'The shield comes back every 3 s while they stay near.', back: 3 },
    flyMarch: { name: 'Flyer March', r: 1.5, sp: 0.2, fly: 1, text: 'Flyers near her fly 20% faster.' },
    dust: { name: 'Dust', r: 1.25, text: 'Bugs near her are hidden.' },
    jelly: { name: 'Royal Jelly', r: 1.5, text: 'She heals bugs near her 3 a second.' },
    dig: { name: 'Dig Crew', r: 1.5, n: 4, ground: 1, text: 'When she digs (every 8 s), up to 4 ground bugs near her dig too and come up 2 squares on with her.' },
    feast: { name: 'Feast', r: 2, x: 0.04, cd: 2, text: 'When a bug dies near him, he heals 4% of his health. Once every 2 s at most.', elderText: 'Once a second at most.', elderCd: 1 },
    silk: { name: 'Silk Link', r: 1.5, x: 0.3, text: '30% of each hit on her goes to the nearest bug near her.' },
    stampede: { name: 'Stampede', r: 1.5, x: 1.5, ground: 1, text: 'When he charges, ground bugs near him charge too (x1.5, no slow holds them).' },
    war: { name: 'War Cry', r: 1.75, text: 'Bugs that were near her bite 1 more if they get out.' }
  };
  BUGS.queen.aura = 'march'; BUGS.stag.aura = 'shield'; BUGS.mother.aura = 'flyMarch'; BUGS.mother.elderAura = 'dust';
  BUGS.hive.aura = 'jelly'; BUGS.hive.healR = 1.5; BUGS.mole.aura = 'dig'; BUGS.king.aura = 'feast'; BUGS.smother.aura = 'silk';
  BUGS.rhino.aura = 'stampede'; BUGS.hornet.aura = 'war';
  // Elders (v1.130.0, boss-combos ANSWERS 2-4): same health, speed and gold, a harder aura. ELDER_FROM: the world they
  // start in; ELDER_BOSS5: from this world on, the stage 5 boss map has them too. ELDER_RAIN: the Roof halves a Wet boss's ring.
  DATA.ELDER = { stag: 1, mother: 1, king: 1 }; DATA.ELDER_FROM = 4; DATA.ELDER_BOSS5 = 3; DATA.RAIN_AURA = 0.5;
  // Small bugs take a short cut (the Garden and Desk maps have none, so nothing changes there).
  ['ant', 'mite', 'moth'].forEach(function (k) { BUGS[k].small = 1; });
  // Big bugs (v1.102.3): Lamp sparks do half to them (LAMP_BIG in bugpath.js). Beetle, Snail, Grub and every boss.
  ['beetle', 'snail', 'grub', 'pill', 'crane'].forEach(function (k) { BUGS[k].big = 1; });   // v1.105.0: + Pill Bug; v1.106.0: + Crane Fly
  Object.keys(BUGS).forEach(function (k) { if (BUGS[k].boss) BUGS[k].big = 1; });
})(typeof window !== 'undefined' ? window : globalThis);
