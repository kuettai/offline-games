// Bug Path short wording (v1.135.0, design bug-path-2/stat-icons with the user's picks): every tree box, base, Place and
// combo as "number + icon + short target", and the upgrade / fork / build lines worked out from the engine's own stats
// (so a tune never leaves old text). {name} = an icon from ui/icons.js. The long text stays: the Library card, the
// button's aria-label, and a long press. Loaded after bugpath.js (adds BugPath.words); Node: bugpath.js requires it.
(function (root) {
  'use strict';
  var TREE = {
    startGold: '+80 {coin} at start', startLives: '+3 {heart} at start', waveGold: 'Each wave held: +8 {reward}', sell85: 'Towers sell for 75%',
    freePin: 'First Pin costs 40 less', bossLife: 'Boss kill: +2 {heart}', killGold: 'Kills pay +10% {reward}', freeUp: 'First upgrade costs 30 less',
    pinRange: '+0.1 {ring}', pinCost: '-5 {coin}', pinDouble: 'Every 8th shot hits x2', pinTriR: 'Triple Shot +0.2 {ring}', pinSee: 'Quick Pins see hidden {bug}', pinAir: 'Hits {wing} 25% harder',
    inkSplash: '+0.1 {splash}', inkCost: '-5 {coin}', inkSlow: 'Blots slow 10% for 0.5 s', inkHit: '+0.5 {fist}', inkAir: 'Every 8th blot hits {wing}', inkBrittle: 'Inked {shell} take +25% {fist}, 2 s',
    glueLong: 'Sticks 0.25 s longer', glueMulti: 'Glues +1 {bug}', glueBoss: '{crown} stops the full 0.6 s', glueAcid: 'Level 2 adds acid 0.5/s {fist}', gluePin: 'Stuck bugs take Pins +50%', glueRange: '+0.2 {ring}',
    lampRange: '+0.15 {ring}', lampChain: 'Sparks jump +1 {bug}', lampSee: 'Light to see +0.5', lampFar: 'See Far light +0.2', lampStun: 'Every 4th spark: {stun} 0.15 s', lampGlow: 'Warm Glow: 30% faster, not 25%',
    stampHit: '+2 {fist}', stampCost: '-10 {coin}', stampBoss: 'Hits {crown} 20% harder', stampFast: '-0.2 s {clock}', stampSlow: 'Slows 15% for 0.5 s', stampQuake: 'Level 2: a small Quake 0.4',
    sprRange: '+0.2 {ring}', sprCost: '-10 {coin}', sprPush: 'Pushes 0.2 further', sprMulti: 'Sprays +1 {bug}', sprSoak: 'Pushed bugs slow 20%, 1 s', sprFast: '-0.3 s {clock}',
    slRange: '+0.3 {ring}', slCost: '-10 {coin}', slSplash: 'Pebble Burst +0.2 {splash}', slNet: 'Nets hold 0.5 s longer', slAir: '+1 {fist} on {wing}', slGround: 'Full hit on ground {bug}',
    ftRange: '+0.3 {ring}', ftCost: '-15 {coin}', ftGut: 'Twin Head digests 1 s faster', ftBig: 'Iron Jaw bites +20', ftSee: 'Sees hidden {bug}', ftSlow: 'In reach: 10% slower',
    tackRange: '+0.2 {ring}', tackCost: '-5 {coin}', tackFast: '-0.05 s {clock}', tackAir: 'Tacks hit {wing}', tackHit: 'Hits 25% harder', tackShell: 'Hits {shell} for 1',
    pepLong: 'Cloud lasts 1 s more', pepCost: '-15 {coin}', pepWide: 'Cloud +0.2 {splash}', pepHot: 'Cloud hurts +0.5/s', pepSlow: 'In the cloud: 15% slower', pepFast: '-0.4 s {clock}',
    sugHp: '+10 {heart}', sugCost: '-10 {coin}', sugBoss: 'Rock Candy: {crown} chews x3', sugSour: 'Sour Cube hurts 2/s', sugRefill: 'Wave end: refills half', sugSlow: 'Chewers 20% slower for 1 s',
    mirReach: 'Catches sparks 0.3 further', mirCost: '-10 {coin}', mirRange: 'Bounces 0.3 further', mirLit: 'Lights its square (1.0)', mirLens: 'Lens reaches 0.5 further', mirChain: 'Bounces jump +1 {bug}',
    trapHit: '+5 {fist}', trapCost: '-10 {coin}', trapFast: 'Resets 0.5 s faster', trapBoss: 'Hits {crown} 50% harder', trapStun: 'Snapped: {stun} 0.5 s', trapWeb: 'Webs cannot stop it',
    canR: 'Flame +0.2 {ring}', canCost: '-10 {coin}', canHot: 'Big Flame burns +0.5/s', canWax: 'Wax Drip slows 30%', canLong: 'Burn lasts 1 s more', canLight: 'Flame shows hidden (1.5)',
    torRange: '+0.3 {ring}', torCost: '-15 {coin}', torBurn: 'Blowtorch burns 1/s for 2 s', torOil: 'Oiled lasts 2 s longer', torRain: '{wet} Wet bugs take full fire', torHot: 'Fire on Oiled: x2.5',
    fanPush: 'Pushes 0.2 further', fanCost: '-10 {coin}', fanGust: 'Every 3rd blow pushes x2', fanBel: 'Bellows x1.75 {fist}, not x1.5', fanGround: 'Pushes ground {bug} 0.3', fanDizzy: 'Pushed {wing}: 20% slower, 1 s',
    snFast: '-0.5 s {clock}', snCost: '-20 {coin}', snLine: 'Pierce line 0.15 wider', snMarkL: 'Mark lasts 1.5 s more', snSee: 'Sees hidden {bug}', snHead: 'Every 4th shot hits x2',
    rodRange: '+0.3 {ring}', rodCost: '-20 {coin}', rodStun: 'Thunder Rod: {stun} 0.5 s', rodChain: 'Bolts jump +1 {bug}', rodSee: 'Sees hidden {bug}', rodReach: 'Jumps to {wet} Wet reach 2.0',
    barSplash: '+0.2 {splash}', barCost: '-10 {coin}', barFast: '-0.2 s {clock}', barIce: 'Cold Water slows 45%', barSoak: '{wet} Wet lasts 2 s longer', barRinse: 'A {wet} Leader loses its aura',
    honLid: 'Bee Keeper reach +0.2', honCost: '-15 {coin}', honHive: 'Bee Hive pays 50 a wave', honTrail: 'Bee Keeper: upgrades 20% off', honFirst: 'New pot pays 10 next wave', honSmell: 'Pots slow bugs near 10%',
    // v1.144.0 trees v2 rows (design bug-path-2/trees-v2)
    cBuild: 'Towers cost 10% less', cUp: 'Upgrades cost 10% less', cSave: 'Wave held: +5% of your {coin}, max 15', cWind: 'Below 5 {heart}: +3 {heart} once', cSkin: 'A {crown} bites 1 less {heart}', cMove: 'Move 1 tower free, once a run', cBase: 'Bases cost 20% less', cAim: 'Every tower can aim (First, Strong, Elite)', cSpot: 'One tower sees a hidden bug: all see it 1 s', cPlace: 'Window, shelf, vent, ink: +25%', cCombo: '{wet} Wet and Oiled last +20%', cBossSlow: '{crown} 15% slower for 5 s', cBossGold: '{crown} kill: +25 {coin}',
    pinPack: 'Near a Pin: fires 10% faster', pinLone: 'Alone: hits 50% harder', pinDown: 'Big Needle hit: {stun} 0.3 s', pinFour: 'Triple Shot fires 4 pins', pinLast: 'Last 3 squares: hits x2',
    inkTrail: 'Blots leave {ink} on the road 2 s', inkLong: '{ink} lasts 2 s longer', inkSplat: 'Kill splashes 3 {fist}', inkPass: 'Kill passes its Ink Well on', inkAim: 'Every 4th blot hits the {crown}',
    glueSky: 'Glues 1 {wing} a shot, half', glueSlick: 'Glued bugs cannot hop, dash, dig', glueMelt: 'Acid takes the {shell} off', glueSet: '3rd glue stops it 1 s', glueLock: 'All glue goes on the {crown}',
    lampFlash: 'Every 6th: lights its range 2 s', lampStatic: 'Sparked: Pin, Tack hit +50%', lampBeacon: 'Towers in its light: +0.3 {ring}', lampHearth: 'Glow kill: next shot at once', lampStorm: 'Level 3: +2 jumps, half light',
    stampKick: 'Knocks the {bug} back 0.2', stampWind: 'Rested 3 s: hits x1.5', stampAfter: 'Quake hits again 1 s later, half', stampCrack: 'Big Boot breaks {shell} for good', stampSwat: 'Hits {wing} for half',
    sprPile: 'Pushed into a {bug}: both {stun} 0.3 s', sprPuddle: 'Spray leaves a puddle 2 s', sprWall: 'Jet pushes the {bug} behind 0.3', sprSwamp: 'Slowed + Inked: {stun} 0.5 s',
    slBounce: 'Kill: bounces to 1 more {bug}', slTwin: 'Shoots 2 {wing}, 60% each', slShrap: 'Burst hits ground {bug}, half', slBigNet: 'Net catches +1 {wing}',
    ftSpit: 'Digesting: spits 2 {fist}/s', ftElite: 'Eats level 2 Elites whole', ftHydra: 'Eats 3, digests 1 s longer', ftLock: 'Bite stops a {crown} 0.5 s',
    tackSpray: 'Every 3rd hits all within 0.5', tackSplinter: 'Kill leaves a splinter: 2 {fist}', tackMat: 'Tack Strip hits 2 {bug}', tackDrill: 'Steel Point hits the {bug} behind',
    pepDrift: 'Cloud drifts with the {bug}', pepSneeze: 'In the cloud: sneeze back 0.2', pepDust: 'Big Shake cloud reaches {wing}', pepStay: 'Ghost cloud lasts x2, 1 at a time',
    sugCrumb: 'Crumbs: 30% slower for 3 s', sugDecoy: '{wing} stop to chew too',
    mirPrism: 'Bounce splits in 2, half {fist}', mirSun: 'No Lamp: sparks itself every 3 s', mirMaze: 'Bounces off 1 more Mirror', mirLensEye: 'Lens towers see hidden {bug}',
    trapToss: 'Snap throws the {bug} back 0.5', trapTwin: 'Snaps 2 {bug}', trapHair: 'Kill: resets at once', trapGrip: 'Holds a {crown} 2 s',
    canSpark: 'Sparks through it catch fire', canSmoke: 'Flame hides towers from webs', canLine: 'Burns ground {bug} walking in', canCold: 'Slow stays 2 s after the burn',
    torHaze: '{wing} in range: 15% slower', torCan: 'Wave start: pours 1 oil square', torWhite: 'Red {bug}: full fire', torFocus: 'Same {bug}: up to 30% faster', torTrail: 'Oiled bugs drip oil 3 s',
    fanCross: 'Pushed {wing} push {wing} near', fanDrop: '3 pushes: {wing} drops 1 s', fanWall: 'Pushes each {bug} 1 more time', fanForge: 'Fire towers in it: 15% faster',
    snUnder: 'Hits under bridges, tunnels', snSteady: '1st shot of a wave: x2', snSky: 'Pierce hits {wing} x1.5', snTwoMark: 'Marker marks 2 {bug}',
    rodLight: 'Lamp spark near it: +2 jumps', rodRain: 'Bolt makes 1st {bug} {wet} 2 s', rodDry: 'Not {wet}: bolt x1.5', rodClap: 'Stun hits all within 0.5', rodOver: 'Last {bug} of a chain: x2',
    barPuddle: 'Pour leaves a pool 3 s', barDrum: 'Every 4th: wets all in range', barFlash: 'Pours push back 0.2', barFreeze: '3 s in cold: {stun} 0.5 s',
    honGuard: 'Bees sting 1/s within 1.2', honJelly: 'Empty pot: +1 {heart}',
    // v1.146.0 the Factory
    facHp: 'Soldiers +3 {heart}', facCost: '-15 {coin}', facLife: 'Spills last 4 s more', facMini: 'Mini cubes take +3 bites', facResp: 'Soldiers back 3 s sooner', facHit: 'Soldiers hit 3',
    facBrace: 'Charge: down 2 s, not out', facFour: '+1 soldier', facWide: 'Spills cover 2 squares', facRush: 'Soldiers x2 on chewing {bug}'
  };
  var BASES = { cap: 'On water: any tower', cork: '+0.3 {ring}', mag: '{eye} in range', coin: '+1 {reward} a kill', heat: '+15% {clock} faster' };
  var PLACES = {
    ink: '{ink} 2 s \u00b7 Ink Pot +0.3 {splash}', water: '{snail} 30% \u00b7 {wet} 2 s', grass: 'Ground bugs hide', tunnel: 'Under: no {fist}', ring: '{flame} 0.5/s, 3 s \u00b7 pepper +1',
    top: 'Pepper, Torch -20% {clock}', shelf: '+0.5 {ring} \u00b7 +40 {coin}', swap: 'One gate a wave', win: 'Lamp, Mirror +30% {ring}', bridge: '1st pass: no {fist}',
    vent: 'Fan +0.2 {push}', wind: 'Every 10 s: {wing} \u00b10.5 {push}', rain: '{wet} 3 s \u00b7 x2 sparks'
  };
  var COMBOS = {
    oilFire: '{ink} Oiled: x2 {flame}', wetSpark: '{wet} Wet: x2 sparks', wetFire: '{wet} Wet: x\u00bd {flame}', inkStamp: '{ink} {shell}: x1.5 Stamp', gluePep: 'Stuck in pepper: +1/s {fist}',
    inkLamp: '{ink}: spark jumps 1.6', downTrap: 'Downed {wing}: digest x\u00bd', sugarTack: 'Chewing: x1.5 {fist} Pin, Tack', burnGlow: '{flame} Burning: {eye}', oilFan: '{ink} Oiled: {push} 0.5',
    wetDrop: '{wet} {wing} + pebble: drops 1 s', rainAura: '{wet} boss: \u00bd aura ring'
  };
  // an upgrade or fork side: what changes against the level before, from the engine's stats
  function r2(v) { return Math.round(v * 100) / 100; }
  function sg(v) { return (v > 0 ? '+' : '') + r2(v); }
  function upLine(BP, k, lvl, fork) {
    var a = BP.stats({ k: k, lvl: lvl - 1, mods: {} }), b = BP.stats({ k: k, lvl: lvl, fork: fork, mods: {} }), out = [];
    function d(f) { return (b[f] || 0) - (a[f] || 0); }
    if (d('dmg')) out.push(sg(d('dmg')) + ' {fist}');
    if (b.shots && d('shots')) out.push(b.shots + ' {bug} at once');
    if (d('range') && b.range < 50) out.push(sg(d('range')) + ' {ring}');
    if (d('rate') && a.rate) out.push('every ' + r2(b.rate) + ' s {clock}');
    if (d('splash')) out.push(sg(d('splash')) + ' {splash}');
    ['multi', 'chain', 'jumps', 'eat'].forEach(function (f) { if (d(f) && !(f === 'multi' && b.flood)) out.push(sg(d(f)) + ' {bug}'); });
    if (d('slow')) out.push('{snail} ' + Math.round(b.slow * 100) + '%');
    if (d('push') && !b.bellows && !b.flood) out.push(sg(d('push')) + ' {push}');
    if (d('hp')) out.push(sg(d('hp')) + ' {heart}');
    if (d('pay')) out.push(b.pay + ' {reward} a wave');
    if (d('hold') && k === 'honey') out.push('holds ' + b.hold + ' {coin}');
    if (d('cloud')) out.push(sg(d('cloud')) + ' {splash}');
    if (d('dps')) out.push(sg(d('dps')) + '/s {fist}');
    if (d('burn')) out.push(sg(d('burn')) + '/s {flame}');
    if (d('wet')) out.push(sg(d('wet')) + ' s {wet}');
    if (d('reach')) out.push(sg(d('reach')) + ' catch {ring}');
    if (b.see && !a.see) out.push('{eye}');
    if (b.airX && !a.airX) out.push('x' + b.airX + ' {fist} {wing}');
    if (b.bossX && !a.bossX) out.push('+' + Math.round(b.bossX * 100) + '% {fist} {crown}');
    if (b.acid && !a.acid) out.push('stuck: ' + b.acid + '/s {fist}');
    if (b.freeze && !a.freeze) out.push('{stun} ' + b.freeze + ' s');
    if (b.stun && !a.stun) out.push('{stun} ' + b.stun + ' s');
    if (b.glow) out.push('towers near -' + Math.round(b.glow * 100) + '% {clock}');
    if (b.far && !a.far) out.push('sees far');
    if (b.pool) out.push('pool {snail} ' + Math.round(b.pool * 100) + '%, ' + b.poolT + ' s');
    if (b.flood) out.push('no push \u00b7 {snail} ' + Math.round(b.flood * 100) + '%, ' + b.multi + ' {bug}');
    if (b.bonus && !a.bonus) out.push('bounce +' + b.bonus + ' {bug}');
    if (b.focus) out.push('bounce: 1 {bug} x' + b.focus + ' {fist}');
    if (b.well) out.push('{ink} bugs: +' + Math.round((BP.WELL || 1) * 100) + '% {fist} a hit (max ' + (BP.WELL_MAX || 4) + '), 2 s');   // v1.133.0 the support sides
    if (b.lens) out.push('towers within ' + b.lensR + ': +' + b.lens + ' {ring}');
    if (b.keeper) out.push('towers within ' + b.keeperR + ': upgrades -' + Math.round(b.keeper * 100) + '% {coin}');
    if (b.hold && k === 'trap') out.push('holds {stun} ' + b.hold + ' s');
    if (b.drip) out.push('oils {ink}');
    if (b.bellows) out.push('no push \u00b7 Torches near x' + b.bellowsX + ' {fist}');
    if (b.cold) out.push('{wet} bugs {snail} ' + Math.round(b.cold * 100) + '%');
    if (b.sour) out.push(b.sour + '/s {fist} to chewers');
    if (b.wax) out.push('burning {snail} ' + Math.round(b.wax * 100) + '%');
    if (b.trail) out.push('trail {snail} ' + Math.round(b.trail * 100) + '%');
    if (b.big) out.push('eats {crown} bites ' + b.bite);
    else if (d('bite')) out.push('bite +' + d('bite') + ' {fist}');
    if (b.line) out.push('a line: all on it');
    if (b.markS) out.push('mark +' + Math.round(b.markX * 100) + '% {fist}, ' + b.markS + ' s');
    if (b.net) out.push('{wing} net ' + b.net + ' s');
    if (b.pierce) out.push('through {shell}');
    if (b.any) out.push('to any {bug}, wet or not');
    if (d('men')) out.push(sg(d('men')) + ' soldier');   // v1.146.0 the Factory
    if (d('manHp')) out.push(sg(d('manHp')) + ' {heart} each');
    if (b.mix) out.push('every ' + b.drop + ' s: a mix, ' + b.life + ' s');
    if (b.mini) out.push('every ' + b.drop + ' s: a cube, ' + b.mini + ' {heart}');
    if (b.lure) out.push('{wing} {snail} ' + Math.round(b.lure * 100) + '%');
    return out.join(' \u00b7 ') || '(same)';
  }
  // a tower's level 1 numbers (the build ring caption): cost, hit, range, rate, and what it can and cannot hit
  function towerLine(BP, k) {
    var T = BP.TOWERS[k], H = BP.HITS[k], o = [T.cost + ' {coin}'];
    if (T.dmg) o.push(T.dmg + ' {fist}');
    if (T.dps) o.push(T.dps + '/s {fist}');
    if (T.slow) o.push('{snail} ' + Math.round(T.slow * 100) + '%');
    if (T.push) o.push(T.push + ' {push}');
    if (T.range >= 50) o.push('whole map'); else if (T.range && !T.road) o.push(T.range + ' {ring}');
    if (T.rate) o.push('every ' + T.rate + ' s {clock}');
    if (T.splash) o.push(T.splash + ' {splash}');
    if (T.men) o.push(T.men + ' soldiers, ' + T.manHp + ' {heart}');   // v1.146.0 the Factory
    if (T.chain || T.multi) o.push((T.chain || T.multi) + ' {bug}');
    if (H) { if (H.fly >= 1) o.push('{wing}'); if (H.shell === 0) o.push('no {shell}'); if (H.hide >= 1 && T.see) o.push('{eye}'); }
    return o.join(' \u00b7 ');
  }
  var BP = root.BugPath, API = { TREE: TREE, BASES: BASES, PLACES: PLACES, COMBOS: COMBOS, upLine: function (k, lvl, side) { return upLine(BP, k, lvl, side); }, towerLine: function (k) { return towerLine(BP, k); } };
  BP.words = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
