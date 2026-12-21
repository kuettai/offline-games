// Bug Path short wording (v1.135.0, design bug-path-2/stat-icons with the user's picks): every tree box, base, Place and
// combo as "number + icon + short target", and the upgrade / fork / build lines worked out from the engine's own stats
// (so a tune never leaves old text). {name} = an icon from ui/icons.js. The long text stays: the Library card, the
// button's aria-label, and a long press. Loaded after bugpath.js (adds BugPath.words); Node: bugpath.js requires it.
(function (root) {
  'use strict';
  var TREE = {
    startGold: '+10 {coin} at start', startLives: '+1 {heart}', waveGold: '+2 {reward} a wave', sell85: 'Sell for 75% {coin}',
    freePin: '1st Pin -25 {coin}', bossLife: 'Boss kill +1 {heart}', killGold: '+5% {reward} from kills', freeUp: '1st upgrade -25 {coin}',
    pinRange: '+0.1 {ring}', pinCost: '-5 {coin}', pinDouble: 'Every 8th: x2 {fist}', pinTriR: 'Triple Shot +0.2 {ring}', pinSee: 'Quick Pins {eye}', pinAir: '+25% {fist} {wing}',
    inkSplash: '+0.1 {splash}', inkCost: '-5 {coin}', inkSlow: '{snail} 10%, 0.5 s', inkHit: '+0.5 {fist}', inkAir: 'Every 8th: {fist} {wing}', inkBrittle: '{ink} {shell} +25% {fist}, 2 s',
    glueLong: '+0.25 s {hourglass}', glueMulti: '+1 {bug}', glueBoss: '{crown} full glue, stop 0.6 s', glueAcid: 'Level 2: acid 0.5/s {fist}', gluePin: 'Stuck: Pins +50% {fist}', glueRange: '+0.2 {ring}',
    lampRange: '+0.15 {ring}', lampChain: '+1 {bug} jump', lampSee: '+0.5 {eye} light', lampFar: 'See Far +0.2 {ring}', lampStun: 'Every 4th: {stun} 0.15 s', lampGlow: 'Warm Glow 25 \u2192 30% {clock}',
    stampHit: '+2 {fist}', stampCost: '-10 {coin}', stampBoss: '+20% {fist} {crown}', stampFast: '-0.2 s {clock}', stampSlow: '{snail} 15%, 0.5 s', stampQuake: 'Level 2: 0.4 {splash}',
    sprRange: '+0.2 {ring}', sprCost: '-10 {coin}', sprPush: '+0.2 {push}', sprMulti: '+1 {bug}', sprSoak: 'Pushed: {snail} 20%, 1 s', sprFast: '-0.3 s {clock}',
    slRange: '+0.3 {ring}', slCost: '-10 {coin}', slSplash: 'Pebble Burst +0.2 {splash}', slNet: 'Net +0.5 s {hourglass}', slAir: '+1 {fist} {wing}', slGround: 'Full {fist} on ground',
    ftRange: '+0.3 {ring}', ftCost: '-15 {coin}', ftGut: 'Twin Head -1 s digest', ftBig: 'Iron Jaw +20 {fist}', ftSee: '{eye}', ftSlow: 'In reach {snail} 10%',
    tackRange: '+0.2 {ring}', tackCost: '-5 {coin}', tackFast: '-0.05 s {clock}', tackAir: '{fist} {wing}', tackHit: '+25% {fist}', tackShell: '1 {fist} {shell}',
    pepLong: '+1 s {hourglass}', pepCost: '-15 {coin}', pepWide: '+0.2 {splash}', pepHot: '+0.5/s {fist}', pepSlow: 'In cloud {snail} 15%', pepFast: '-0.4 s {clock}',
    sugHp: '+10 {heart}', sugCost: '-10 {coin}', sugBoss: 'Rock Candy: {crown} chew x3 (not x4)', sugSour: 'Sour Cube 2/s {fist}', sugRefill: 'Wave end: +50% {heart}', sugSlow: 'Chewers {snail} 20%, 1 s',
    mirReach: '+0.3 catch {ring}', mirCost: '-10 {coin}', mirRange: '+0.3 bounce {ring}', mirLit: 'Lights 1.0 {eye}', mirLens: 'Lens +0.5 {ring} reach', mirChain: 'Bounce +1 {bug}',
    trapHit: '+5 {fist}', trapCost: '-10 {coin}', trapFast: 'Reset -0.5 s {clock}', trapBoss: '+50% {fist} {crown}', trapStun: 'Snapped: {stun} 0.5 s', trapWeb: 'Webs cannot stop it',
    canR: '+0.2 {ring} flame', canCost: '-10 {coin}', canHot: 'Big Flame +0.5/s {flame}', canWax: 'Wax Drip {snail} 30%', canLong: '+1 s {flame}', canLight: 'Flame {eye} 1.5',
    torRange: '+0.3 {ring}', torCost: '-15 {coin}', torBurn: 'Blowtorch {flame} 1/s, 2 s', torOil: '{ink} Oiled +2 s', torRain: '{wet} Wet: full {flame}', torHot: 'Oiled: x2.5 {flame}',
    fanPush: '+0.2 {push}', fanCost: '-10 {coin}', fanGust: 'Every 3rd: x2 {push}', fanBel: 'Bellows x1.75 {fist}', fanGround: '0.3 {push} ground bugs', fanDizzy: 'Pushed {wing} {snail} 20%, 1 s',
    snFast: '-0.5 s {clock}', snCost: '-20 {coin}', snLine: 'Pierce line +0.15', snMarkL: 'Mark +1.5 s {hourglass}', snSee: '{eye}', snHead: 'Every 4th: x2 {fist}',
    rodRange: '+0.3 {ring}', rodCost: '-20 {coin}', rodStun: 'Thunder {stun} 0.5 s', rodChain: '+1 {bug} jump', rodSee: '{eye}', rodReach: '{wet} jump 2.0 {ring}',
    barSplash: '+0.2 {splash}', barCost: '-10 {coin}', barFast: '-0.2 s {clock}', barIce: 'Cold Water {snail} 45%', barSoak: '{wet} +2 s', barRinse: '{wet} Leader: no aura',
    honLid: 'Bee Keeper +0.2 {ring}', honCost: '-15 {coin}', honHive: 'Bee Hive 50 {reward} a wave', honTrail: 'Bee Keeper 20% {coin} off', honFirst: 'New pot: +10 {reward} next wave', honSmell: 'Within 1.2: {snail} 10%',
    // v1.144.0 trees v2 rows (design bug-path-2/trees-v2)
    cBuild: '-10% {coin} builds', cUp: '-10% {coin} upgrades', cSave: '+5% {coin} kept, max 15', cWind: 'Below 5 {heart}: +3 {heart} once', cSkin: '{crown} bite -1 {heart}', cMove: '1 free move a run', cBase: '-20% {coin} bases', cAim: 'Aim on every tower', cSpot: 'Seen {eye}: 1 s for all', cPlace: 'Places +25%', cCombo: '{wet} Oiled +20% {hourglass}', cBossSlow: '{crown} {snail} 15%, 5 s', cBossGold: '{crown} kill +25 {coin}',
    pinPack: 'Pin near Pin: -10% {clock}', pinLone: 'Alone: +50% {fist}', pinDown: '{stun} 0.3 s', pinFour: '4 {bug} at once', pinLast: 'Last 3 squares: x2 {fist}',
    inkTrail: 'Blot: {ink} road 2 s', inkLong: '{ink} +2 s {hourglass}', inkSplat: 'kill: 3 {fist} {splash}', inkPass: 'kill passes the Well', inkAim: 'Every 4th: on {crown}',
    glueSky: '1 {wing} a shot, ½ glue', glueSlick: 'Glued: no hop, dash, dig', glueMelt: 'acid: no {shell}', glueSet: '3rd glue {stun} 1 s', glueLock: 'All glue on {crown}',
    lampFlash: 'Every 6th: {eye} all, 2 s', lampStatic: 'Sparked: +50% {fist} Pin, Tack', lampBeacon: 'towers in light +0.3 {ring}', lampHearth: 'Glow kill: next shot now', lampStorm: '+2 {bug} jump, ½ {eye}',
    stampKick: '0.2 {push} back', stampWind: 'Rested 3 s: x1.5 {fist}', stampAfter: '1 s later ½ {fist} {splash}', stampCrack: '{shell} gone', stampSwat: '½ {fist} {wing}',
    sprPile: 'Pushed into {bug}: {stun} 0.3 s', sprPuddle: 'Spray: puddle 2 s {snail}', sprWall: '2nd {bug} 0.3 {push}', sprSwamp: 'slowed + {ink}: {stun} 0.5 s',
    slBounce: 'Kill: bounce 1 {bug}', slTwin: '2 {wing} at once, 60% {fist}', slShrap: 'burst ½ {fist} ground', slBigNet: 'net +1 {wing}',
    ftSpit: 'Digesting: 2 {fist} a second', ftElite: 'Eats Elites (2) whole', ftHydra: 'eats 3, +1 s digest', ftLock: '{crown} {stun} 0.5 s',
    tackSpray: 'Every 3rd: {splash} 0.5', tackSplinter: 'Kill: next {bug} 2 {fist}', tackMat: '2 {bug} a shot', tackDrill: 'through 2 {bug}',
    pepDrift: 'Cloud follows {bug}', pepSneeze: 'In cloud: 0.2 {push} / 2 s', pepDust: 'cloud {wing}', pepStay: 'x2 {hourglass}, 1 cloud',
    sugCrumb: 'Eaten: {snail} 30%, 3 s', sugDecoy: '{wing} chew too',
    mirPrism: 'Bounce: 2 chains, ½ {fist}', mirSun: 'No Lamp: own spark / 3 s', mirMaze: '+1 Mirror bounce', mirLensEye: 'Lens towers {eye}',
    trapToss: 'Snap: 0.5 {push}', trapTwin: 'Snaps 2 {bug}', trapHair: 'kill: reset now', trapGrip: '{crown} hold 2 s',
    canSpark: '{flame} on sparks', canSmoke: 'No webs in the flame', canLine: 'walk in: {flame}', canCold: '{snail} +2 s after',
    torHaze: '{wing} in {ring}: {snail} 15%', torCan: 'Wave start: 1 oil square', torFocus: 'same {bug}: up to -30% {clock}', torTrail: 'Oiled drip oil 3 s',
    fanCross: 'Push: {wing} within 0.4 too', fanDrop: '3 pushes: {wing} drops 1 s', fanWall: '+1 push a {bug}', fanForge: '{flame} towers -15% {clock}',
    snUnder: '{fist} under bridges', snSteady: 'Wave start: 1st shot x2 {fist}', snSky: 'Pierce {wing}', snTwoMark: 'mark 2 {bug}',
    rodLight: 'Spark near Rod: +2 {bug} jump', rodRain: 'Bolt: {wet} 2 s', rodClap: '{stun} {splash} 0.5', rodOver: 'last {bug} x2 {fist}',
    barPuddle: 'Pour: pool 3 s {snail}', barDrum: 'Every 4th: all {bug} {wet}', barFlash: 'pour 0.2 {push}', barFreeze: 'cold 3 s: {stun} 0.5 s',
    honGuard: 'Bees: 1 {fist} a second in 1.2', honJelly: 'Empty pot: +1 {heart}',
    // v1.146.0 the Factory
    facHp: 'Soldiers +3 {heart}', facCost: '-15 {coin}', facLife: 'Mixer +4 s {hourglass}', facMini: 'Mini cube +3 {heart}', facResp: 'Back 3 s sooner', facHit: 'Soldiers 3 {fist}',
    facBrace: 'Charge: down 2 s, not out', facFour: '+1 soldier', facWide: 'Spill: 2 squares', facRush: 'Chewing {bug}: x2 {fist}'
  };
  var BASES = { cap: 'On water: any tower', cork: '+0.3 {ring}', mag: '{eye} in range', coin: '+1 {reward} a kill', heat: '+15% {clock} faster' };
  var PLACES = {
    ink: '{ink} 2 s \u00b7 Ink Pot +0.3 {splash}', water: '{snail} 30% \u00b7 {wet} 2 s', grass: 'Ground bugs hide', tunnel: 'Under: no {fist}', ring: '{flame} 0.5/s, 3 s \u00b7 pepper +1',
    top: 'Pepper, Torch -20% {clock}', shelf: '+0.5 {ring} \u00b7 +40 {coin}', swap: 'One gate a wave', win: 'Lamp, Mirror +30% {ring}', bridge: '1st pass: no {fist}',
    vent: 'Fan +0.2 {push}', wind: 'Every 10 s: {wing} \u00b10.5 {push}'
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
