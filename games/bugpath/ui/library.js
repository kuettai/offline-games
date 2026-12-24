// Bug Path Library (v1.102.0; design offline-apps-design/bug-path-2/forks section 4): Towers / Bugs / Combos / Places (v1.129.0) / Bases / Icons (v1.151.0) tabs
// grouped by world, a card a tower or bug with a looping 2 s mini animation drawn by the game's own
// drawing (window.BugPathArt from ui/main.js), numbers read from TOWERS, FORKS and BUGS so a tune
// never leaves old text. A world not open yet shows '?' tiles (BugPath.worldOpen, no new save field).
// One animation at a time (the open card); reduced motion draws one still frame. Ways in: world select,
// the pause menu, the tower sheet (that tower's card).
//
// Library part 1 of 4 (ui/library*.js, in load order): which world a bug is from, and the words read from the tables.
(function () {
  'use strict';
  var priv = window.BugPathLibParts = {};   // names shared between the Library parts (CODE-STRUCTURE.md)
  var lib = priv.st = {};   // values more than one part reads and some part changes
  priv.ability = ability; priv.aboutBox = aboutBox; priv.bTag = bTag; priv.beat = beat; priv.bugKeys = bugKeys;
  priv.changes = changes; priv.disWhy = disWhy; priv.esc = esc; priv.forks = forks; priv.goodBad = goodBad;
  priv.hitsBox = hitsBox; priv.ic = ic; priv.icLines = icLines; priv.open = open; priv.role = role;
  priv.stats4 = stats4; priv.tTag = tTag; priv.towerKeys = towerKeys; priv.towerWorld = towerWorld;
  var BP = window.BugPath, ART = window.BugPathArt;
  if (!BP || !ART) return;
  var LOOP = 2, H = 120;
  lib.el = null; lib.body = null; lib.tabsEl = null; lib.tab = 'towers'; lib.view = null; lib.direct = false; lib.back0 = null;
  lib.flat = 0;   // v1.140.2 flat colour squares (A.sq) drawn since the card opened: the e2e wants 0 on a combo card
  lib.raf = 0; lib.frames = 0; lib.cv = null; lib.g = null; lib.cw = 0; lib.dpr = 1; lib.anim = null; lib.t0 = 0;

  // Numbers on screen: the game's helper (ui/state.js: up to 2 decimals, no trailing zeros); stored values stay.
  var num = (window.BugPathUI && BugPathUI.num) || function (v) { return v; }, shown = (window.BugPathUI && BugPathUI.shown) || function (o) { return o; };
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // v1.135.0 the icon wording (design bug-path-2/stat-icons): short lines with stat icons; the full sentence stays in aria-label and a long press
  var WD = BP.words, SI = window.BugPathIcons, ABOUT = (window.BugPathData && window.BugPathData.ABOUT) || {};   // v1.151.0 a tower's 'What it does' (data/towers.js)
  function aboutBox(k) { return ABOUT[k] && BP.TOWERS[k].kind !== 'squad' ? '<div class="gb about"><div class="g wide"><b>What it does</b>' + esc(ABOUT[k]) + '</div></div>' : ''; }
  function ic(t) { return SI ? SI.render(t) : esc(String(t).replace(/\{[a-z]+\}/g, '')); }
  function icLines(t) { return t.split(' \u00b7 ').map(function (x) { return '<span class="icl">' + ic(x) + '</span>'; }).join(''); }
  var STAT_IC = { Cost: 'coin', Hit: 'fist', Range: 'ring', Every: 'clock', Slow: 'snail', Push: 'push', Wet: 'wet', Burn: 'flame', Health: 'heart', Gold: 'coin', Eats: 'bug', Lasts: 'hourglass', Pays: 'reward', 'A second': 'fist', Reset: 'clock', Digests: 'clock' };
  function save() { return (BP.ui && BP.ui.save) || BP.blankSave(); }
  function forks() { return BP.FORKS || null; }   // v1.101.0 adds FORKS; without it the fork cards stay hidden
  function plural(n) { return /s$|fish$/.test(n) ? n : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : /(ch|sh|x)$/.test(n) ? n + 'es' : n + 's'; }   // Crane Flies, Roaches

  // ---- which world each bug comes from: the first world whose waves have it (or a bug that drops it)
  var BUG_WORLD = (function () {
    var w = {};
    function mark(k, id) { if (!BP.BUGS[k] || w[k]) return; w[k] = id; (BP.BUGS[k].split || []).forEach(function (x) { mark(x, id); }); }
    BP.WORLDS.forEach(function (W) { W.stages.forEach(function (m) { (BP.MAPS[m].waves || []).forEach(function (wave) { wave.forEach(function (gr) { mark(gr[0], W.id); }); }); }); });
    Object.keys(BP.BUGS).forEach(function (k) { if (!w[k]) w[k] = 1; });
    return w;
  })();
  function towerWorld(k) { return BP.TOWER_WORLD[k] || 1; }
  function open(wid) { return BP.worldOpen(save(), wid); }
  function towerKeys() { return BP.ORDER.slice(); }
  function bugKeys() { return Object.keys(BP.BUGS); }
  function openBugs(pred) { return bugKeys().filter(function (k) { return open(BUG_WORLD[k]) && pred(BP.BUGS[k], k); }); }

  // ---- words read from the tables
  var ROLE = { squad: 'soldiers hold bugs', point: 'one bug', blast: 'splash', glue: 'slows', spark: 'chain, sees', crush: 'big hit', push: 'pushes back',
    cloud: 'cloud', mirror: 'bounces sparks', trap: 'on the road', flame: 'fire', blow: 'blows flyers back', bolt: 'a bolt, jumps to wet bugs', soak: 'wets bugs', sling: 'anti-air, splash', snipe: 'whole map, ground', sugar: 'on the road, stops', candle: 'lights shots', honey: 'gold', chomp: 'eats one bug' };
  function role(k) { var T = BP.TOWERS[k]; return (T.small && T.kind === 'point' && k !== 'pin' ? 'small, fast' : ROLE[T.kind] || ''); }
  function tTag(k) { var T = BP.TOWERS[k]; return T.road ? 'road' : T.small ? 'small' : 'big'; }
  function bTag(B) {
    return B.boss ? 'boss' : B.shell ? 'shell' : B.fly ? 'flies' : B.hide ? 'hides' : B.heal ? 'heals' : B.web ? 'webs' : B.stink ? 'stinks' : B.click ? 'clicks' : B.gnaw ? 'gnaws' : B.spray ? 'sprays' : B.dig ? 'digs' :
      B.hop ? 'jumps' : B.leaf ? 'leaf' : B.halfGlue ? 'fast, slippery' : B.sp >= 1.5 ? 'fast' : B.split ? 'splits' : 'walks';
  }
  // One upgrade's changes in words (an upgrade or a fork side; a side's own `text` wins).
  function changes(u) {
    if (u.text) return u.text;
    u = shown(u);
    var a = [];
    if (u.shots) a.push(u.shots + ' bugs at once');
    if (u.dmg != null) a.push('hit ' + u.dmg + (u.shots ? ' each' : ''));
    if (u.rate != null) a.push((u.kind === 'trap' ? 'resets in ' : 'every ') + u.rate + ' s');
    if (u.range != null) a.push('range ' + u.range);
    if (u.splash != null) a.push('splash ' + u.splash);
    if (u.chain != null) a.push('jumps to ' + u.chain);
    if (u.slow != null) a.push('slows ' + Math.round(u.slow * 100) + '%');
    if (u.multi != null) a.push(u.multi + ' bugs');
    if (u.acid) a.push('stuck bugs take ' + u.acid + ' a second');
    if (u.freeze) a.push('stops the bug ' + u.freeze + ' s');
    if (u.slowT != null) a.push('sticks ' + u.slowT + ' s');
    if (u.push != null) a.push('push ' + u.push);
    if (u.flood) a.push('soaks: ' + Math.round(u.flood * 100) + '% slower');
    if (u.cloud != null) a.push('cloud ' + u.cloud + ' wide');
    if (u.dps != null) a.push(u.dps + ' a second');
    if (u.pool) a.push('a pool ' + (u.poolT || 3) + ' s, ' + Math.round(u.pool * 100) + '% slower');
    if (u.lure) a.push('flyers in its light ' + Math.round(u.lure * 100) + '% slower');
    if (u.glow) a.push('towers in its light fire ' + Math.round(u.glow * 100) + '% faster');
    if (u.reach != null) a.push('catches sparks within ' + u.reach);
    if (u.bonus) a.push('a bounce jumps ' + u.bonus + ' more');
    if (u.focus) a.push('a bounce hits 1 bug for ' + u.focus + 'x');
    if (u.lens) a.push('towers within ' + u.lensR + ' get +' + u.lens + ' range');   // v1.133.0 the support sides
    if (u.well) a.push('inked bugs take +' + Math.round(BP.WELL * 100) + '% from every hit (at most +' + BP.WELL_MAX + ')');   // v1.155.0 a share of the hit
    if (u.keeper) a.push('towers within ' + u.keeperR + ' pay ' + Math.round(u.keeper * 100) + '% less for upgrades');
    if (u.airX) a.push('x' + u.airX + ' on flyers');
    if (u.bossX) a.push('+' + Math.round(u.bossX * 100) + '% on bosses');
    if (u.hold && u.pay == null) a.push('holds the bug ' + u.hold + ' s');   // (a Honey Pot's hold is its gold: the pay line)
    if (u.see) a.push('sees hidden');
    if (u.hp != null) a.push('health ' + u.hp);   // v1.132.2 the level 2 lines that were empty (Sugar Cube, Honey Pot)
    if (u.pay != null) a.push('pays ' + u.pay + ' a wave' + (u.hold != null ? ', ' + u.hold + ' in all' : ''));
    if (u.wet != null) a.push('wet ' + u.wet + ' s');
    if (u.pierce) a.push('through shells');
    var s = a.join(', ');
    return s ? s.charAt(0).toUpperCase() + s.slice(1) + '.' : '';
  }
  function stats4(k) {
    var T = shown(BP.TOWERS[k]), ev = ['Every', T.rate + ' s'];
    var mid = T.kind === 'glue' ? ['Slow', Math.round(T.slow * 100) + '%'] : T.kind === 'push' ? ['Push', T.push] :
      T.kind === 'cloud' ? ['A second', T.dps] : T.kind === 'blow' ? ['Push', T.push] : T.kind === 'soak' ? ['Wet', T.wet + ' s'] : T.kind === 'mirror' ? ['Catch', T.reach] : ['Hit', T.dmg];
    if (T.kind === 'mirror') ev = ['Own shot', 'none'];
    if (T.kind === 'trap') ev = ['Reset', T.rate + ' s'];
    // v1.132.2 the towers with no hit of their own showed 'Hit 0' and 'Every 0 s'
    if (T.kind === 'chomp') { mid = ['Eats', T.eat]; ev = ['Digests', T.rate + ' s']; }
    if (T.kind === 'sugar') { mid = ['Health', T.hp]; ev = ['Chewed', T.chew + '/s']; }
    if (T.kind === 'candle') { mid = ['Burn', T.burn + '/s']; ev = ['Lasts', T.burnT + ' s']; }
    if (T.kind === 'honey') { mid = ['Pays', T.pay]; ev = ['Holds', T.hold]; }
    if (T.kind === 'squad') { mid = ['Soldiers', T.men + ' \u00d7 ' + T.manHp]; ev = ['Back in', T.respawn + ' s']; }   // v1.146.0 the Factory
    return [['Cost', T.cost], mid, T.road ? ['Square', 'road'] : T.range >= 50 ? ['Range', 'map'] : ['Range', T.range], ev];
  }
  function names(ks) { return ks.slice(0, 3).map(function (k) { return plural(BP.BUGS[k].name); }).join(', '); }
  function reason(pred, why) { var ks = openBugs(pred); return ks.length ? names(ks) + ' (' + why + ')' : ''; }
  function goodBad(k) {
    var T = BP.TOWERS[k], good = [], bad = [], nb = function (B) { return !B.boss; };
    if (T.kind === 'mirror') return [['Lamp sparks: each bounce is a fresh chain'], ['Nothing on its own: it needs a Lamp near']];
    if (T.kind === 'point') good.push(reason(function (B) { return nb(B) && B.hp <= 3 && !B.shell && !B.hide; }, T.air ? 'hits flyers' : 'quick shots'));
    if (T.splash || T.chain) good.push(reason(function (B, x) { return nb(B) && (B.split || x === 'ant' || x === 'mite'); }, T.chain ? 'jumps bug to bug' : 'hits a group'));
    if (T.kind === 'spark') good.push(reason(function (B) { return nb(B) && (B.hide || B.fly); }, 'sees hidden, hits flyers'));
    if (T.kind === 'blast') good.push(reason(function (B) { return B.heal; }, 'inked: no healing'));   // v1.147.1
    if (T.kind === 'blast' || T.kind === 'crush') good.push(reason(function (B) { return B.shell; }, 'cracks shells'));
    if (T.kind === 'crush') good.push(reason(function (B) { return B.boss; }, 'one big hit'));
    if (T.kind === 'glue') good.push(reason(function (B) { return B.boss; }, 'Glue Mark: +' + Math.round(BP.GLUE_MARK * 100) + '% from every hit while glued'));   // v1.139.0
    if (T.kind === 'glue') good.push(reason(function (B) { return nb(B) && B.sp >= 1.2; }, 'slows them'));
    if (T.kind === 'push') good.push(reason(function (B) { return nb(B) && !B.fly && B.sp <= 0.8; }, 'pushes slow walkers back'));
    if (T.kind === 'cloud') good.push(reason(function (B) { return B.heal; }, 'no healing in the cloud'));
    if (T.kind === 'flame') { good.push(reason(function (B) { return B.shell || B.curl; }, 'fire gets past shells')); good.push(reason(function (B) { return nb(B) && !B.fly; }, 'x2 on oil')); }
    if (T.kind === 'bolt') { good.push(reason(function (B) { return B.boss; }, 'one big bolt')); good.push(reason(function (B) { return nb(B) && !B.noWet; }, 'x2 and jumps when wet')); }
    if (T.kind === 'soak') good.push(reason(function (B) { return B.landWet; }, 'a wet one lands'));
    if (T.kind === 'snipe') { good.push(reason(function (B) { return B.boss; }, 'a hit from anywhere, flyers too')); good.push(reason(function (B) { return B.shell && !B.boss; }, 'shells do not stop it')); }
    if (T.kind === 'sling') good.push(reason(function (B) { return nb(B) && B.fly; }, 'flyers first, and flyers near'));
    if (T.kind === 'blow') good.push(reason(function (B) { return nb(B) && B.fly; }, 'blows them back'));
    if (T.kind === 'trap') good.push(reason(function (B) { return nb(B) && !B.fly && B.hp >= 5; }, 'snaps for ' + num(T.dmg)));
    // v1.132.2 the 4 newer towers had empty Good vs / Bad vs boxes
    if (T.kind === 'chomp') { good.push(reason(function (B) { return nb(B) && !B.fly && B.hp >= 5; }, 'eaten whole, no split')); good.push('Elites and Leaders: a bite of ' + num(T.bite)); }
    if (T.kind === 'sugar') good.push(reason(function (B) { return nb(B) && !B.fly && B.sp >= 1.2; }, 'they stop to chew'));
    if (T.kind === 'candle') good.push('Pin, Tack and Ink shots through its flame: the bug burns ' + num(T.burn) + ' a second');
    if (T.kind === 'honey') {   // v1.158.1 (rain-marks) it only pays back its cost: the gain is selling it after
      good.push('Paid 0/' + num(T.hold) + ' \u00b7 Profit +' + num(T.hold - T.cost) + ' in ' + Math.ceil(T.hold / T.pay) + ' waves (Full Pot: ' + num(T.ups[0].hold) + ' for ' + num(T.cost + T.ups[0].cost) + ')');
      good.push('Sell it once it has paid out: you keep half its cost (' + BP.sellValue({ k: 'honey', spent: T.cost }) + ')');
    }
    if (T.kind === 'squad') {   // v1.146.0 the Factory (design bug-path-2/factory section 4)
      good.push(reason(function (B) { return nb(B) && !B.fly && B.sp >= 1.5; }, 'a held bug stops'));
      good.push(reason(function (B) { return B.heal; }, 'a held bug heals no one'));
      bad.push(reason(function (B) { return B.dig || B.hop; }, 'go under or jump over'));
      bad.push(reason(function (B) { return B.charge; }, 'a charge tramples'));
    }
    if (T.kind === 'chomp') bad.push(reason(function (B) { return B.boss; }, 'bosses: no bite (Iron Jaw bites)'));
    if (T.kind === 'sugar') bad.push(reason(function (B) { return B.boss; }, 'chew x' + num(T.bossChew)));
    if (T.kind === 'candle') bad.push('No shot of its own; shells stop the shot');
    if (T.kind === 'honey') bad.push('No attack at all; one a map');
    if (T.kind === 'point') bad.push(reason(function (B) { return B.shell; }, 'shells block it'));
    if (!T.air) bad.push(reason(function (B) { return nb(B) && B.fly; }, 'cannot hit flyers'));
    if (T.kind === 'bolt' || T.kind === 'soak') bad.push(reason(function (B) { return B.noWet; }, 'never wet'));
    if (T.kind === 'snipe') bad.push(reason(function (B, x) { return nb(B) && (x === 'ant' || x === 'mite' || x === 'moth' || B.split); }, 'one bug every ' + num(T.rate) + ' s'));   // v1.145.1 flyers too, its own rate
    if (T.kind === 'sling') bad.push(reason(function (B) { return nb(B) && !B.fly && B.hp >= 4; }, 'ground bugs take 1'));
    if (T.kind === 'blow') bad.push(reason(function (B) { return nb(B) && !B.fly; }, 'ground bugs: no push'));
    if (T.kind === 'flame') bad.push(reason(function (B) { return nb(B) && B.hide; }, 'cannot see hidden'));
    if (T.kind === 'glue' || T.kind === 'push') bad.push(reason(function (B) { return B.boss; }, 'bosses feel half'));
    if (T.kind === 'spark') bad.push(reason(function (B) { return B.big && !B.fly; }, 'half on big ground bugs'));   // v1.147.1 full on big flyers
    if (T.kind === 'crush') bad.push(reason(function (B) { return nb(B) && B.sp >= 1.5; }, 'slow to hit again'));
    return [good.filter(Boolean).slice(0, 2), bad.filter(Boolean).slice(0, 2)];
  }
  function ability(k) {
    var B = BP.BUGS[k];
    if (ART.tips[k]) return ART.tips[k];
    if (B.split) return 'Splits into ' + B.split.length + ' ' + plural(BP.BUGS[B.split[0]].name) + '.';
    return 'No tricks: they come in long lines.';
  }
  // 'Beat it with': towers (and fork sides) from the rules, only those you own, 4 at most.
  // v1.149.0 trouble bugs: their answers are the kit-aid ones, each with its reason (BP.DIS_AID); the Candle's Smoke box
  // (a tree box, so not a kit-aid answer) is shown last for webs.
  var DIS_KEY = { web: 'web', stink: 'stink', click: 'click', gnaw: 'gnaw', spray: 'spray' };
  function disOf(B) { for (var x in DIS_KEY) if (B[x]) return DIS_KEY[x]; return null; }
  function disWhy(k, t) { var d = disOf(BP.BUGS[k]), A = BP.DIS_AID && d ? BP.DIS_AID[d] : null; if (!A) return ''; return A[t] || (d === 'web' && t === 'candle' ? 'Smoke box: towers in its flame cannot be webbed' : ''); }
  var DIS_RULE = {
    web: function (B) { return 'Every ' + num(B.web) + ' s it webs the nearest ' + (B.webs > 1 ? B.webs + ' towers' : 'tower') + ' within ' + num(B.webR) + '. ' + (B.webs > 1 ? 'They stop ' : 'That tower stops ') + num(BP.WEB_T) + ' s. A webbed Lamp, Mirror, Candle or Honey Pot stops helping too.'; },
    stink: function (B) { return 'Every ' + num(B.stink) + ' s it puffs a cloud where it stands, ' + num(B.stinkR) + ' wide, for ' + num(B.stinkT) + ' s. Towers in it have ' + Math.round(B.stinkX * 100) + '% less range. Clouds never add up. A Wet one cannot puff.'; },
    click: function (B) { return 'When a tower hits it and it lives, it clicks: that tower waits ' + num(B.clickT) + ' s. Once every ' + num(B.click) + ' s.'; },
    gnaw: function (B) { return 'Every ' + num(B.gnaw) + ' s it gnaws the nearest tower within ' + num(B.gnawR) + ': it works one level lower for ' + num(B.gnawT) + ' s, then its level and pick come back. A level 1 tower loses nothing.'; },
    spray: function (B) { return 'When it dies it sprays: the ' + B.sprays + ' nearest towers within ' + num(B.sprayR) + ' stop ' + num(B.sprayT) + ' s. Wet or eaten whole: no spray.'; }
  };
  var DIS_ELITE = { web: '', stink: function (E) { return 'cloud ' + num(E.stinkR) + ' wide'; }, click: function (E) { return 'a jam of ' + num(E.clickT) + ' s'; }, gnaw: function (E) { return 'a gnaw of ' + num(E.gnawT) + ' s'; }, spray: function (E) { return 'spray ' + num(E.sprayR) + ' wide'; } };
  function hitsBox(k) {
    var B = BP.BUGS[k], d = disOf(B); if (!d) return '';
    var stop = d === 'web' || d === 'click' || d === 'spray', E = BP.ELITE_DIS || {}, el = !B.boss && DIS_ELITE[d] && open(6) ? ' Elites and Leaders: ' + DIS_ELITE[d](E) + '.' : '';
    return '<div class="gb hits" data-hits="' + d + '"><div class="g wide"><b>Hits your towers</b>' + esc(DIS_RULE[d](B)) + esc(el) +
      '<small>' + esc(stop ? 'One tower at a time. A freed tower is safe ' + num(BP.GRACE) + ' s. A third of your towers at most.' : 'It weakens a tower; it never stops one.') + '</small></div></div>';
  }
  function beat(k) {
    var B = BP.BUGS[k], out = [], F = forks();
    var dk = !B.boss && disOf(B);
    if (dk && BP.DIS_AID) { var dl = Object.keys(BP.DIS_AID[dk]).concat(dk === 'web' ? ['candle'] : []); return dl.filter(function (x) { return open(towerWorld(x)); }).slice(0, 4); }
    function add(x) { if (out.indexOf(x) < 0) out.push(x); }
    function side(test) { if (F) Object.keys(F).forEach(function (t) { ['a', 'b'].forEach(function (sd) { if (F[t][sd] && test(F[t][sd])) add(t + ':' + sd); }); }); }
    if (B.shell || B.curl) { add('torch'); add('stamp'); add('ink'); side(function (u) { return u.pierce; }); }
    if (B.landWet) add('barrel');
    if (B.noWet) add('torch');
    if (B.fly) { add('rod'); add('sling'); add('lamp'); add('pin'); add('fan'); side(function (u) { return u.lure || u.airX; }); }
    if (B.hide) { add('lamp'); }
    if (B.heal) { add('pepper'); add('ink'); add('stamp'); }
    if (B.boss) add('sniper');   // v1.145.1 flyers too
    if (B.boss) { add('stamp'); side(function (u) { return u.bossX; }); add('ink'); }
    if (B.dig) { add('ink'); add('lamp'); }
    if (B.leaf || B.hop) { add('pin'); add('tack'); add('lamp'); }
    if (B.halfGlue) { add('pin'); add('tack'); add('lamp'); }
    else if (B.sp >= 1.5) { add('glue'); add('pin'); }
    if (B.split && !B.boss) { add('ink'); add('lamp'); side(function (u) { return u.shots; }); }
    add('pin'); add('ink');
    return out.filter(function (x) { return open(towerWorld(x.split(':')[0])) && !(B.big && !B.fly && x === 'lamp'); }).slice(0, 4);   // Lamps do half to big ground bugs
  }


  priv.ABOUT = ABOUT; priv.ART = ART; priv.BP = BP; priv.BUG_WORLD = BUG_WORLD; priv.H = H; priv.LOOP = LOOP;
  priv.SI = SI; priv.STAT_IC = STAT_IC; priv.WD = WD; priv.num = num;
})();
