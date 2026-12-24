// Bug Path Library (v1.102.0; design offline-apps-design/bug-path-2/forks section 4): Towers / Bugs / Combos / Places (v1.129.0) / Bases / Icons (v1.151.0) tabs
// grouped by world, a card a tower or bug with a looping 2 s mini animation drawn by the game's own
// drawing (window.BugPathArt from ui/main.js), numbers read from TOWERS, FORKS and BUGS so a tune
// never leaves old text. A world not open yet shows '?' tiles (BugPath.worldOpen, no new save field).
// One animation at a time (the open card); reduced motion draws one still frame. Ways in: world select,
// the pause menu, the tower sheet (that tower's card).
(function () {
  'use strict';
  var BP = window.BugPath, ART = window.BugPathArt;
  if (!BP || !ART) return;
  var LOOP = 2, H = 120;
  var el = null, body = null, tabsEl = null, tab = 'towers', view = null, direct = false, back0 = null;
  var flat = 0;   // v1.140.2 flat colour squares (A.sq) drawn since the card opened: the e2e wants 0 on a combo card
  var raf = 0, frames = 0, cv = null, g = null, cw = 0, dpr = 1, anim = null, t0 = 0;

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

  // ---- the page
  function build() {
    el = document.createElement('div');
    el.id = 'lib'; el.className = 'bp-lib'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'lib-h');
    el.innerHTML = '<div class="lib-in"><div class="lib-bar"><button class="btn" id="lib-back" type="button">Back</button><h2 id="lib-h">Library</h2><span></span></div>' +
      '<div class="lib-tabs" role="group" aria-label="Library tabs"></div><div class="lib-body" id="lib-body"></div></div>';
    document.body.appendChild(el);
    body = el.querySelector('.lib-body'); tabsEl = el.querySelector('.lib-tabs');
    el.querySelector('#lib-back').onclick = goBack;
  }
  function tabs() {
    var tk = towerKeys(), bk = bugKeys();
    var nt = tk.filter(function (k) { return open(towerWorld(k)); }).length, nb = bk.filter(function (k) { return open(BUG_WORLD[k]); }).length;
    var ck = comboKeys(), nc = ck.filter(comboOpen).length, np = PLACES.filter(function (p) { return placeOpen(p.id); }).length;
    var nba = BP.BASE_ORDER.filter(baseOpen).length, ni = SI ? Object.keys(SI.I).length : 0;
    // v1.135.0 a fifth tab (Bases); the names are shorter ('Towers 20', not 'Towers 20/20') so 5 fit at 320 px. The aria-label keeps 'of 20'.
    tabsEl.innerHTML = [['towers', 'Towers', nt, tk.length], ['bugs', 'Bugs', nb, bk.length], ['combos', 'Combos', nc, ck.length], ['places', 'Places', np, PLACES.length], ['bases', 'Bases', nba, BP.BASE_ORDER.length]].concat(SI ? [['icons', 'Icons', ni, ni]] : []).map(function (x) {
      return '<button class="btn ltab" type="button" data-tab="' + x[0] + '" aria-pressed="' + (tab === x[0]) + '" aria-label="' + x[1] + (x[0] === 'icons' ? ', ' + x[2] : ', ' + x[2] + ' of ' + x[3] + ' seen') + '">' + x[1] + ' <small>' + x[2] + '</small></button>';
    }).join('');
    tabsEl.querySelectorAll('.ltab').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; direct = false; list(); }; });
  }
  function iconCanvas(c, kind, k) {
    var gg = c.getContext('2d'); gg.setTransform(2, 0, 0, 2, 0, 0); gg.clearRect(0, 0, 30, 30);
    if (kind === 'tower') { ART.icon(gg, k, 15, 15, 28, 0); return; }
    if (kind === 'base') { if (ART.base) ART.base(gg, k, 15, 15, 28); return; }
    if (kind === 'place') { placeIcon(gg, k); return; }
    if (kind === 'combo') { comboIcon(gg, k); return; }
    var B = BP.BUGS[k], z = B.boss ? 20 : 34, st = scene(2, 15 / z);
    if (B.hide) st.towers = [{ k: 'lamp', c: 15 / z - 0.5, r: 15 / z - 0.5, lvl: 0 }];
    ART.scene(gg, z, 0, st, function (A) { A.bug(bugObj(k, 15 / z, 15 / z)); });
  }
  function tile(kind, k) {
    var nm = kind === 'tower' ? BP.TOWERS[k].name : BP.BUGS[k].name;
    var sub = kind === 'tower' ? BP.TOWERS[k].cost + ' · ' + role(k) : BP.BUGS[k].hp + ' · ' + bTag(BP.BUGS[k]);
    return '<button class="btn ti" type="button" data-kind="' + kind + '" data-k="' + k + '" aria-label="' + esc(nm + ', ' + sub) + '"><canvas width="60" height="60" data-icon="' + kind + ':' + k + '"></canvas><span><b>' + esc(nm) + '</b><small>' + (kind === 'tower' ? ic(BP.TOWERS[k].cost + ' {coin} \u00b7 ' + role(k)) : esc(sub)) + '</small></span></button>';
  }
  function lockTile(W) {
    var note = window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name;   // '10 Desk stars to open · 6/10'
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(W.name) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(W.name) + '</b><small>' + esc(note) + '</small></span></div>';
  }
  // ---- combos (v1.104.0, design worlds-5-6 section 1): a card a combo; one that needs a world not open
  // (or not built yet) is a '?' tile
  function comboKeys() { return (BP.COMBOS || []).map(function (c) { return c.id; }); }
  function comboOf(id) { return (BP.COMBOS || []).filter(function (c) { return c.id === id; })[0]; }
  function comboOpen(id) { var c = comboOf(id); return c.world <= BP.WORLDS.length && open(c.world); }
  var COMBO_W = ['', 'The Desk', 'The Garden', 'The Kitchen', 'The Attic', 'The Garage', 'The Roof'];
  function markOf(c) { return c.mk ? c.mk : c.pep ? '+' + c.pep : c.x === 0.5 ? 'x\u00bd' : 'x' + c.x; }
  // v1.140.2 a combo's tile: the board's own art (its square, the bug with its status, the tower) on a road floor, no text chip
  var COMBO_ICON = {
    oilFire: { pl: 'oil', b: 'ant', o: { oilT: 2 }, tw: 'torch' }, wetSpark: { b: 'ant', o: { wetT: 2 }, tw: 'lamp' },
    wetFire: { b: 'ant', o: { wetT: 2 }, tw: 'torch' }, inkStamp: { b: 'beetle', o: { inkT: 2 }, tw: 'stamp' },
    gluePep: { cloud: 1, b: 'ant', o: { slowT: 1.5 }, tw: 'pepper' }, inkLamp: { pl: 'ink', b: 'ant', o: { inkT: 2 }, tw: 'lamp' },
    downTrap: { b: 'moth', o: { netT: 1 }, tw: 'flytrap' }, sugarTack: { b: 'ant', tw: 'tack', tw2: 'sugar' },
    burnGlow: { b: 'shade', o: { burnT: 2, burnF: 1.5, burnC: 1 }, tw: 'candle' }, oilFan: { pl: 'oil', b: 'ant', o: { oilT: 2 }, tw: 'fan' },
    wetDrop: { b: 'moth', o: { wetT: 2, landT: 1 }, tw: 'sling' }, rainAura: { pl: 'rain', b: 'queen', o: { wetT: 2 }, aura: 'march', tw: 'barrel' }
  };
  function comboIcon(gg, id) {
    var q = COMBO_ICON[id] || { b: 'ant' }, B = BP.BUGS[q.b], z = B.boss ? 20 : 34, st = scene(2, 17 / z);
    gg.fillStyle = '#e2d6bd'; gg.fillRect(1, 1, 28, 28); gg.strokeStyle = ART.colors().line; gg.lineWidth = 1; gg.strokeRect(1.5, 1.5, 27, 27);
    if (q.pl === 'rain') ART.place(gg, 'rain', 2, 2, 13, { w: 2, h: 2 }); else if (q.pl) ART.place(gg, q.pl, 7, 7, 20, { rm: 1, c: 1 });
    if (q.cloud) ART.cloud(gg, 17, 17, 14, 1, 0, 1);
    if (q.aura) ART.aura(gg, q.aura, 17, 17, BP.AURAS[q.aura].r * BP.COMBO.rainAura * z, 0, 3);
    ART.scene(gg, z, 0, st, function (A) { A.bug(bugObj(q.b, 17 / z, 17 / z, Object.assign({}, q.o || {}))); });
    if (q.tw2) ART.icon(gg, q.tw2, 24, 23, 10, 0);
    ART.icon(gg, q.tw, 8, 8, 13, 0);
  }
  function comboTile(c) {
    return '<button class="btn ti cti" type="button" data-kind="combo" data-k="' + c.id + '" data-mark="' + esc(markOf(c)) + '" aria-label="' + esc(c.name + ', ' + markOf(c) + '. ' + c.text) + '"><canvas width="60" height="60" data-icon="combo:' + c.id + '"></canvas><span><b>' + esc(c.name) + '</b><small>' + (WD && WD.COMBOS[c.id] ? ic(WD.COMBOS[c.id]) : esc(c.text.split('. ')[0].replace(/\.$/, ''))) + '</small></span></button>';   // v1.135.0 the short line
  }
  function comboLock(c) {
    var W = BP.WORLDS[c.world - 1], note = W ? (window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name) : 'Coming soon';
    var nm = W ? W.name : COMBO_W[c.world];
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(c.name) + ', ' + esc(nm) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(c.name) + '</b><small>' + esc(nm + ' · ' + note) + '</small></span></div>';
  }
  function comboList() {
    body.innerHTML = '<p class="forkh">A status on a bug changes some hits. One rule each. A combo opens with its world.</p><div class="tl">' +
      (BP.COMBOS || []).filter(function (c) { return comboOpen(c.id); }).map(comboTile).concat((BP.COMBOS || []).filter(function (c) { return !comboOpen(c.id); }).map(comboLock)).join('') + '</div>';
    wire();
  }
  // ---- v1.129.0 Places (env-effects, routes v2): a card a special square or road part, numbers read from the engine.
  // `on(m)` = a stage has it; the place's world = the first such stage's. A world not open: a '?' tile.
  var PLACES = window.BugPathData.PLACES;   // v1.148.0 data/places.js: one source for the Library, the first-time card, the tip bubble and the ring
  // v1.140.1 a place's tile: the board's own square (ART.place) on its floor: road for a road place, paper for a build square
  function placeIcon(gg, id) {
    var pl = placeOf(id), o = { rm: 1, c: 1 };
    gg.fillStyle = pl.road ? '#e2d6bd' : '#f3f1ea'; gg.fillRect(1, 1, 28, 28); gg.strokeStyle = ART.colors().line; gg.lineWidth = 1; gg.strokeRect(1.5, 1.5, 27, 27);
    if (id === 'swap') { ART.place(gg, 'gate', -1, 5, 20, { txt: 'A' }); ART.place(gg, 'gate', 11, 5, 20, { txt: 'B', shut: 1 }); return; }
    if (id === 'tunnel') { ART.place(gg, 'hole', 3, 4, 26, { col: '#2f8f4e', n: 1, into: 1 }); return; }
    if (id === 'bridge') { ART.place(gg, 'bridge', 3, 3, 24, { vert: 1 }); return; }
    if (id === 'wind') { ART.place(gg, 'wind', 2, 2, 26, o); return; }
    ART.place(gg, id, 2, 2, 26, o);
    if (id === 'grass') ART.place(gg, 'grass', 2, 2, 26, { rm: 1, c: 1, front: 1 });
  }
  function placeStages(p) { return BP.MAP_IDS.filter(function (m) { var v = p.on(BP.MAPS[m]); return Array.isArray(v) ? v.length > 0 : !!v; }); }
  function placeWorld(p) { var st = placeStages(p); return st.length ? BP.worldOf(st[0]).id : 1; }
  function placeOf(id) { return PLACES.filter(function (p) { return p.id === id; })[0]; }
  function placeOpen(id) { return open(placeWorld(placeOf(id))); }
  function placeTile(p) {
    var W = BP.WORLDS[placeWorld(p) - 1];
    return '<button class="btn ti cti" type="button" data-kind="place" data-k="' + p.id + '" aria-label="' + esc(p.name + ', ' + W.name) + '"><canvas width="60" height="60" data-icon="place:' + p.id + '"></canvas><span><b>' + esc(p.name) + '</b><small>' + (WD && WD.PLACES[p.id] ? ic(WD.PLACES[p.id]) : esc(W.name)) + '</small></span></button>';   // v1.135.0 the short line (the world in aria-label)
  }
  function placeLock(p) {
    var W = BP.WORLDS[placeWorld(p) - 1], note = window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name;
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(p.name) + ', ' + esc(W.name) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(p.name) + '</b><small>' + esc(W.name + ' \u00b7 ' + note) + '</small></span></div>';
  }
  function placeList() {
    body.innerHTML = '<p class="forkh">Some squares and roads have their own rule. The build ring says it too.</p><div class="tl">' +
      PLACES.filter(function (p) { return placeOpen(p.id); }).map(placeTile).concat(PLACES.filter(function (p) { return !placeOpen(p.id); }).map(placeLock)).join('') + '</div>';
    wire();
  }
  // a place's card: the rule (numbers from the engine), its open stages (number in the world + name), its towers
  function placeCard(k) {
    var pl = placeOf(k), pst = placeStages(pl).filter(function (m) { return open(BP.worldOf(m).id); });
    var tws = pl.tw.filter(function (t) { return open(towerWorld(t)); });
    return '<h3 class="lh">' + esc(pl.name) + ' <small>\u00b7 ' + esc(BP.WORLDS[placeWorld(pl) - 1].name) + ' \u00b7 ' + (pl.road ? 'road' : 'build square') + '</small></h3>' + animBox() +
      '<p class="ptl">' + esc(pl.tip()) + '</p><div class="gb"><div class="g wide"><b>The rule</b>' + esc(pl.text()) + '</div></div>' +
      '<p class="forkh">Stages</p><div class="vsrow">' + pst.map(function (m) { return '<span class="vsc"><b>' + (BP.worldOf(m).stages.indexOf(m) + 1) + '</b> ' + esc(BP.MAPS[m].name) + '</span>'; }).join('') + '</div>' +
      (tws.length ? '<p class="forkh">Towers</p><div class="tl">' + tws.map(function (t) {
        return '<button class="btn ti" type="button" data-kind="tower" data-k="' + t + '" aria-label="' + esc(BP.TOWERS[t].name) + '"><canvas width="60" height="60" data-icon="tower:' + t + '"></canvas><span><b>' + esc(BP.TOWERS[t].name) + '</b><small>' + esc(role(t)) + '</small></span></button>';
      }).join('') + '</div>' : '');
  }
  // ---- v1.135.0 Bases (design bug-path-2/stat-icons section 3): a tile a base, a card with a 2 s loop; a world not open: a '?' tile
  var BASE_SQ = { cap: 'Water squares (Garden puddles, the Roof gutter)', cork: 'Any free land square', mag: 'Any free land square', coin: 'Any free land square', heat: 'Any free land square' };
  function baseOpen(k) { return open(BP.BASES[k].world); }
  function baseTile(k) {
    var B = BP.BASES[k], W = BP.WORLDS[B.world - 1];
    return '<button class="btn ti cti" type="button" data-kind="base" data-k="' + k + '" aria-label="' + esc(B.name + ', ' + B.cost + ' gold. ' + B.text) + '"><canvas width="60" height="60" data-icon="base:' + k + '"></canvas><span><b>' + esc(B.name) + '</b><small>' + (WD ? ic(WD.BASES[k]) : esc(W.name)) + '</small></span></button>';
  }
  function baseLock(k) {
    var B = BP.BASES[k], W = BP.WORLDS[B.world - 1], note = window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name;
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(B.name) + ', ' + esc(W.name) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(B.name) + '</b><small>' + esc(W.name + ' \u00b7 ' + note) + '</small></span></div>';
  }
  function baseList() {
    var ks = BP.BASE_ORDER;
    body.innerHTML = '<p class="forkh">A base goes on a square first, then a tower on top. Selling the tower keeps it.</p><div class="tl">' +
      ks.filter(baseOpen).map(baseTile).concat(ks.filter(function (k) { return !baseOpen(k); }).map(baseLock)).join('') + '</div>';
    wire();
  }
  function baseCard(k) {
    var B = BP.BASES[k];
    return '<h3 class="lh">' + esc(B.name) + ' <small>\u00b7 ' + esc(BP.WORLDS[B.world - 1].name) + ' \u00b7 ' + ic(B.cost + ' {coin}') + '</small></h3>' + animBox() +
      (WD ? '<p class="forkh">' + ic(WD.BASES[k]) + '</p>' : '') +
      '<div class="gb"><div class="g wide"><b>The rule</b>' + esc(B.text) + ' Squares: ' + esc(BASE_SQ[k] || 'Any free land square') + '. A special square (stove top, shelf, vent, window) takes no base.</div></div>';
  }
  // the loops: a Pin on the base, an Ant (a Shade for the Magnifier) on the road; numbers from BASES and TOWERS
  function baseAnim(k) {
    var R = ROAD, B = BP.BASES[k], P = BP.TOWERS.pin;
    function on(A, x) { A.base(k, x, 0.9); A.tower('pin', x, 0.9); }
    if (k === 'cap') return { still: 1.0, f: function (A, t) {
      var x = 2.6 + t * 1.2; A.place('water', 1.3, 0.9); on(A, 1.3);
      [0.3, 1.0].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: 2.6 + (s0 + 0.28) * 1.2, y: R, from: [1.3, 0.9], text: '-' + P.dmg }); });
      A.bug('ant', x, { hp: t < 0.58 ? 2 : t < 1.28 ? 1 : 0 }); A.label(3.2, 0.5, 'on water', '#2463b0');
    } };
    if (k === 'cork') return { still: 1.0, f: function (A, t) {
      A.ring(1.3, 0.9, P.range, '#4a4a47', 1, 0.7); A.ring(1.3, 0.9, P.range + B.range, '#8a5a00', 0, 0.9); on(A, 1.3);
      var x = 4.6 + t * 0.6; A.fx('shot', 0.8, 0.28, { x: 4.6 + 1.08 * 0.6, y: R, from: [1.3, 0.9], text: '-' + P.dmg });
      A.bug('ant', x, {}); A.label(5.4, 0.5, '+' + B.range + ' range', '#8a5a00');
    } };
    if (k === 'mag') return { still: 1.2, f: function (A, t) {
      var x = 1.6 + t * 1.4; on(A, 4.2);
      [0.6, 1.2].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: 1.6 + (s0 + 0.28) * 1.4, y: R, from: [4.2, 0.9], text: '-' + P.dmg }); });
      A.bug('shade', x, { hp: t < 0.88 ? 3 : t < 1.48 ? 2 : 1, max: 3 }); if (t > 0.6) A.label(x, R - 0.85, 'seen', '#5a3d8a');
    } };
    if (k === 'coin') return { still: 1.4, f: function (A, t) {
      var x = 2.6 + Math.min(t, 1.18) * 1.0; on(A, 1.3);
      [0.2, 0.9].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: 2.6 + (s0 + 0.28), y: R, from: [1.3, 0.9], text: '-' + P.dmg }); });
      if (t < 1.18) A.bug('ant', x, { hp: t < 0.48 ? 2 : 1 }); else { A.fx('pop', 1.18, 0.4, { x: x, y: R }); A.label(x, R - 0.8, '+' + BP.BUGS.ant.gold + ' kill', '#2f7a3a'); A.label(x + 1.6, R - 0.8, '+' + B.gold + ' dish', '#8a5a00'); }
    } };
    if (k === 'heat') return { still: 1.0, f: function (A, t) {
      var r0 = P.rate, r1 = Math.round(P.rate / (1 + B.fast) * 100) / 100, x = 2.8 + t * 0.4;
      on(A, 1.3);
      for (var s = 0.1; s < LOOP; s += r1) A.fx('shot', s, 0.22, { x: x + 0.1, y: R, from: [1.3, 0.9], text: '' });
      A.bug('roach', x, {}); A.label(5.6, 0.5, 'every ' + r1 + ' s, not ' + r0, '#8a3a00');
    } };
    return null;
  }
  // v1.130.0 the 7 new combos' loops (design bug-path-2/boss-combos 1a); numbers from COMBO, STATUS and TOWERS
  function comboAnim2(id) {
    var R = ROAD, k = Z / U, CO = BP.COMBO;
    if (id === 'inkLamp') return { still: 1.1, f: function (A, t) {
      var x0 = 2.3 + t * 0.3, xs = [x0, x0 + CO.inkLamp * k, x0 + 2 * CO.inkLamp * k];
      A.tower('ink', 1.0, 0.9); A.tower('lamp', 8.2, 0.9);
      A.fx('splash', 0.2, 0.8, { x: xs[1], y: R, r: Z * 0.9, from: [1.0, 0.9], seed: 4 });
      A.fx('chain', 0.95, 0.5, { pts: [[8.2, 0.9], [xs[2], R], [xs[1], R], [xs[0], R]] });
      if (t > 0.95) { A.label((xs[0] + xs[1]) / 2, R - 0.75, String(CO.inkLamp), '#1b2a6b'); A.label((xs[1] + xs[2]) / 2, R - 0.75, String(CO.inkLamp), '#1b2a6b'); }
      xs.forEach(function (x) { A.bug('ant', x, { inkT: t > 0.45 ? 2 : 0 }); });
    } };
    if (id === 'downTrap') return { still: 1.15, f: function (A, t) {
      var x = 2.2 + Math.min(t, 1.0) * 2.0, T = BP.TOWERS.flytrap;
      A.tower('sling', 1.0, 0.9); A.tower('flytrap', 5.0, 0.9);
      A.fx('pebble', 0.15, 0.3, { x: 2.5, y: R - 0.4, from: [1.0, 0.9] }); A.fx('net', 0.4, 0.6, { x: 2.8, y: R });
      if (t < 1.0) A.bug('moth', x, { netT: t > 0.4 ? 1 : 0, y: t > 0.4 ? R : R - 0.4 }); else A.fx('pop', 1.0, 0.4, { x: x, y: R });
      if (t >= 1.0) { A.label(5.0, 0.25, 'digest ' + num(T.rate * CO.downTrap) + ' s', '#8a3a00'); A.label(5.0, R + 0.75, 'not ' + T.rate + ' s', '#4a4a47'); }
    } };
    if (id === 'sugarTack') return { still: 1.0, f: function (A, t) {
      var x = Math.min(2.2 + t * 2, 4.15), hp = t < 0.9 ? 2 : t < 1.5 ? 1 : 0.5, d = BP.TOWERS.tack.dmg;
      A.tower('sugar', 4.6, R); A.tower('tack', 3.4, 0.9);
      [0.9, 1.5].forEach(function (s0) { A.fx('shot', s0, 0.25, { x: 4.15, y: R, from: [3.4, 0.9], text: '-' + num(d * CO.sugarTack) }); A.fx('mult', s0, 0.6, { x: 4.15, y: R - 0.65, v: CO.sugarTack }); });
      A.bug('ant', x, { hp: hp, max: 2 });
      if (x >= 4.15) A.label(4.15, R + 0.75, 'chewing', '#8a3a00');
    } };
    if (id === 'burnGlow') return { still: 1.3, f: function (A, t) {
      var x = 2.4 + t * 1.6, lit = t > 0.7;
      A.tower('candle', 3.3, 0.8); A.tower('pin', 1.6, 0.9); A.tower('pin', 6.6, 0.9);
      A.fx('shot', 0.55, 0.25, { x: 3.3, y: R, from: [1.6, 0.9], text: '' });
      if (lit) [1.2, 1.7].forEach(function (s0) { A.fx('shot', s0, 0.25, { x: 2.4 + s0 * 1.6, y: R, from: [6.6, 0.9], text: '-1' }); });
      A.bug('shade', x, { burnT: lit ? 2 : 0, burnF: 1.5, burnC: 1 });
      if (lit) A.label(x, R - 0.85, 'seen', '#8a3a00');
    } };
    if (id === 'oilFan') return { still: 1.2, f: function (A, t) {
      var push = CO.oilFan * k, x = 2.6 + t * 1.2 - push * seg(t, 1.0, 1.2);
      A.place('oil', 4.0, R); A.tower('fan', 5.6, 0.9);
      A.fx('wind', 1.0, 0.4, { x: 5.6, y: 0.9, pts: [[x, R]] });
      A.bug('ant', x, { oilT: x > 3.6 || t > 1 ? 2 : 0 });
      if (t > 1.0) { A.ghost('ant', 2.6 + t * 1.2, 0.3); A.label(x, R - 0.75, 'slide -' + CO.oilFan, '#8a3a00'); }
    } };
    if (id === 'wetDrop') return { still: 1.3, f: function (A, t) {
      var x = 2.4 + t * 1.3, down = t > 1.0 && t < 1.0 + CO.wetDrop + 0.4;
      A.tower('barrel', 1.4, 0.9); A.tower('sling', 6.4, 0.9);
      A.fx('soak', 0.3, 0.4, { x: 3.0, y: R - 0.4, r: BP.TOWERS.barrel.splash });
      A.fx('pebble', 0.8, 0.25, { x: 2.4 + 1.0 * 1.3, y: R - 0.4, from: [6.4, 0.9] });
      A.bug('moth', x, { wetT: t > 0.4 ? 2 : 0, landT: down ? 1 : 0, y: down ? R : R - 0.4 });
      if (down) A.label(x, R - 0.8, 'drop ' + CO.wetDrop + ' s', '#8a3a00');
    } };
    // v1.140.2 the Roof's own rain zone (the board's drawer) and the board's aura ring: dry, the Ant behind is in the
    // ring (its March badge); in the rain the Queen is Wet, the ring is half and the Ant drops out of it
    if (id === 'rainAura') return { still: 1.8, f: function (A, t) {
      var x = 2.0 + t * 1.6, wet = x > 4.2, r0 = BP.AURAS.march.r, r = r0 * (wet ? CO.rainAura : 1), xa = x - 1.1 * k, inR = 1.1 <= r;
      A.zone('rain', 4.2, 0, UW + 0.2, 3.3);
      A.aura('march', x, R, r);
      A.bug('ant', xa, { id: 9, aur: inR ? { march: 1 } : {} });
      A.bug('queen', x, { wetT: wet ? 2 : 0 });
      A.label(x, 0.35, wet ? 'Wet: ring ' + num(r) + ' (not ' + num(r0) + ')' : 'ring ' + num(r0), wet ? '#8a3a00' : '#4a4a47');
      if (!inR) A.label(xa, R - 0.9, 'out of the ring', '#4a4a47');
    } };
    return null;
  }
  // v1.130.0 Places: a loop for each place showing its rule with its tower (the user: "show the effect with the tower").
  // Reduced motion: `still` is the frame that tells the same story.
  function placeAnim(id) {
    var R = ROAD, k = Z / U, E0 = BP.ENVX, ST = BP.STATUS;
    if (id === 'ink') return { still: 1.3, f: function (A, t) {
      var x = 1.6 + t * 1.6, ink = x > 3.6;
      A.place('ink', 4.0, R); A.tower('ink', 5.6, 0.9);
      if (t > 1.2) { A.ring(x, R, BP.TOWERS.ink.splash, '#4a4a47', 1, 0.6); A.ring(x, R, BP.TOWERS.ink.splash + E0.inkSplash, '#24305e', 0, 0.9); A.label(x, R - 1.05, '+' + E0.inkSplash + ' splash', '#24305e'); }
      A.fx('splash', 1.2, 0.7, { x: x, y: R, r: Z * (BP.TOWERS.ink.splash + E0.inkSplash) * 0.45, from: [5.6, 0.9], seed: 5 });
      A.bug('ant', x, { inkT: ink ? ST.ink : 0 });
    } };
    if (id === 'water') return { still: 1.0, f: function (A, t) {
      var push = (BP.TOWERS.sprinkler.push + BP.WATER_BONUS.push) * k, x = 3.0 + t * 1.2 - push * seg(t, 0.9, 1.1);
      A.place('water', 5.2, 0.9); A.tower('sprinkler', 5.2, 0.9);
      A.fx('spray', 0.9, 0.5, { x: 5.2, y: 0.9, pts: [[x, R]] });
      if (t > 0.9) { A.ghost('ant', 3.0 + t * 1.2 - BP.TOWERS.sprinkler.push * k, 0.3); A.label(x, R - 0.8, 'push ' + num(BP.TOWERS.sprinkler.push + BP.WATER_BONUS.push), '#24548a'); }
      A.label(5.2, 0.25, 'on water', '#24548a');
      A.bug('ant', x, { wetT: t > 0.9 ? 2 : 0 });
    } };
    if (id === 'grass') return { still: 1.5, lamp: [7.6, 0.9], f: function (A, t) {
      var x = 2.0 + t * 2.0, inG = x > 2.6 && x < 5.4;
      A.place('grass', 3.4, R); A.place('grass', 4.6, R, { c: 2 }); A.tower('lamp', 7.6, 0.9); A.tower('pin', 5.6, 0.9);
      if (t > 1.3) A.fx('shot', 1.3, 0.25, { x: 2.0 + 1.4 * 2.0, y: R, from: [5.6, 0.9], text: '-1' });
      A.bug('ant', x, { hid: inG ? 1 : 0, hp: t > 1.45 ? 1 : 2, max: 2 });
      A.place('grass', 3.4, R, { front: 1 }); A.place('grass', 4.6, R, { c: 2, front: 1 });
      A.label(3.0, R + 0.75, inG && t < 1.1 ? 'hidden' : '', '#3f8f3a');
    } };
    if (id === 'ring') return { still: 1.4, f: function (A, t) {
      var x = 1.8 + t * 1.4, burn = x > 3.0, hp = 4 - (burn ? E0.ringDps * Math.min(E0.ringT, (x - 3.0) / 1.4) : 0) - (t > 1.3 ? (t - 1.3) * E0.ringPep : 0);
      A.place('ring', 3.4, R); A.tower('pepper', 5.2, 0.9);
      if (t > 1.1) A.cloud(1.8 + 1.4 * 1.4 + 0.2, R, BP.TOWERS.pepper.cloud, seg(t, 1.1, 1.4));
      A.bug('ant', x, { burnT: burn ? 2 : 0, hp: hp, max: 4 });
      if (burn) A.label(x, R - 0.8, '-' + E0.ringDps + '/s', '#c0392b');
      if (t > 1.3) A.label(x + 0.2, R + 0.8, '+' + E0.ringPep + ' pepper', '#8a3a00');
    } };
    if (id === 'top') return { still: 1.0, f: function (A, t) {
      var r0 = BP.TOWERS.torch.rate, r1 = r0 * E0.topX, xs = [2.2 + t * 0.6, 6.2 + t * 0.6];
      A.place('top', 6.6, 0.9); A.tower('torch', 2.6, 0.9); A.tower('torch', 6.6, 0.9);
      for (var a = 0.1; a < LOOP; a += r0) A.fx('flame', a, 0.2, { x: xs[0], y: R, from: [2.6, 0.9], r: 0.5 });
      for (var b = 0.1; b < LOOP; b += r1) A.fx('flame', b, 0.2, { x: xs[1], y: R, from: [6.6, 0.9], r: 0.5 });
      A.label(2.6, 0.25, 'every ' + num(r0) + ' s', '#4a4a47'); A.label(6.6, 0.25, 'every ' + num(Math.round(r1 * 100) / 100) + ' s', '#8a3b1f');
      xs.forEach(function (x) { A.bug('ant', x); });
    } };
    if (id === 'shelf') return { still: 1.0, f: function (A, t) {
      var r0 = BP.TOWERS.pin.range, x = 7.0 + t * 0.6;
      A.place('shelf', 4.4, 0.9); A.tower('pin', 1.6, 0.9); A.tower('pin', 4.4, 0.9);
      A.ring(1.6, 0.9, r0, '#4a4a47', 1, 0.55); A.ring(4.4, 0.9, r0 + E0.shelfR, '#7a5a2a', 0, 0.9);
      [0.5, 1.0, 1.5].forEach(function (s0) { A.fx('shot', s0, 0.25, { x: 7.0 + s0 * 0.6, y: R, from: [4.4, 0.9], text: '-1' }); });
      A.label(4.4, 0.25, '+' + E0.shelfR + ' range \u00b7 +' + E0.shelfCost + ' gold', '#7a5a2a');
      A.bug('ant', x, { hp: t < 1.0 ? 2 : 1, max: 2 });
    } };
    if (id === 'vent') return { still: 1.3, f: function (A, t) {
      var p0 = BP.TOWERS.fan.push, p1 = p0 + E0.ventPush, x = 2.6 + t * 1.4 - p1 * k * seg(t, 1.0, 1.2);
      A.place('vent', 5.4, 0.9); A.tower('fan', 5.4, 0.9);
      A.fx('wind', 1.0, 0.4, { x: 5.4, y: 0.9, pts: [[x, R - 0.4]] });
      if (t > 1.0) { A.ghost('moth', 2.6 + t * 1.4 - p0 * k, 0.3, R - 0.4); A.label(x, R + 0.7, 'push ' + num(p1) + ' (not ' + p0 + ')', '#5f7f99'); }
      A.bug('moth', x, { y: R - 0.4 });
    } };
    if (id === 'wind') return { still: 0.7, gust: 1, f: function (A, t) {
      var wp = E0.windPush * k, back = seg(t, 0.5, 0.7) - seg(t, 1.5, 1.7);
      [[2.4, 'moth', 1], [4.0, 'moth', 1], [6.2, 'mother', 0.5]].forEach(function (q) { A.bug(q[1], q[0] + t * 0.5 - wp * q[2] * back, { y: R - 0.45 }); });
      A.fx('gust', 0.4, 0.6, { x: 0, y: 0, dir: 1 }); A.fx('gust', 1.4, 0.6, { x: 0, y: 0, dir: -1 });
      A.label(4.5, 0.3, t < 1.5 ? 'gust: back ' + E0.windPush + ' (boss ' + E0.windPush / 2 + ')' : 'next: on ' + E0.windPush, '#3d6f8f');
    } };
    if (id === 'win') return { still: 1.3, lamp: [4.4, 0.9], f: function (A, t) {
      var r0 = BP.TOWERS.lamp.range;
      A.place('win', 4.4, 0.9); A.tower('lamp', 4.4, 0.9);
      A.ring(4.4, 0.9, r0, '#4a4a47', 1, 0.5); A.ring(4.4, 0.9, Math.round(r0 * BP.WIN_X * 100) / 100, '#d39b18', 0, 0.9);
      A.label(4.4, 0.25, 'window: +' + Math.round((BP.WIN_X - 1) * 100) + '% light', '#8a5a00');
      A.bug('shade', 0.6 + t * 2.4, {});
    } };
    // v1.158.1 Roof rain (the board's own rain drawer): dry, a spark does 1; in the rain the Ant is Wet (its drop)
    // and the same Lamp spark does x2 (the board's blue mark)
    if (id === 'rain') return { still: 1.5, f: function (A, t) {
      var x = 1.0 + t * 1.6, wet = x > 2.8, d = BP.TOWERS.lamp.dmg, X2 = BP.COMBO.wetSpark, hx = 1.0 + 1.4 * 1.6;
      A.zone('rain', 2.8, 0, 5.8, 3.3); A.tower('lamp', 3.6, 0.9);
      A.fx('chain', 0.5, 0.4, { pts: [[3.6, 0.9], [1.0 + 0.5 * 1.6, R]] });
      A.fx('chain', 1.4, 0.4, { pts: [[3.6, 0.9], [hx, R]] }); A.fx('mult', 1.4, 0.6, { x: hx, y: R - 0.6, v: X2, wet: 1 });
      A.bug('ant', x, { wetT: wet ? ST.wet : 0, hp: 4 - (t >= 0.5 ? d : 0) - (t >= 1.4 ? d * X2 : 0), max: 4 });
      A.label(4.3, 0.3, wet ? 'Wet: spark x' + X2 : 'dry: spark ' + d, wet ? '#24548a' : '#4a4a47');
    } };
    if (id === 'tunnel') return { still: 1.0, f: function (A, t) {
      var x = 1.4 + t * 3.0, under = x > 3.0 && x < 6.0;
      A.place('hole', 3.0, R, { col: '#2f8f4e', n: 1, into: 1 }); A.place('hole', 6.0, R, { col: '#2f8f4e', n: 1 }); A.tower('pin', 4.5, 0.9);
      if (t > 1.3) A.fx('shot', 1.3, 0.25, { x: 1.4 + 1.45 * 3.0, y: R, from: [4.5, 0.9], text: '-1' });
      A.bug('ant', x, { under: under ? 1 : 0 });
      A.bug('moth', 1.0 + t * 3.6, { y: 0.55 });
      A.label(4.5, R + 0.8, under ? 'under: no hit' : '', '#5b4a3a');
    } };
    if (id === 'bridge') return { still: 0.9, f: function (A, t) {
      var x = 1.4 + t * 3.0, under = x > 4.0 && x < 5.0, y2 = -0.3 + t * 1.9;
      A.sq(4.5, 1.2, '#e2d6bd', 1, 1, 2.6);
      A.tower('pin', 6.8, 0.9);
      if (!under) A.bug('ant', x, {});
      A.place('bridge', 4.5, R, { vert: 1 });
      A.bug('ant', 4.5, { y: y2, id: 7 });
      if (y2 > R - 0.6 && y2 < R + 0.4) A.fx('shot', 1.1, 0.25, { x: 4.5, y: R, from: [6.8, 0.9], text: '-1' });
      A.label(3.0, R + 0.8, under ? 'under the planks: no hit' : 'over: hit', '#8b6b45');
    } };
    if (id === 'swap') return { still: 1.4, f: function (A, t) {
      var w2 = t >= 1.0, x = 0.8 + (t % 1) * 3.0;
      A.sq(4.5, 0.75, '#e2d6bd', 1, 9, 0.9);
      A.place('gate', 0.5, 0.75, { txt: 'A', shut: w2 }); A.place('gate', 0.5, R, { txt: 'B', shut: !w2 });
      A.bug('ant', x, { y: w2 ? R : 0.75 }); A.bug('ant', x - 0.9, { y: w2 ? R : 0.75, id: 8 });
      A.label(6.5, 1.5, (w2 ? 'wave 2: gate B' : 'wave 1: gate A'), '#56606b');
    } };
    return { still: 0.5, f: function () {} };
  }
  // The hit table row of a tower as chips: only what is not a plain hit (and any note). v1.145.1: a 0 reads "can't hit".
  // v1.146.0 the Factory card: what it does, and its 5 tree rows (design lib-390.png)
  function squadMore(k) {
    var T = BP.TOWERS[k], R = BP.TREE[k]; if (T.kind !== 'squad') return '';
    return '<div class="gb"><div class="g wide"><b>What it does</b>A squad of toy soldiers on the road. Each one holds a ground bug and hits it for ' + num(T.dmg / T.rate) + ' a second, so your towers get more shots. Bugs hit back (a boss ' + BP.FAC_BOSS + ' a second). A fallen soldier comes back in ' + num(T.respawn) + ' s; all come back at each wave start. Tap the Factory, then Move flag, to put the flag on another road square in its ring. ' + esc(ABOUT[k] || '') + '</div></div>' +
      (R ? '<p class="forkh">Tree</p><div class="vsrow ltree">' + R.rows.map(function (row, i) { return '<span class="vsc"><b>' + (i + 1) + '</b> ' + row.map(function (bx) { return esc(bx.name) + ' <small>' + esc(bx.text) + '</small>'; }).join(' \u00b7 ') + '</span>'; }).join('') + '</div>' : '');
  }
  function vsChips(k) {
    var row = BP.HITS && BP.HITS[k]; if (!row) return '';
    var ch = (BP.TRAITS || []).filter(function (t) { return row[t] !== 1 || row.notes[t]; }).map(function (t) {
      var v = row[t], m = v === 0 ? 'can\u2019t hit' : v === 0.5 ? 'x\u00bd' : 'x' + v, cls = v === 0 ? 'no' : v > 1 ? 'up' : v < 1 ? 'dn' : '';
      return '<span class="vsc ' + cls + '"><b>' + esc(BP.TRAIT_NAME[t]) + '</b> ' + m + (row.notes[t] ? ' <small>' + esc(row.notes[t]) + '</small>' : '') + '</span>';
    });
    return ch.length ? '<p class="forkh">Hit table</p><div class="vsrow">' + ch.join('') + '</div>' : '';
  }
  function combosFor(pred) { return (BP.COMBOS || []).filter(function (c) { return comboOpen(c.id) && pred(c); }); }
  function comboLine(cs) { return cs.length ? '<p class="forkh">Combos</p><div class="vsrow">' + cs.map(function (c) { return '<button class="btn vsc combo" type="button" data-k="' + c.id + '"><b>' + esc(c.name) + '</b> ' + esc(markOf(c)) + '</button>'; }).join('') + '</div>' : ''; }
  function bugCombos(B) { return combosFor(function (c) { return c.id === 'inkStamp' ? !!B.shell : c.id === 'gluePep' || c.id === 'sugarTack' || c.id === 'oilFan' ? !B.fly : c.id === 'downTrap' ? !!B.fly && !B.boss : c.id === 'wetDrop' ? !!B.fly && !B.boss && !B.noWet : c.id === 'rainAura' ? !!B.aura : c.id === 'burnGlow' ? !B.fly : c.status === 'wet' ? !B.noWet : !B.fly; }); }   // v1.130.0 the new combos
  // v1.140.2 every combo has its own loop (an e2e fails for a combo without one); null = none
  function comboAnim(id) {
    var R = ROAD, CO = BP.COMBO, TT = BP.TOWERS.torch;
    // Oil + fire: a Roach walks over a Garage oil square (the oil dot), a Torch flame hits it and a dry Roach ahead
    if (id === 'oilFire') return { still: 1.3, f: function (A, t) {
      var xo = 1.8 + t * 1.0, xp = 4.9 + t * 1.0, oil = xo > 2.0, hit = t >= 1.1, d = TT.dmg;
      A.place('oil', 2.3, R); A.tower('torch', 4.6, 0.9);
      A.fx('flame', 1.1, 0.3, { x: 1.8 + 1.1, y: R, from: [4.6, 0.9], r: TT.splash }); A.fx('flame', 1.1, 0.3, { x: 4.9 + 1.1, y: R, from: [4.6, 0.9], r: TT.splash });
      A.fx('mult', 1.1, 0.8, { x: 1.8 + 1.1, y: R - 0.95, v: CO.oilFire });
      A.bug('roach', xo, { oilT: oil ? 2 : 0, hp: hit ? 5 - d * CO.oilFire : 5, max: 5, id: 4 });
      A.bug('roach', xp, { hp: hit ? 5 - d : 5, max: 5, id: 5 });
      if (hit) { A.label(xo, R + 0.85, '-' + num(d * CO.oilFire) + ' oiled', '#8a3a00'); A.label(xp, R + 0.85, '-' + num(d) + ' dry', '#4a4a47'); }
    } };
    // Wet + fire: an Oiled Roach gets sprayed (Wet washes the oil off), then a Torch flame only does half
    if (id === 'wetFire') return { still: 1.5, f: function (A, t) {
      var x = 1.2 + t * 1.5, wet = t >= 0.8, oil = x > 1.9 && !wet, hit = t >= 1.35, d = TT.dmg;
      A.place('oil', 2.2, R); A.tower('sprinkler', 3.6, 0.9); A.tower('torch', 6.4, 0.9);
      A.fx('spray', 0.8, 0.4, { x: 3.6, y: 0.9, pts: [[1.2 + 0.8 * 1.5, R]] });
      if (t >= 0.8 && t < 1.35) A.label(x, R + 0.85, 'oil washed off', '#24548a');
      A.fx('flame', 1.35, 0.3, { x: 1.2 + 1.35 * 1.5, y: R, from: [6.4, 0.9], r: TT.splash });
      A.fx('mult', 1.35, 0.65, { x: 1.2 + 1.35 * 1.5, y: R - 0.95, v: CO.wetFire });
      A.bug('roach', x, { oilT: oil ? 2 : 0, wetT: wet ? 2 : 0, hp: hit ? 5 - d * CO.wetFire : 5, max: 5 });
      if (hit) A.label(x, R + 0.85, '-' + num(d * CO.wetFire) + ' (not ' + num(d) + ')', '#24548a');
    } };
    if (id === 'wetSpark') return { still: 1.05, f: function (A, t) {
      var x = 3.2 + t * 0.7;
      A.tower('sprinkler', 1.1, 0.9); A.tower('lamp', 6.2, 0.9);
      A.fx('spray', 0.3, 0.5, { x: 1.1, y: 0.9, pts: [[3.2 + 0.3 * 0.7, R]] });
      A.fx('chain', 1.0, 0.4, { pts: [[6.2, 0.9], [3.2 + 0.7, R]] }); A.fx('mult', 1.0, 0.6, { x: 3.2 + 0.7, y: R - 0.55, v: 2 });
      A.bug('ant', x, { wetT: t > 0.35 ? 2 : 0 });
    } };
    if (id === 'inkStamp') return { still: 1.05, f: function (A, t) {
      var x = 2.6 + t * 0.5;
      A.tower('ink', 1.1, 0.9); A.tower('stamp', 3.1, 0.9);
      A.fx('splash', 0.3, 0.8, { x: 2.75, y: R, r: Z * 0.4, from: [1.1, 0.9], seed: 4 });
      A.fx('thump', 1.0, 0.5, { x: 3.1, y: R, r: Z * 0.8 }); A.fx('mult', 1.0, 0.6, { x: 3.1, y: R - 0.6, v: 1.5 });
      if (t < 1.0) A.bug('beetle', x, { inkT: t > 0.35 ? 2 : 0 }); else A.fx('shellBreak', 1.0, 0.4, { x: 3.1, y: R, z: Z * 0.36 });
    } };
    if (id === 'gluePep') return { still: 1.2, f: function (A, t) {
      var x = 3.4 + Math.min(t, 0.35) * 0.9 + Math.max(0, t - 0.35) * 0.25;
      A.tower('glue', 1.1, 0.9); A.tower('pepper', 5.6, 0.9);
      A.fx('glueHit', 0.3, 0.4, { x: 3.7, y: R, seed: 5 });
      if (t > 0.6) A.cloud(3.9, R, 0.8, seg(t, 0.6, 0.9) * (1 - seg(t, 1.8, 2)));
      A.fx('mult', 1.1, 0.6, { x: 3.9, y: R - 0.6, v: '+1' });
      A.bug('ant', x, { slowT: t >= 0.35 ? 2 - (t - 0.35) : 0, hp: 2 - 0.8 * seg(t, 0.7, 2), max: 2 });
    } };
    return comboAnim2(id);
  }
  function list() {
    stop(); view = { list: tab }; tabs();
    if (tab === 'combos') { comboList(); return; }
    if (tab === 'places') { placeList(); return; }
    if (tab === 'bases') { baseList(); return; }
    if (tab === 'icons') { body.innerHTML = '<h3 class="wl">What each icon means</h3>' + SI.keyHTML(); return; }   // v1.151.0 the icon key (ui/icons.js), as in How to play
    var keys = tab === 'towers' ? towerKeys() : bugKeys(), wOf = tab === 'towers' ? towerWorld : function (k) { return BUG_WORLD[k]; };
    body.innerHTML = BP.WORLDS.map(function (W) {
      var ks = keys.filter(function (k) { return wOf(k) === W.id; }); if (!ks.length) return '';
      var on = open(W.id);
      var extra = tab === 'bugs' && W.id === 2 && on ? '<button class="btn ti" type="button" data-kind="tints" data-k="tints" aria-label="Red, yellow and blue bugs"><span class="cmark tints" aria-hidden="true">' + ['r', 'y', 'b'].map(function (c) { return UI0().tintChip(c); }).join('') + '</span><span><b>Coloured bugs</b><small>fire / lightning x\u00bc, never Wet</small></span></button>' : '';   // combo-balance
      extra += tab === 'bugs' && W.id === 3 && on ? '<button class="btn ti" type="button" data-kind="tiers" data-k="tiers" aria-label="Elite and Leader"><span class="cmark" aria-hidden="true">\u2605</span><span><b>Elite and Leader</b><small>2x / 3x health</small></span></button>' : '';
      return '<h3 class="wl">' + esc(W.name) + (on ? '' : ' · open it to see') + '</h3><div class="tl">' +
        ks.map(function (k) { return on ? tile(tab === 'towers' ? 'tower' : 'bug', k) : lockTile(W); }).join('') + extra + '</div>';
    }).join('');
    wire();
  }
  function wire() {
    body.querySelectorAll('canvas[data-icon]').forEach(function (c) { var p = c.dataset.icon.split(':'); iconCanvas(c, p[0], p[1]); });
    body.querySelectorAll('button.ti').forEach(function (b) {
      b.onclick = function () { var k = b.dataset.k.split(':')[0]; if (b.dataset.kind === 'tower') { tab = 'towers'; card('tower', k); } else card(b.dataset.kind === 'combo' ? 'combo' : b.dataset.kind === 'place' ? 'place' : b.dataset.kind === 'base' ? 'base' : b.dataset.kind === 'tiers' ? 'tiers' : b.dataset.kind === 'tints' ? 'tints' : 'bug', k); };
    });
    body.querySelectorAll('button.combo').forEach(function (b) { b.onclick = function () { card('combo', b.dataset.k); }; });
  }
  // combo-balance: the UI part with the next-wave chips (ui/screens.js); the stages a colour comes on (stage names)
  function UI0() { return window.BugPathUI; }
  function tintStages(c) { return BP.MAP_IDS.filter(function (m) { return (BP.THEMES[m] || []).some(function (P) { return P.k === c; }); }).map(function (m) { return BP.MAPS[m].name; }); }
  function statBoxes(a) { return '<div class="lstats">' + a.map(function (x) { return '<div><small>' + (SI && STAT_IC[x[0]] ? '<span aria-hidden="true">' + SI.icon(STAT_IC[x[0]], 14) + '</span> ' : '') + x[0] + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>'; }
  function card(kind, k) {
    stop(); view = { card: kind, k: k }; tab = kind === 'tower' ? 'towers' : kind === 'combo' ? 'combos' : kind === 'place' ? 'places' : kind === 'base' ? 'bases' : 'bugs'; tabs();   // (kind 'tiers' sits in Bugs)
    var h;
    if (kind === 'tints') {   // combo-balance (design bug-path-2/combo-balance): the 3 colours, where they come, the stage themes
      h = '<h3 class="lh">Coloured bugs <small>\u00b7 From the Garden \u00b7 themed stages</small></h3>' +
        '<div class="gb"><div class="g wide"><b>What they do</b>Plain bugs (Ants, Mites, Beetles, Moths, Roaches, Grubs, Nurse Ants, Snails, Wasps) can come in a colour. A split keeps it: a red Roach breaks into red Ants. The next-wave list shows it with a badge.</div></div>' +
        ['r', 'y', 'b'].map(function (c) { var T = BP.TINTS[c], st = tintStages(c); return '<div class="gb tint" data-c="' + c + '"><div class="g wide"><b>' + UI0().tintChip(c) + ' ' + esc(T.name) + '</b> ' + esc(T.text) + (st.length ? ' <small>Stages: ' + esc(st.join(', ')) + '.</small>' : '') + '</div></div>'; }).join('') +
        '<p class="forkh">Stage themes</p><div class="gb"><div class="g wide">Some stages lean on one kind of bug, and their late waves bring Elites of that kind: ' + Object.keys(BP.THEME_INFO).filter(function (k) { return !BP.TINTS[k]; }).map(function (k) { return '<b>' + esc(BP.THEME_INFO[k].name) + '</b> (' + esc(BP.THEME_INFO[k].text) + ')'; }).join(' ') + ' The stage card says the theme.</div></div>';
    } else if (kind === 'tiers') {
      h = '<h3 class="lh">Elite and Leader <small>· From the Kitchen · stages 3-5</small></h3>' + animBox() +
        statBoxes([['Elite health', 'x' + BP.TIER_HP[2]], ['Elite gold', 'x' + BP.TIER_GOLD[2]], ['Leader health', 'x' + BP.TIER_HP[3]], ['Leader gold', 'x' + BP.TIER_GOLD[3]]]) +
        '<div class="gb"><div class="g wide"><b>What they do</b>Any bug but a boss can come as an Elite (a gold ring and a star) or a Leader (a thick red ring and a crown). Bugs within ' + BP.AURA_R + ' squares of a Leader walk ' + Math.round(BP.AURA * 100) + '% faster until it dies (no stacking, not bosses). They pay +' + BP.TIER_CR[2] + ' / +' + BP.TIER_CR[3] + ' Crumbs a kill. Set a tower to Leader to shoot them first.</div><div class="g wide"><b>Where</b>Stages 3-5 of each world from the Kitchen on. The Kitchen: a few Elites from wave 8. The Attic: more Elites from wave 7. The Garage: Elites and Leaders from wave 6 (Paint Shelf: wave 11). The Roof: the most, from wave 6.</div></div>';
    } else if (kind === 'place') {
      h = placeCard(k);
    } else if (kind === 'base') {
      h = baseCard(k);
    } else if (kind === 'combo') {
      var cb = comboOf(k);
      h = '<h3 class="lh">' + esc(cb.name) + ' <small>· ' + esc(markOf(cb)) + '</small></h3>' + animBox() +
        '<div class="gb"><div class="g wide"><b>The rule</b>' + esc(cb.text) + '</div></div>' +
        (cb.towers.length ? '<p class="forkh">Towers</p><div class="tl">' + cb.towers.filter(function (t) { return open(towerWorld(t)); }).map(function (t) {
          return '<button class="btn ti" type="button" data-kind="tower" data-k="' + t + '" aria-label="' + esc(BP.TOWERS[t].name) + '"><canvas width="60" height="60" data-icon="tower:' + t + '"></canvas><span><b>' + esc(BP.TOWERS[t].name) + '</b><small>' + esc(role(t)) + '</small></span></button>';
        }).join('') + '</div>' : '');
    } else if (kind === 'tower') {
      var T = BP.TOWERS[k], gb = goodBad(k), u1 = T.ups[0], u2 = T.ups[1], F = forks(), fk = F && F[k];
      var u1s = changes(u1).replace(/\.$/, '').toLowerCase(), rb = window.BugPathUI && BugPathUI.rangeBox ? BugPathUI.rangeBox(k) : '';
      h = '<h3 class="lh">' + esc(T.name) + ' <small>· ' + esc(BP.WORLDS[towerWorld(k) - 1].name) + ' · ' + tTag(k) + '</small></h3>' + animBox() + statBoxes(stats4(k)) +
        aboutBox(k) + (rb ? '<p class="forkh">Range</p>' + rb : '') +   // v1.135.0 the range preview
        '<div class="gb"><div class="g"><b>Good vs</b>' + esc(gb[0].join('; ') || '-') + '</div><div class="b"><b>Bad vs</b>' + esc(gb[1].join('; ') || '-') + '</div></div>' +
        (WD ? '<p class="forkh lv2" data-long="' + esc('Level 2: ' + u1.name + ', ' + u1.cost + ' gold: ' + u1s) + '">Level 2: <b>' + esc(u1.name) + '</b> ' + ic(u1.cost + ' {coin}') + ' <span class="icl">' + ic(WD.upLine(k, 1)) + '</span><span class="sr-only"> (' + esc(u1s) + ')</span></p>'
          : '<p class="forkh">Level 2: ' + esc(u1.name) + ' (' + u1.cost + ') · ' + esc(u1s) + '</p>') +
        vsChips(k) + comboLine(combosFor(function (c) { return c.towers.indexOf(k) >= 0; })) + squadMore(k);
      if (fk && fk.a && fk.b) {
        h += '<p class="forkh">Final upgrade, pick one</p><div class="forks">' + ['a', 'b'].map(function (sd) {
          var u = fk[sd];
          var say = ART.forkSay ? ART.forkSay(k, sd) : changes(u);
          return '<div class="lfk" data-side="' + sd + '" data-long="' + esc(u.name + ': ' + say) + '"><p class="t"><b class="s" aria-label="Side ' + sd.toUpperCase() + '">' + sd.toUpperCase() + '</b> ' + esc(u.name) + '</p>' +
            (WD ? '<p class="sls">' + icLines(WD.upLine(k, 2, sd)) + '<span class="sr-only"> ' + esc(say) + '</span></p>' : '<p>' + esc(say) + '</p>') +
            (u.vs ? '<p class="vs">vs ' + esc(u.vs) + '</p>' : '') + '<p class="c">' + ic(u.cost + ' {coin}') + '</p></div>';
        }).join('') + '</div>';
      } else if (u2) h += '<p class="forkh">Level 3: ' + esc(u2.name) + ' (' + u2.cost + ') · ' + esc(changes(u2).replace(/\.$/, '').toLowerCase()) + '</p>';
    } else {
      var B = BP.BUGS[k];
      h = '<h3 class="lh">' + esc(B.name) + ' <small>· ' + esc(BP.WORLDS[BUG_WORLD[k] - 1].name) + ' · ' + bTag(B) + '</small></h3>' + animBox() +
        statBoxes([['Health', num(B.hp)], ['Speed', num(B.sp)], ['Bite', num(B.bite)], ['Gold', num(B.gold)]]) +
        '<div class="gb"><div class="g wide"><b>What it does</b>' + esc(ability(k)) + (!B.boss && open(3) ? ' Can come as an Elite or a Leader.' : '') + '</div></div>' + hitsBox(k) + auraLines(k) + '<p class="forkh">Beat it with</p><div class="tl">' +
        beat(k).map(function (x) {
          var p = x.split(':'), T = BP.TOWERS[p[0]], u = p[1] && forks()[p[0]][p[1]];
          var why = !u && disWhy(k, p[0]), nm = u ? u.name : T.name, sub = u ? T.name + ', final ' + p[1].toUpperCase() : why || role(p[0]);   // v1.149.0 a trouble bug's answer: its reason
          return '<button class="btn ti" type="button" data-kind="tower" data-k="' + x + '" aria-label="' + esc(nm + ', ' + sub) + '"><canvas width="60" height="60" data-icon="tower:' + p[0] + '"></canvas><span><b>' + esc(nm) + '</b><small>' + esc(sub) + '</small></span></button>';
        }).join('') + '</div>' + comboLine(bugCombos(B));
    }
    body.innerHTML = '<article class="lcard" aria-label="' + esc(kind === 'tower' ? BP.TOWERS[k].name : kind === 'combo' ? comboOf(k).name : kind === 'place' ? placeOf(k).name : kind === 'base' ? BP.BASES[k].name : kind === 'tiers' ? 'Elite and Leader' : kind === 'tints' ? 'Coloured bugs' : BP.BUGS[k].name) + '">' + h + '</article>';
    wire();
    if (window.BugPathUI && BugPathUI.drawRange) BugPathUI.drawRange(body);
    start(kind, k);
    var hh = body.querySelector('.lh'); if (hh) { hh.tabIndex = -1; hh.focus({ preventScroll: true }); }
    el.scrollTop = 0;
  }
  // v1.130.0 a boss's aura line, and an Elder's (Stag, Moth Mother, Roach King): from the Attic, and on the Kitchen's boss map
  function auraLines(k) {
    var B = BP.BUGS[k]; if (!B.aura) return '';
    var A0 = BP.AURAS[B.aura], h = '<div class="gb aura" data-aura="' + B.aura + '"><div class="g wide"><b>Aura: ' + esc(A0.name) + '</b> ' + esc(A0.text) + ' Radius ' + num(A0.r) + '. Other bosses get it too.</div></div>';
    if (BP.ELDER && BP.ELDER[k]) {
      var EA = B.elderAura ? BP.AURAS[B.elderAura] : A0, et = B.elderAura ? EA.name + ': ' + EA.text : EA.elderText;
      h += '<div class="gb aura elder" data-elder="' + k + '"><div class="g wide"><b>Elder ' + esc(B.name) + '</b> ' + (open(3) ? '(from the Attic, and on Big Kitchen; a gold crown with a red gem, a double ring) ' + esc(et) : 'From the Attic.') + '</div></div>';
    }
    return h;
  }
  function animBox() { return '<div class="lanim"><canvas id="lib-cv" aria-hidden="true"></canvas><span class="loop">' + (ART.reduced() ? 'still · reduced motion' : 'loops · 2 s') + '</span></div>'; }

  // ---- the mini animations: the game's own bug and effect drawing on a strip of road
  // A straight road at height y (tiles): a bug at x has d = x + 1, so it faces along the road.
  function line(W, y) { return { seg: [{ a: [-1, y], b: [W + 1, y], at: 0, l: W + 2 }], len: W + 2, tiles: {} }; }
  function scene(W, y) { return { paths: [line(W || 20, y || 0)], towers: [], bugs: [], split: {}, laneQ: {}, water: {}, mods: {} }; }
  // Scene units: x in ninths of the width (U px), y in V px; Z = the game's tile size for bug and effect sizes.
  var Z = 50, ROAD = 2.2, UW = 9, U = 36, V = H / 3.3;
  function bugObj(k, x, y, o) {
    var B = BP.BUGS[k], b = { t: k, pos: [x, y], d: x + 1, path: 0, hp: B.hp, max: B.hp, id: 3, slowT: 0, acidT: 0, leaf: B.leaf || 0, under: 0 };
    for (var j in o || {}) b[j] = o[j];
    return b;
  }
  function seg(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  // f(A, t, W): A = { bug(k, x, o), tower(k, x, y, lvl), fx(type, start, life, o) }; x, y in tiles; W = width in tiles.
  // still: the time drawn under reduced motion.
  function towerAnim(k) {
    var T = BP.TOWERS[k], kind = T.kind, R = ROAD;
    if (kind === 'squad') return { still: 1.2, f: function (A, t) {   // v1.146.0 the Factory: an Ant walks to the flag, a soldier holds and jabs it
      var x = Math.min(2.6 + t * 1.6, 4.4), hp = t < 1.6 ? 3 : 0;
      A.tower(k, 1.1, 0.9); A.flag(4.9, R); A.soldier(4.75, R - 0.05, t >= 1.1 ? Math.sin(t * 14) : 0);
      if (t >= 1.1 && t < 1.6) A.fx('hit', 1.2, 0.3, { x: 4.4, y: R, col: '#2a5ea8', n: 3 });
      if (hp > 0) A.bug('ant', x, { hp: t < 1.3 ? 3 : 1, max: 3 }); else A.fx('pop', 1.6, 0.4, { x: 4.4, y: R });
    } };
    if (kind === 'point') return { still: 0.42, f: function (A, t) {
      var x = 3 + t * 1.0, hp = t < 0.48 ? 2 : t < 1.18 ? 1 : 0;
      A.tower(k, 1.1, 0.9);
      [0.2, 0.9].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: x, y: R, from: [1.1, 0.9], text: '-' + T.dmg }); });
      if (hp > 0) A.bug('ant', x, { hp: hp, max: 2 }); else A.fx('pop', 1.18, 0.4, { x: x, y: R });
    } };
    if (kind === 'blast') return { still: 0.55, f: function (A, t) {
      var xs = [3.2, 4.0, 4.8].map(function (x) { return x + t * 0.8; });
      A.tower(k, 1.1, 0.9);
      A.fx('splash', 0.2, 1.2, { x: xs[1], y: R, r: Z * T.splash * 0.45, from: [1.1, 0.9], seed: 4 });
      xs.forEach(function (x) { if (t < 0.58) A.bug('ant', x); else A.fx('pop', 0.58, 0.4, { x: x, y: R }); });
    } };
    if (kind === 'glue') return { still: 1.0, f: function (A, t) {
      var x = 3 + Math.min(t, 0.5) * 1.0 + Math.max(0, t - 0.5) * 0.5;
      A.tower(k, 1.1, 0.9);
      A.fx('glueHit', 0.35, 0.4, { x: x, y: R, seed: 5 });
      A.bug('ant', x, { slowT: t >= 0.5 ? 2 - (t - 0.5) : 0 });
    } };
    if (kind === 'spark') return { still: 0.42, f: function (A, t) {
      var xs = [3.0, 4.2, 5.4].map(function (x) { return x + t * 0.9; }), hp = t < 1.2 ? (t < 0.4 ? 2 : 1) : 0;
      A.tower(k, 1.1, 0.9);
      [0.3, 1.1].forEach(function (s0) { A.fx('chain', s0, 0.4, { pts: [[1.1, 0.9]].concat(xs.map(function (x) { return [x, R]; })) }); });
      xs.forEach(function (x) { if (hp) A.bug('ant', x, { hp: hp, max: 2 }); else A.fx('pop', 1.2, 0.4, { x: x, y: R }); });
    } };
    if (kind === 'crush') return { still: 0.72, f: function (A, t) {
      var x = 3 + t * 0.8;
      A.tower(k, 3.6, 0.9);
      A.fx('thump', 0.6, 0.5, { x: 3.48, y: R, r: Z * 0.8 }); A.fx('hit', 0.6, 0.4, { x: 3.48, y: R - 0.3, text: '-' + T.dmg, col: 'spot' });
      if (t < 0.6) A.bug('beetle', x); else A.fx('shellBreak', 0.6, 0.35, { x: 3.48, y: R, z: Z * 0.36 });
    } };
    if (kind === 'push') return { still: 0.95, f: function (A, t) {
      var x = 2.6 + t * 0.9 - T.push * seg(t, 0.8, 1.0);
      A.tower(k, 3.6, 0.9);
      A.fx('spray', 0.8, 0.5, { x: 3.6, y: 0.9, pts: [[x, R]] });
      A.bug('ant', x);
    } };
    if (kind === 'cloud') return { still: 1.0, f: function (A, t) {
      var xs = [3.3, 4.3].map(function (x) { return x + t * 0.6; }), hp = 2 - 1.2 * seg(t, 0.5, 2);
      A.tower(k, 1.1, 0.9);
      A.fx('splash', 0.2, 0.6, { x: 4.0, y: R, r: Z * T.cloud * 0.4, from: [1.1, 0.9], seed: 2, col: '#8a6a4a' });
      if (t > 0.45) A.cloud(4.3, R, T.cloud, seg(t, 0.45, 0.8) * (1 - seg(t, 1.8, 2)));
      xs.forEach(function (x) { A.bug('ant', x, { hp: hp, max: 2 }); });
    } };
    if (kind === 'mirror') return { still: 0.5, f: function (A, t) {
      var xs = [2.4, 5.4, 6.6].map(function (x) { return x + t * 0.5; }), M = [4.3, 0.7];
      A.tower('lamp', 1.0, 0.9); A.tower(k, M[0], M[1]);
      A.fx('chain', 0.3, 0.4, { pts: [[1.0, 0.9], [xs[0], R]] });
      A.fx('hit', 0.42, 0.3, { x: M[0], y: M[1], col: '#e0a92a', n: 8 });
      A.fx('chain', 0.45, 0.4, { pts: [M, [xs[1], R], [xs[2], R]] });
      xs.forEach(function (x) { A.bug('ant', x); });
    } };
    if (kind === 'bolt') return { still: 0.6, f: function (A, t) {
      var xs = [3.2, 4.3, 5.4].map(function (x) { return x + t * 0.6; }), hp = t < 0.6 ? 2 : 1;
      A.tower(k, 1.1, 0.9);
      A.fx('bolt', 0.5, 0.25, { x: 0, y: 0, pts: [[1.1, 0.9]].concat(xs.map(function (x) { return [x, R]; })) });
      A.fx('mult', 0.5, 0.6, { x: xs[0], y: R - 0.6, v: 2 });
      xs.forEach(function (x) { A.bug('ant', x, { hp: hp, max: 2, wetT: 2 }); });
    } };
    if (kind === 'soak') return { still: 0.7, f: function (A, t) {
      var xs = [3.4, 4.2].map(function (x) { return x + t * 0.6; });
      A.tower(k, 1.1, 0.9);
      A.fx('soak', 0.5, 0.4, { x: xs[0] + 0.4, y: R, r: T.splash });
      xs.forEach(function (x) { A.bug('ant', x, { wetT: t > 0.55 ? 2 : 0 }); });
    } };
    if (kind === 'flame') return { still: 0.5, f: function (A, t) {
      var x = 3 + t * 0.8, hp = t < 0.45 ? 2 : t < 1.1 ? 1 : 0;
      A.tower(k, 2.6, 0.9);
      [0.3, 0.95].forEach(function (s0) { A.fx('flame', s0, 0.25, { x: x, y: R, from: [2.6, 0.9], r: T.splash }); });
      A.fx('mult', 0.95, 0.6, { x: x, y: R - 0.6, v: 2 });
      if (hp) A.bug('ant', x, { hp: hp, max: 2, oilT: t > 0.2 ? 2 : 0 }); else A.fx('pop', 1.1, 0.4, { x: x, y: R });
    } };
    if (kind === 'blow') return { still: 0.95, f: function (A, t) {
      var x = 2.6 + t * 1.1 - T.push * 1.6 * seg(t, 0.8, 1.0);
      A.tower(k, 3.8, 0.9);
      A.fx('wind', 0.8, 0.4, { x: 3.8, y: 0.9, pts: [[x, R - 0.4]] });
      A.bug('hfly', x, { y: R - 0.4 });
    } };
    if (kind === 'snipe') return { still: 0.9, f: function (A, t) {   // v1.124.0: a red aim line, then one shot across the strip
      var x = 4 + t * 0.6, hp = t < 0.9 ? 2 : 1;
      A.tower(k, 0.8, 0.9);
      A.fx('snipeShot', 0.9, 0.3, { x: x, y: R, from: [0.8, 0.9], pts: [[x, R]], line: 0 });
      A.bug('beetle', x, { hp: hp, max: 2 });
    } };
    if (kind === 'sling') return { still: 0.75, f: function (A, t) {   // v1.123.0: a pebble at a moth, a burst hits the moths near it
      var xs = [3.2, 3.8].map(function (x) { return x + t * 0.9; }), hp = t < 0.6 ? 2 : t < 1.4 ? 1 : 0;
      A.tower(k, 1.1, 0.9);
      [0.3, 1.1].forEach(function (s0) { A.fx('pebble', s0, 0.32, { x: xs[0] + s0 * 0.9, y: R - 0.4, from: [1.1, 0.9] }); A.fx('burst', s0 + 0.16, 0.3, { x: xs[0] + s0 * 0.9, y: R - 0.4, r: Z * T.splash }); });
      xs.forEach(function (x) { if (hp) A.bug('moth', x, { hp: hp, max: 2, y: R - 0.4 }); else A.fx('pop', 1.4, 0.4, { x: x, y: R - 0.4 }); });
    } };
    if (kind === 'trap') return { still: 1.25, f: function (A, t) {
      var x = 3.2 + t * 1.0, snapAt = 1.2;
      A.tower(k, 4.5, R, t >= snapAt && t < 1.9 ? -1 : 0);
      A.fx('thump', snapAt, 0.4, { x: 4.5, y: R, r: Z * 0.5 }); A.fx('hit', snapAt, 0.3, { x: 4.5, y: R - 0.2, col: 'spot', n: 6, text: 'SNAP' });
      if (t < snapAt) A.bug('ant', x); else A.fx('pop', snapAt + 0.05, 0.4, { x: 4.5, y: R });
    } };
    // v1.132.2 the 4 towers that had no loop (Sugar Cube, Candle, Flytrap, Honey Pot); numbers from TOWERS
    if (kind === 'sugar') return { still: 1.2, f: function (A, t) {   // Ants stop and chew; the cube's health drops; at 0 it crumbles
      var hp = Math.max(0, T.hp - 2 * T.chew * Math.max(0, t - 0.5) * (T.hp / 2.4)), gone = hp <= 0, xs = [Math.min(2.2 + t * 2, 4.05), Math.min(1.5 + t * 2, 3.55)];
      if (!gone) { A.tower(k, 4.6, R); A.label(4.6, R - 0.9, num(Math.ceil(hp)) + ' / ' + T.hp, '#8a3a00'); } else A.fx('pop', 1.7, 0.3, { x: 4.6, y: R });
      xs.forEach(function (x, i) { A.bug('ant', gone ? x + (t - 1.7) * 2 : x, { id: 20 + i }); });
      if (!gone && t > 0.5) A.label(3.8, R + 0.8, 'chewing', '#4a4a47');
    } };
    if (kind === 'candle') return { still: 0.9, f: function (A, t) {   // a Pin shot through the flame sets the bug burning
      var x = 3.6 + t * 0.8, lit = t > 0.6, hp = lit ? 4 - T.burn * Math.min(T.burnT, t - 0.6) : 4;
      A.tower('pin', 1.0, 0.9); A.tower(k, 2.3, 0.75); A.ring(2.3, 0.75, T.range, '#e8590c', 1, 0.5);
      A.fx('shot', 0.45, 0.2, { x: 3.6 + 0.6 * 0.8, y: R, from: [1.0, 0.9], text: '-1' });
      A.bug('ant', x, { hp: hp, max: 4, burnT: lit ? 2 : 0, burnF: T.burn, burnC: 1 });
      if (lit) A.label(x, R - 0.85, 'burns ' + num(T.burn) + '/s, ' + num(T.burnT) + ' s', '#c0392b');
    } };
    if (kind === 'chomp') return { still: 1.1, f: function (A, t) {   // eats an Ant whole, digests T.rate s; an Elite only gets a bite
      var ate = t > 0.5, dig = ate ? Math.min(1, (t - 0.5) / 1.4) : 0;
      A.tower(k, 4.2, 0.9);
      if (!ate) A.bug('ant', 2.6 + t * 2.4, {}); else A.fx('pop', 0.5, 0.3, { x: 3.8, y: R });
      if (ate) { A.ring(4.2, 0.9, 0.42, '#2f7a3a', 0, 0.9 * (1 - dig) + 0.1); A.label(4.2, 0.2, 'digests ' + num(T.rate) + ' s', '#2f7a3a'); }
      A.bug('beetle', 1.4 + t * 1.2, { tier: 2, id: 9, hp: t > 1.6 ? 0.6 : 1, max: 1 });
      if (t > 1.6) A.label(3.4, R + 0.8, 'Elite: bite ' + T.bite, '#8a3a00');
    } };
    if (kind === 'honey') return { still: 1.5, f: function (A, t) {   // fills over the wave, pays at the wave end until paid back
      var fill = Math.min(1, t / 1.3);
      A.tower(k, 3.0, 0.9); A.sq(3.0, 0.9 + 0.35 - 0.35 * fill, '#e0a800', 0.35, 0.6, 0.7 * fill);
      if (t > 1.3) { A.fx('hit', 1.3, 0.6, { x: 3.0, y: 0.6, text: '+' + T.pay, n: 6 }); A.label(5.6, 0.9, 'wave end: +' + T.pay + ' gold', '#8a5a00'); A.label(5.6, 1.5, 'until ' + T.hold + ' paid', '#4a4a47'); }
      A.bug('ant', 1 + t * 3.2, {});
    } };
    return { still: 0.5, f: function (A) { A.tower(k, 1.1, 0.9); } };
  }
  function bugAnim(k, W) {
    var B = BP.BUGS[k], R = ROAD, mid = W / 2, x0 = mid - B.sp * 1.1;
    function walk(t) { return x0 + B.sp * 1.1 * t; }
    if (B.dig) return { still: 1.0, f: function (A, t) {
      var jump = B.digJump === 0 ? 0 : 1.2, x = walk(t) + jump * seg(t, 0.7, 1.3);
      A.fx('clods', 0.7, 0.4, { x: walk(0.7), y: R, small: !B.boss }); A.fx('clods', 1.3, 0.4, { x: x, y: R, up: true, small: !B.boss });
      A.bug(k, x, { under: t >= 0.7 && t < 1.3 ? 1 : 0 });
    } };
    if (B.hop) return { still: 1.2, f: function (A, t) {
      var q = seg(t, 1.0, 1.4), x = x0 + B.sp * t + 2 * q, y = R - 0.9 * Math.sin(q * Math.PI);
      A.fx('build', 1.4, 0.5, { x: x, y: R - 0.3, cost: 0 });
      A.bug(k, x, { y: y });
    } };
    if (B.web) return { still: 1.0, f: function (A, t) {
      var x = walk(t), tw = [x0 + 2.2, 0.8];
      A.tower('pin', tw[0], tw[1]);
      A.fx('webShot', 0.6, 0.6, { x: tw[0], y: tw[1], from: [walk(0.6), R] });
      if (t > 0.84) A.web(tw[0], tw[1], 1 - seg(t, 1.8, 2));
      A.bug(k, x);
    } };
    if (B.leaf) return { still: 0.8, f: function (A, t) {
      var x = walk(t);
      A.tower('pin', 1.1, 0.9);
      A.fx('shot', 0.5, 0.28, { x: walk(0.62), y: R, from: [1.1, 0.9], text: '' });
      A.fx('leafHit', 0.66, 0.4, { x: walk(0.66), y: R, seed: 3 });
      A.bug(k, x, { leaf: t < 0.66 ? 2 : 1 });
    } };
    if (B.hide) return { still: 1.0, lamp: [mid, 0.9], f: function (A, t) { A.tower('lamp', mid, 0.9); A.bug(k, walk(t)); } };
    if (B.shell && !B.boss) return { still: 0.72, f: function (A, t) {
      A.tower('pin', 1.1, 0.9);
      A.fx('shot', 0.5, 0.28, { x: walk(0.62), y: R, from: [1.1, 0.9], col: 'muted', n: 5, text: 'clink' });
      A.bug(k, walk(t));
    } };
    if (B.split) return { still: 1.5, f: function (A, t) {
      var at = 1.4, x = walk(Math.min(t, at));
      if (t < at && B.aura) { A.ring(x, R, BP.AURAS[B.aura].r, ART.auraCol(B.aura), 1, 0.8); A.bug('ant', x + 0.9, { id: 12, aur: (function () { var o = {}; o[B.aura] = 1; return o; })(), sh: B.aura === 'shield' ? 1 : 0 }); }   // v1.130.0 its aura ring and a bug in it
      if (t < at) A.bug(k, x);
      else {
        A.fx('pop', at, 0.4, { x: x, y: R, boss: B.boss });
        B.split.slice(0, 4).forEach(function (c, i) { A.bug(c, x - 0.35 * Math.min(4, B.split.length) + i * 0.7 + (t - at) * BP.BUGS[c].sp, { id: 10 + i }); });
      }
    } };
    return { still: 0.6, f: function (A, t) { A.bug(k, walk(t)); } };
  }
  function start(kind, k) {
    cv = el.querySelector('#lib-cv'); if (!cv) return;
    g = cv.getContext('2d'); dpr = Math.min(2, window.devicePixelRatio || 1);
    size();
    Z = kind === 'bug' && BP.BUGS[k].boss ? 50 : kind === 'tiers' ? 46 : 64;   // the game's tile size here: bugs read at about 2x the board
    anim = kind === 'tower' ? towerAnim(k) : kind === 'combo' ? comboAnim(k) || { still: 0.5, f: function () {} } : kind === 'place' ? placeAnim(k) : kind === 'base' ? baseAnim(k) : kind === 'tiers' ? { still: 1, f: function (A, t) { A.bug('ant', 2.4 + t * 0.6, { tier: 2, id: 4 }); A.bug('roach', 4.8 + t * 0.6, { tier: 3, id: 5 }); A.bug('ant', 6.1 + t * 0.66, { id: 6 }); } } : bugAnim(k, UW);
    t0 = 0; frames = 0; flat = 0;
    if (ART.reduced()) { paint(anim.still); return; }
    raf = requestAnimationFrame(tick);
  }
  function size() { cw = Math.max(200, cv.parentNode.clientWidth - 2); U = cw / UW; cv.width = Math.round(cw * dpr); cv.height = Math.round(H * dpr); cv.style.width = cw + 'px'; cv.style.height = H + 'px'; }
  function tick(now) {
    if (!t0) t0 = now;
    paint(((now - t0) / 1000) % LOOP);
    raf = requestAnimationFrame(tick);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; anim = null; }
  function paint(t) {
    var C = ART.colors(), W = UW, st = scene(cw / Z, ROAD * V / Z), list = [], R = ROAD;
    frames++;
    if (anim.gust) { st.cols = cw / Z; st.rows = H / Z; }
    if (anim.lamp) st.towers = [{ k: 'lamp', c: anim.lamp[0] * U / Z - 0.5, r: anim.lamp[1] * V / Z - 0.5, lvl: 0 }];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, cw, H);
    g.fillStyle = '#e2d6bd'; g.fillRect(0, (R - 0.5) * V, cw, V);
    g.fillStyle = C.line; g.fillRect(0, (R - 0.5) * V, cw, 1); g.fillRect(0, (R + 0.5) * V - 1, cw, 1);
    if (anim.sq) anim.sq.forEach(function (q) { g.fillStyle = q[2]; g.globalAlpha = 0.45; g.fillRect(q[0] * U - U / 2, (q[1] - 0.5) * V, U, V); g.globalAlpha = 1; });   // v1.129.0 a place's square
    if (anim.lamp) { g.fillStyle = 'rgba(255,214,102,.22)'; g.beginPath(); g.arc(anim.lamp[0] * U, anim.lamp[1] * V, BP.TOWERS.lamp.range * Z, 0, 7); g.fill(); }
    var A = {
      tower: function (k, x, y, lvl) { list.push(function () { ART.icon(g, k, x * U, y * V, 40, lvl || 0); }); },
      flag: function (x, y) { list.push(function () { g.strokeStyle = '#1d1d1b'; g.lineWidth = 2; g.beginPath(); g.moveTo(x * U, y * V + Z * 0.3); g.lineTo(x * U, y * V - Z * 0.34); g.stroke(); g.fillStyle = '#c0261f'; g.beginPath(); g.moveTo(x * U, y * V - Z * 0.34); g.lineTo(x * U + Z * 0.24, y * V - Z * 0.26); g.lineTo(x * U, y * V - Z * 0.16); g.closePath(); g.fill(); }); },   // v1.146.0
      soldier: function (x, y, ph) { list.push(function () { if (window.BugPathUI && BugPathUI.drawSoldier) BugPathUI.drawSoldier(g, x * U, y * V, Z, { hp: 1 }, ph); }); },
      bug: function (k, x, o) { o = o || {}; var y = o.y != null ? o.y : R; delete o.y; list.push(function (D) { D.bug(bugObj(k, x * U / Z, y * V / Z, o)); }); },
      fx: function (type, s0, life, o) {
        if (t < s0 || t >= s0 + life) return;
        var f = Object.assign({}, o), p = (t - s0) / life;
        f.x = o.x * U; f.y = o.y * V;
        if (o.from) { f.fx = o.from[0] * U; f.fy = o.from[1] * V; }
        if (o.pts) f.pts = o.pts.map(function (q) { return [q[0] * U, q[1] * V]; });
        if (o.col === 'spot' || o.col === 'muted') f.col = C[o.col];
        list.push(function (D) { D.fx(type, f, p); });
      },
      // v1.130.0 helpers for the Places and combo loops: a coloured square, a ring (r in tiles), a label, a faded bug (where it
      // would be without the rule), a tunnel hole, bridge planks, a gate tag (shut: a red bar)
      sq: function (x, y, col, a, w, h) { flat++; list.push(function () { g.globalAlpha = a == null ? 0.45 : a; g.fillStyle = col; g.fillRect((x - (w || 1) / 2) * U, (y - (h || 1) / 2) * V, (w || 1) * U, (h || 1) * V); g.globalAlpha = 1; }); },
      ring: function (x, y, r, col, dash, a) { list.push(function () { g.globalAlpha = a == null ? 0.85 : a; g.strokeStyle = col; g.lineWidth = 2; if (dash) g.setLineDash([6, 4]); g.beginPath(); g.arc(x * U, y * V, r * Z, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }); },
      label: function (x, y, text, col) { if (!text) return; list.push(function () { g.font = '700 11px ' + (C.font || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(text, x * U, y * V); g.fillStyle = col || C.fg; g.fillText(text, x * U, y * V); }); },
      ghost: function (k, x, a, y) { list.push(function (D) { g.globalAlpha = a; D.bug(bugObj(k, x * U / Z, (y != null ? y : R) * V / Z, {})); g.globalAlpha = 1; }); },
      // v1.140.1 a special square with the board's own art (ART.place), centred on (x, y), one road-row high
      place: function (kd, x, y, o) { var z = Math.min(U, V); o = Object.assign({ T: t, rm: ART.reduced() }, o || {}); list.push(function () { ART.place(g, kd, x * U - z / 2, y * V - z / 2, z, o); }); },
      elder: function (x, y) { list.push(function () { ART.elder(g, x * U, y * V, 16); }); },
      base: function (k, x, y) { list.push(function () { if (ART.base) ART.base(g, k, x * U, y * V, 44); }); },   // v1.135.0 under the tower
      // v1.140.2 the board's own Pepper cloud, aura ring and rain zone (one drawer each in ui/board.js)
      cloud: function (x, y, w, a) { list.push(function () { ART.cloud(g, x * U, y * V, w * Z, a, ART.reduced() ? 0 : t * 0.4, ART.reduced()); }); },
      aura: function (ak, x, y, r, elder) { list.push(function () { ART.aura(g, ak, x * U, y * V, r * Z, elder, Math.max(6, Z * 0.17)); }); },
      zone: function (kd, x0, y0, x1, y1) { list.push(function () { ART.place(g, kd, x0 * U, y0 * V, Z, { w: (x1 - x0) * U / Z, h: (y1 - y0) * V / Z }); }); },
      web: function (x, y, a) {
        list.push(function () {
          g.strokeStyle = 'rgba(120,120,112,' + (0.8 * a) + ')'; g.lineWidth = 1;
          for (var i = 0; i < 6; i++) { var an = i * Math.PI / 3; g.beginPath(); g.moveTo(x * U, y * V); g.lineTo(x * U + Math.cos(an) * Z * 0.45, y * V + Math.sin(an) * Z * 0.45); g.stroke(); }
          g.beginPath(); g.arc(x * U, y * V, Z * 0.28, 0, 7); g.stroke();
        });
      }
    };
    anim.f(A, t, W);
    ART.scene(g, Z, t, st, function (D) { list.forEach(function (fn) { g.save(); fn(D); g.restore(); }); });
  }

  // ---- open, back, close
  function onKey(e) {
    if (!el || el.hidden) return;
    e.stopPropagation();                  // the game's keys (P, Esc, Space, 2) stay off while the Library is open
    if (e.key === 'Escape') { e.preventDefault(); goBack(); }
  }
  function setInert(on) { ['header.bar', '#bp', '#home'].forEach(function (q) { var n = document.querySelector(q); if (n) n.inert = on; }); }
  function openLib(o) {
    o = o || {};
    if (!el) build();
    back0 = document.activeElement;
    el.hidden = false; setInert(true); document.documentElement.classList.add('lib-open');
    direct = !!(o.tower || o.bug || o.combo || o.place || o.base);
    if (o.tower) card('tower', o.tower); else if (o.bug) card('bug', o.bug); else if (o.combo) card('combo', o.combo); else if (o.place) card('place', o.place); else if (o.base) card('base', o.base); else { tab = o.tab || tab; list(); el.querySelector('#lib-back').focus({ preventScroll: true }); }
  }
  function goBack() { if (view && view.card && !direct) list(); else close(); }
  function close() {
    stop(); if (!el) return;
    el.hidden = true; setInert(false); document.documentElement.classList.remove('lib-open'); view = null;
    var f = back0 && document.contains(back0) && !back0.disabled && back0.offsetParent !== null ? back0 : document.getElementById('go');
    if (f && f.focus) f.focus({ preventScroll: true });
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', function () { if (anim && cv) { size(); if (ART.reduced()) paint(anim.still); } });
  window.BugPathLib = {
    open: openLib, close: close, back: goBack,
    get isOpen() { return !!(el && !el.hidden); }, get view() { return view; }, get animating() { return !!raf; }, get frames() { return frames; }, get still() { return anim ? anim.still : null; }, get flat() { return flat; },
    hasLoop: function (k) { return !!comboAnim(k); },   // v1.140.2 the drift e2e: every combo id has its own loop
    hitsBox: hitsBox, disWhy: disWhy, bugWorld: BUG_WORLD, places: PLACES, placeStages: placeStages, placeWorld: placeWorld, changes: changes, beat: beat, icon: iconCanvas,   // icon: the next-wave list's bug drawings (v1.116.0)
    paintAt: function (t) { if (!anim) return false; var a = anim; stop(); anim = a; paint(t); return true; }   // tests and shots: one frame at t
  };
})();
