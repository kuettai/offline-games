// Pip Swirl engine: orbs, the drag, sets and cascades, damage, foes and their dials, heroes and skills.
// Pure logic, no DOM. Browser: window.PipSwirl. Node: module.exports (tests, tools/pipswirl-sim.js).
// A battle state is plain JSON (saved mid-fight). Its random numbers come from st.r (mulberry32), so a
// saved fight plays on the same. Rules: games/pipswirl/README.md.
(function (root) {
  'use strict';
  var KINDS = ['E', 'W', 'L', 'S', 'M', 'H'];
  var NAME = { E: 'Ember', W: 'Wave', L: 'Leaf', S: 'Sun', M: 'Moon', H: 'Heart', X: 'Stone', '#': 'Hedge' };
  // Ember > Leaf > Wave > Ember; Sun and Moon beat each other. "Loses to" (x0.5) only in the 3-cycle.
  var BEATS = { E: 'L', L: 'W', W: 'E', S: 'M', M: 'S' };
  function elemX(a, d) {
    if (BEATS[a] === d) return 2;
    if (BEATS[d] === a && a !== 'S' && a !== 'M') return 0.5;
    return 1;
  }
  // ---- random numbers (mulberry32 on a state object) ----
  function rnd(o) {
    o.r = (o.r + 0x6D2B79F5) | 0;
    var t = o.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }

  // ---- heroes (15, 3 per element; earned, never rolled) ----
  // lead: [type, tier 1, tier 2, words]. act: [type, turns at Lv 1, words]. Lv 2: active -1 turn. Lv 3: -1 more, leader tier 2.
  var HEROES = {
    cinder: { name: 'Cinder', animal: 'fox kit', k: 'E', atk: 30, hp: 120, lead: ['elem', 1.3, 1.5, 'Ember heroes hit \u00d7{v}'], act: ['kindle', 6, 'Every Heart turns Ember'], earn: 'Start' },
    coalby: { name: 'Coalby', animal: 'badger', k: 'E', atk: 28, hp: 130, lead: ['combo6', 1.3, 1.5, 'A 6+ combo turn: all hit \u00d7{v}'], act: ['rowTop', 7, 'Top row turns Ember'], earn: 'Recruit: 40 Ember' },
    flint: { name: 'Flint', animal: 'salamander', k: 'E', atk: 33, hp: 110, lead: ['pairEL', 1.2, 1.35, 'Ember and Leaf heroes hit \u00d7{v}'], act: ['flare', 8, 'Ember blast: 6\u00d7 attack on the aimed foe'], earn: 'Ember Trial, first clear' },
    ripple: { name: 'Ripple', animal: 'otter', k: 'W', atk: 28, hp: 120, lead: ['heal', 1.5, 2, 'Heart heals \u00d7{v}, team HP +10%'], act: ['rowBot', 7, 'Bottom row turns Wave'], earn: 'Start' },
    brine: { name: 'Brine', animal: 'crab', k: 'W', atk: 26, hp: 140, lead: ['guard', 0.9, 0.8, 'Foe hits on the team \u00d7{v}'], act: ['wash', 5, 'Stone, hidden and burr orbs turn Wave'], earn: 'Wave Trial, first clear' },
    misty: { name: 'Misty', animal: 'heron', k: 'W', atk: 31, hp: 115, lead: ['elem', 1.3, 1.5, 'Wave heroes hit \u00d7{v}'], act: ['rain', 6, '6 orbs turn Wave'], earn: 'Recruit: 40 Wave' },
    sprout: { name: 'Sprout', animal: 'sprout pip', k: 'L', atk: 26, hp: 120, lead: ['time', 1, 2, 'Every drag +{s} s (Calm, Tap: +{n} steps)'], act: ['still', 5, 'Next drag +3 s (Calm, Tap: +8 steps)'], earn: 'Start' },
    tansy: { name: 'Tansy', animal: 'hedgehog', k: 'L', atk: 30, hp: 120, lead: ['elem', 1.3, 1.5, 'Leaf heroes hit \u00d7{v}'], act: ['colLeft', 6, 'Left column turns Leaf'], earn: 'Straight Maze, first clear' },
    moss: { name: 'Moss', animal: 'tortoise', k: 'L', atk: 24, hp: 150, lead: ['hp', 1.15, 1.25, 'Team HP \u00d7{v}'], act: ['mend', 8, 'Heal 30% of team HP'], earn: 'Bramble, first clear' },
    glint: { name: 'Glint', animal: 'sun bird', k: 'S', atk: 34, hp: 115, lead: ['pairSM', 1.2, 1.35, 'Sun and Moon heroes hit \u00d7{v}'], act: ['fresh', 6, 'A new board'], earn: 'Meadow, first clear' },
    goldie: { name: 'Goldie', animal: 'lion cub', k: 'S', atk: 32, hp: 125, lead: ['wide', 1.5, 1.8, 'Sets of 5+ hit \u00d7{v}'], act: ['sunburst', 6, 'Every Moon orb turns Sun'], earn: 'Lantern Path, first clear' },
    lumen: { name: 'Lumen', animal: 'firefly', k: 'S', atk: 29, hp: 115, lead: ['step', 0.3, 0.35, 'Each combo after the 1st adds {v} (not 0.25)'], act: ['spark', 7, 'This turn counts 1 more combo'], earn: 'Notice Board: all 18 quests' },
    dusk: { name: 'Dusk', animal: 'owl', k: 'M', atk: 32, hp: 120, lead: ['dial', 1, 2, 'Each wave: foes wait {v} more turn{s}'], act: ['hush', 8, 'Every foe waits 1 more turn'], earn: 'Brook, first clear' },
    sable: { name: 'Sable', animal: 'cat', k: 'M', atk: 31, hp: 115, lead: ['elem', 1.3, 1.5, 'Moon heroes hit \u00d7{v}'], act: ['swapHM', 5, 'Hearts and Moons swap'], earn: 'Moon Pool, first clear' },
    hollow: { name: 'Hollow', animal: 'raccoon', k: 'M', atk: 30, hp: 125, lead: ['boss', 1.25, 1.4, 'All hit bosses \u00d7{v}'], act: ['nightfall', 10, 'Moon blast: 5\u00d7 attack on every foe'], earn: 'Boss Rush, first clear' }
  };
  var ORDER = ['cinder', 'coalby', 'flint', 'ripple', 'brine', 'misty', 'sprout', 'tansy', 'moss', 'glint', 'goldie', 'lumen', 'dusk', 'sable', 'hollow'];
  var START = ['cinder', 'ripple', 'sprout'];
  var TIME = { s: [2, 3], n: [5, 8] };     // Sprout's lead: +s seconds (Timer), +n steps (Calm, Tap), tier 1 / 2
  var STILL = { s: 3, n: 8 };              // Sprout's active
  function leadV(id, lv) { var L = HEROES[id].lead; return lv >= 3 ? L[2] : L[1]; }
  function leadText(id, lv) {
    var L = HEROES[id].lead, t = lv >= 3 ? 1 : 0, v = leadV(id, lv);
    return L[3].replace('{v}', String(v)).replace('{s}', L[0] === 'time' ? TIME.s[t] : (v > 1 ? 's' : '')).replace('{n}', TIME.n[t]);
  }
  function actTurns(id, lv) { return Math.max(2, HEROES[id].act[1] - (Math.min(3, lv || 1) - 1)); } // Lv 4 (Bloom) keeps Lv 3 turns
  // What each level gives one hero: [{ lv, turns, lead (words), v, tier }]. Attack and HP never change.
  function levels(id) { return [1, 2, 3].map(function (lv) { return { lv: lv, turns: actTurns(id, lv), lead: leadText(id, lv), v: leadV(id, lv), tier: lv >= 3 ? 2 : 1 }; }); }

  // Kin (ps-kin.js): Fur, Wing or Hardy; 3 of one kin turn on its bond, read like a team skill, on top of TS_MAX.
  var Kin = typeof module !== 'undefined' && module.exports ? require('./ps-kin.js') : root.PSKin;
  // ---- team skills: small bonuses for heroes that fight together ----
  // need: { ids } (named heroes), { pair: [k, k] } (one hero of each kind), { same: 3 } (3 heroes of one kind),
  // { elems: 4 } (4 different kinds). Effects: secs/steps (drag time), heal (x), drop (that orb kind drops a bit more),
  // hp (team HP x), shell (Shell breaks at 1 combo fewer), combo5 (a turn with 5+ combos counts 1 more), packX (the 3 heroes hit x), kinds4 (a turn with sets of 4+ kinds: all hit x), guard (foe hits x).
  // At most TS_MAX are on: the first ones in this list. They never hit for you: they only help a good drag.
  var TS_MAX = 2;
  var TEAM_SKILLS = [
    { id: 'hearth', name: 'Hearth', need: { ids: ['cinder', 'coalby'] }, says: 'Team HP +5%', fx: { hp: 1.05 } },
    { id: 'tide', name: 'Tide Pool', need: { ids: ['ripple', 'brine'] }, says: 'Foe hits \u00d70.95', fx: { guard: 0.95 } },
    { id: 'grove', name: 'Deep Roots', need: { ids: ['sprout', 'moss'] }, says: 'Shell foes take full damage from 4 combos (not 5)', fx: { shell: 1 } },
    { id: 'pack', name: 'Pack', need: { same: 3 }, says: 'Those 3 heroes hit \u00d71.05 on drags', fx: { packX: 1.05 } },
    { id: 'twilight', name: 'Twilight', need: { pair: ['S', 'M'] }, says: 'A turn with 5+ combos counts 1 more', fx: { combo5: 1 } },
    { id: 'rainbow', name: 'Rainbow', need: { elems: 4 }, says: 'A turn with sets of 4+ kinds: all hit \u00d71.1', fx: { kinds4: 1.1 } },
    { id: 'steam', name: 'Steam', need: { pair: ['E', 'W'] }, says: '+1 s drag (Calm, Tap: +2 steps)', fx: { secs: 1, steps: 2 } },
    { id: 'bloom', name: 'Rain Garden', need: { pair: ['W', 'L'] }, says: 'Heart heals \u00d71.1', fx: { heal: 1.1 } },
    { id: 'wildfire', name: 'Wildfire', need: { pair: ['E', 'L'] }, says: 'Ember orbs drop a bit more', fx: { drop: 'E' } }
  ];
  function teamSkill(id) { for (var i = 0; i < TEAM_SKILLS.length; i++) if (TEAM_SKILLS[i].id === id) return TEAM_SKILLS[i]; return Kin.bond(id); }
  // 'Ember + Wave', 'Cinder + Coalby', '3 of one element', '4 elements'.
  function needText(s) {
    var n = s.need;
    if (s.kin) return Kin.NEED + ' ' + Kin.NAMES[s.kin] + ' heroes';
    if (n.ids) return n.ids.map(function (h) { return HEROES[h].name; }).join(' + ');
    if (n.pair) return NAME[n.pair[0]] + ' + ' + NAME[n.pair[1]];
    if (n.same) return n.same + ' heroes of one element';
    return n.elems + ' different elements';
  }
  // The team skills a team (hero ids) turns on, in list order, at most TS_MAX.
  function teamSkillsOf(ids) {
    ids = (ids || []).filter(function (h) { return HEROES[h]; });
    var ks = ids.map(function (h) { return HEROES[h].k; }), cnt = {};
    ks.forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; });
    var on = TEAM_SKILLS.filter(function (s) {
      var n = s.need;
      if (n.ids) return n.ids.every(function (h) { return ids.indexOf(h) >= 0; });
      if (n.pair) return ks.indexOf(n.pair[0]) >= 0 && ks.indexOf(n.pair[1]) >= 0;
      if (n.same) return Object.keys(cnt).some(function (k) { return cnt[k] >= n.same; });
      return Object.keys(cnt).length >= n.elems;
    });
    var out = on.slice(0, TS_MAX).map(function (s) { return s.id; }), kb = Kin.bondOf(ids);
    return kb ? out.concat([kb]) : out;
  }
  // The kind 3+ heroes share (for Pack), or ''.
  function packKind(team) { var c = {}, out = ''; team.forEach(function (t) { c[t.k] = (c[t.k] || 0) + 1; if (c[t.k] >= 3) out = t.k; }); return out; }
  // Bloom passives (ps-bloom.js) are read here too: st.bp, one id for each Lv 4 hero on the team.
  function bloomMod() { return typeof module !== 'undefined' && module.exports ? require('./ps-bloom.js') : root.PSBloom; }
  function rushMod() { return typeof module !== 'undefined' && module.exports ? require('./ps-rush.js') : root.PSRush; }
  function fxOf(id) { return teamSkill(id) || (id.indexOf('bloom:') === 0 && bloomMod() ? bloomMod().get(id) : null); }
  function tsFx(st, key) { var out = []; (st.ts || []).concat(st.bp || []).forEach(function (id) { var s = fxOf(id); if (s && s.fx[key] != null) out.push(s.fx[key]); }); return out; }
  function tsMul(st, key) { return tsFx(st, key).reduce(function (a, v) { return a * v; }, 1); }
  function tsSum(st, key) { return tsFx(st, key).reduce(function (a, v) { return a + v; }, 0); }
  // The refill list: each kind 5 times, a boosted kind 6 times (1/6 -> 6/31 with 6 kinds). Fresh boards do not change.
  function dropList(kinds, boost) {
    var out = []; kinds.forEach(function (k) { for (var i = 0; i < 5; i++) out.push(k); });
    boost.forEach(function (k) { if (kinds.indexOf(k) >= 0) out.push(k); });
    return out;
  }

  // ---- foes (base numbers: stage 2 of the design) ----
  var FOES = {
    moth: { name: 'Ash Moth', k: 'E', hp: 600, hit: 45, dial: 2, trick: '' },
    toad: { name: 'Puddle Toad', k: 'W', hp: 900, hit: 60, dial: 3, trick: '' },
    snail: { name: 'Thorn Snail', k: 'L', hp: 1100, hit: 50, dial: 3, trick: 'shell' },
    wasp: { name: 'Glare Wasp', k: 'S', hp: 700, hit: 70, dial: 2, trick: 'glare' },
    bat: { name: 'Shade Bat', k: 'M', hp: 800, hit: 55, dial: 2, trick: 'mend' },
    gloom: { name: 'Old Gloom', k: 'M', hp: 4200, hit: 90, dial: 2, trick: 'fog', boss: 1 },
    beetle: { name: 'Burr Beetle', k: 'L', hp: 1000, hit: 55, dial: 3, trick: 'burr' },
    crab: { name: 'Prism Crab', k: 'W', hp: 1000, hit: 60, dial: 3, trick: 'prism' },
    frog: { name: 'Foam Frog', k: 'E', hp: 800, hit: 50, dial: 2, trick: 'bubble' },
    cricket: { name: 'Tick Cricket', k: 'S', hp: 800, hit: 60, dial: 2, trick: 'hurry' }
  };
  var TRICK = {
    shell: 'Shell: takes \u00bd damage unless the turn has 5+ combos.',
    glare: 'Glare: when it strikes, 3 orbs turn to Stone for 1 turn.',
    mend: 'Mend: when it strikes, it heals another foe 15%.',
    fog: 'Fog: every 2nd strike hides 6 orbs for your next drag.',
    burr: 'Burr: each strike puts a burr on 2 orbs. Moving onto a burr ends your drag there. A burr orb cannot be picked up; it goes when it pops.',
    prism: 'Prism: drags hurt it only on a turn with sets of 3 or more kinds (Hearts do not count). Skills hurt it as usual.',
    bubble: 'Bubble: the first 4 hits on it only pop its bubble.',
    hurry: 'Hurry: while it stands, drags are 1 s shorter (Calm, Tap: 4 steps fewer).'
  };
  var FURY = 1.15;  // a boss hits 15% harder each strike, so stalling does not work
  var RULE = { shell: 5, mend: 0.15, glare: 3, fog: 6, burr: 2, prism: 3, bubble: 4, hurry: 1, hurryN: 4 };

  // ---- places: 8 stages on the hill and 8 places you build ----
  // hpf / hitf: foe HP and hit as a share of the base numbers; dl: turns added to every foe dial there
  // (tuned with tools/pipswirl-sim.js and its human-like player, see tools/pipswirl-bot.js).
  var STAGES = [
    { id: 's1', name: 'Meadow', shard: 'L', today: 6, kinds: 4, par: 7, hpf: 0.35, hitf: 1.0, waves: [['moth'], ['toad', 'moth']], first: { hero: 'glint' }, opens: [] },
    { id: 's2', name: 'Brook', shard: 'W', today: 6, kinds: 6, par: 12, hpf: 0.25, hitf: 1.6, waves: [['toad'], ['moth', 'toad'], ['toad', 'toad']], first: { hero: 'dusk' }, opens: ['trialL'] },
    { id: 's3', name: 'Mill', shard: 'E', today: 8, kinds: 6, par: 13, hpf: 0.2, hitf: 1.8, waves: [['moth', 'toad'], ['toad', 'toad'], ['moth', 'moth', 'toad']], first: { crest: 1 }, opens: ['trialW', 'board'] },
    { id: 's4', name: 'Bramble', shard: 'L', today: 8, kinds: 6, par: 15, hpf: 0.2, hitf: 2.8, waves: [['snail'], ['moth', 'snail'], ['toad', 'snail']], first: { hero: 'moss' }, opens: ['trialE'] },
    { id: 's5', name: 'Lantern Path', shard: 'G', today: 10, kinds: 6, par: 11, hpf: 0.22, hitf: 2.4, waves: [['wasp'], ['moth', 'wasp'], ['wasp', 'toad']], first: { hero: 'goldie' }, opens: ['maze'] },
    { id: 's6', name: 'Cloud Steps', shard: 'E', today: 10, kinds: 6, par: 13, hpf: 0.17, hitf: 2.4, waves: [['moth', 'moth', 'toad'], ['toad', 'snail', 'moth'], ['wasp', 'moth', 'toad']], first: { crest: 1 }, opens: ['trialG'] },
    { id: 's7', name: 'Moon Pool', shard: 'W', today: 12, kinds: 6, par: 12, hpf: 0.23, hitf: 2.8, waves: [['bat'], ['toad', 'bat'], ['bat', 'moth', 'toad']], first: { hero: 'sable' }, opens: ['gate'] },
    { id: 's8', name: 'Sun Peak', shard: 'G', today: 12, kinds: 6, par: 16, hpf: 0.32, hitf: 1.6, waves: [['wasp', 'bat'], ['moth', 'toad', 'snail'], ['gloom']], first: { crest: 2 }, opens: ['rush'] }
  ];
  // only: hero elements allowed (Trials). heal: the kinds whose sets heal (Trials have no Heart orbs).
  // daily: the first win today; 'pick' = 10 or 12 of the kind you chose on the place card.
  var PLACES = [
    { id: 'trialL', name: 'Leaf Trial', after: 's2', cost: { L: 25 }, only: ['L'], heal: ['L'], kinds: ['E', 'W', 'L', 'S', 'M'], hpf: 0.27, hitf: 2.7, waves: [['toad'], ['toad', 'toad'], ['toad', 'moth']], par: 12, first: { crest: 2 }, daily: { L: 10 },
      twist: 'No Heart orbs. Only Leaf sets heal.', team: 'Leaf heroes only' },
    { id: 'trialW', name: 'Wave Trial', after: 's3', cost: { W: 25 }, only: ['W'], heal: ['W'], kinds: ['E', 'W', 'L', 'S', 'M'], hpf: 0.45, hitf: 4.3, waves: [['moth'], ['moth', 'moth'], ['moth', 'toad']], par: 12, first: { crest: 2, hero: 'brine' }, daily: { W: 10 },
      twist: 'No Heart orbs. Only Wave sets heal.', team: 'Wave heroes only' },
    { id: 'board', name: 'Notice Board', after: 's3', cost: { L: 15, W: 15 }, quests: true, first: {}, daily: { pick: 5 },
      twist: 'Puzzle quests: one drag, one goal, no foes.', team: 'Any' },
    { id: 'trialE', name: 'Ember Trial', after: 's4', cost: { E: 25 }, only: ['E'], heal: ['E'], kinds: ['E', 'W', 'L', 'S', 'M'], hpf: 0.35, hitf: 4.6, waves: [['snail'], ['snail', 'snail'], ['snail', 'toad']], par: 12, first: { crest: 2, hero: 'flint' }, daily: { E: 10 },
      twist: 'No Heart orbs. Only Ember sets heal.', team: 'Ember heroes only' },
    { id: 'maze', name: 'Straight Maze', after: 's5', cost: { W: 20, L: 20 }, kinds: KINDS, diag: false, hedges: [7, 10, 19, 22], hpf: 0.16, hitf: 1.5, waves: [['toad', 'moth'], ['snail', 'wasp'], ['toad', 'toad', 'moth']], par: 16, first: { crest: 2, hero: 'tansy' }, daily: { W: 8 },
      twist: 'No diagonal moves. 4 hedges block orbs and lines.', team: 'Any' },
    { id: 'trialG', name: 'Glow Trial', after: 's6', cost: { G: 25 }, only: ['S', 'M'], heal: ['S', 'M'], kinds: ['E', 'W', 'L', 'S', 'M'], hpf: 0.4, hitf: 5.0, waves: [['moth', 'toad'], ['bat', 'snail'], ['wasp', 'toad', 'moth']], par: 12, first: { crest: 2 }, daily: { G: 10 },
      twist: 'No Heart orbs. Sun and Moon sets heal.', team: 'Sun and Moon heroes only' },
    { id: 'gate', name: 'Moon Gate', after: 's7', cost: { E: 20, W: 20, L: 20, G: 20 }, kinds: KINDS, weekly: true, hpf: 0.28, hitf: 3.2, waves: [['moth', 'wasp'], ['toad', 'bat'], ['snail', 'moth', 'toad']], par: 13, first: {}, daily: { pick: 10 }, week: { crest: 2 },
      twist: 'A new rule every week, from Monday.', team: 'Any' },
    { id: 'rush', name: 'Boss Rush', after: 's8', cost: { E: 30, G: 30 }, kinds: KINDS, hpf: 0.33, hitf: 1.8, hpx: 1.3, big: { snail: 2.4 }, bossIds: ['snail'], waves: [['gloom'], ['snail', 'snail'], ['gloom']], par: 18, first: { crest: 3, hero: 'hollow' }, daily: { pick: 12 },
      twist: '3 bosses in a row. Bosses hit 15% harder each strike.', team: 'Any' }
  ];
  // Steep paths ('s4h'), one per hill stage: ps-steep.js builds them from the stages.
  var Steep = typeof module !== 'undefined' && module.exports ? require('./ps-steep.js') : root.PSSteep;
  var STEEP_SET = Steep.SET, STEEP = Steep.build(STAGES, KINDS);
  // Places other modules add that are not built and not on the hill (the Bloom fight, ps-bloom.js).
  var EXTRA = [];
  // Moon Gate: the week (Monday, local date) picks one, in turn.
  var RULES = [
    { id: 'stone', name: 'Stone Rain', says: 'Each foe strike turns 3 orbs to Stone.' },
    { id: 'small', name: 'Small Board', says: 'The board is 5 \u00d7 4. Foes have 70% HP.' },
    { id: 'fog', name: 'Fog Week', says: 'Every 3rd turn, 6 orbs are hidden.' },
    { id: 'mirror', name: 'Mirror', says: 'Foe elements flip: Ember foes become Wave, Wave become Leaf, Leaf become Ember, Sun and Moon swap.' },
    { id: 'big', name: 'Big Sets', says: 'Only sets of 4 or more count. Foes have a quarter of their HP.' },
    { id: 'two', name: 'Two Leaders', says: 'Slots 1 and 2 both lead.' }
  ];
  var MIRROR = { E: 'W', W: 'L', L: 'E', S: 'M', M: 'S' };
  function place(id) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i];
    for (i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i];
    for (i = 0; i < EXTRA.length; i++) if (EXTRA[i].id === id) return EXTRA[i];
    for (i = 0; i < STEEP.length; i++) if (STEEP[i].id === id) return STEEP[i];
    return null;
  }
  function isStage(id) { return /^s[1-8]$/.test(id); }

  // ---- the board ----
  // b: { w, h, c: kinds (row by row), f: 1 = hidden (Fog) }. '#' is a hedge (never moves), 'X' is Stone.
  function idx(b, r, c) { return r * b.w + c; }
  function live(k) { return k !== 'X' && k !== '#' && k != null; }
  // Would kind k at i make a line of 3 with what is already left of it / above it (for a fresh board)?
  function makesLine(b, i, k) {
    var r = (i / b.w) | 0, c = i % b.w;
    if (c >= 2 && b.c[i - 1] === k && b.c[i - 2] === k) return true;
    if (r >= 2 && b.c[i - b.w] === k && b.c[i - 2 * b.w] === k) return true;
    return false;
  }
  function makesAny(b, i, k) { // any line through i (all 4 sides), for refills that must not make lines
    var r = (i / b.w) | 0, c = i % b.w, w = b.w, h = b.h, n, a;
    n = 1; for (a = c - 1; a >= 0 && b.c[r * w + a] === k; a--) n++; for (a = c + 1; a < w && b.c[r * w + a] === k; a++) n++; if (n >= 3) return true;
    n = 1; for (a = r - 1; a >= 0 && b.c[a * w + c] === k; a--) n++; for (a = r + 1; a < h && b.c[a * w + c] === k; a++) n++; return n >= 3;
  }
  function fresh(w, h, kinds, o, hedges) {
    var b = { w: w, h: h, c: [], f: [], g: [] };
    for (var i = 0; i < w * h; i++) {
      b.f[i] = 0; b.g[i] = 0;
      if (hedges && hedges.indexOf(i) >= 0) { b.c[i] = '#'; continue; }
      var opts = kinds.filter(function (k) { return !makesLine(b, i, k); });
      b.c[i] = opts[(rnd(o) * opts.length) | 0];
    }
    return b;
  }
  // Every set: 3+ of one kind in a row or column; touching lines of one kind join (4-way) into one set.
  function sets(b) {
    var w = b.w, h = b.h, n = w * h, m = [], r, c, i, v, out = [], seen = [];
    for (r = 0; r < h; r++) for (c = 0; c + 2 < w; c++) { i = r * w + c; v = b.c[i]; if (live(v) && b.c[i + 1] === v && b.c[i + 2] === v) m[i] = m[i + 1] = m[i + 2] = 1; }
    for (c = 0; c < w; c++) for (r = 0; r + 2 < h; r++) { i = r * w + c; v = b.c[i]; if (live(v) && b.c[i + w] === v && b.c[i + 2 * w] === v) m[i] = m[i + w] = m[i + 2 * w] = 1; }
    for (i = 0; i < n; i++) {
      if (!m[i] || seen[i]) continue;
      v = b.c[i]; var st = [i], cells = []; seen[i] = 1;
      while (st.length) {
        var j = st.pop(); cells.push(j); var rr = (j / w) | 0, cc = j % w;
        var nb = [rr > 0 ? j - w : -1, rr < h - 1 ? j + w : -1, cc > 0 ? j - 1 : -1, cc < w - 1 ? j + 1 : -1];
        for (var q = 0; q < 4; q++) { var k = nb[q]; if (k >= 0 && m[k] && !seen[k] && b.c[k] === v) { seen[k] = 1; st.push(k); } }
      }
      cells.sort(function (a, z) { return a - z; });
      out.push({ k: v, cells: cells, n: cells.length });
    }
    // Pop order: top to bottom, then left to right (the first cell of each set).
    out.sort(function (a, z) { return a.cells[0] - z.cells[0]; });
    return out;
  }
  function adj(b, i, j, diag) {
    if (i === j || j < 0 || j >= b.w * b.h) return false;
    var dr = Math.abs(((i / b.w) | 0) - ((j / b.w) | 0)), dc = Math.abs((i % b.w) - (j % b.w));
    if (dr > 1 || dc > 1) return false;
    if (!diag && dr && dc) return false;
    return b.c[j] !== '#';
  }
  function gl(b) { if (!b.g) b.g = b.c.map(function () { return 0; }); return b.g; } // older saves have no b.g
  function swap(b, i, j) { var t = b.c[i]; b.c[i] = b.c[j]; b.c[j] = t; t = b.f[i]; b.f[i] = b.f[j]; b.f[j] = t; var g = gl(b); t = g[i]; g[i] = g[j]; g[j] = t; }
  // Pop, fall, refill until no set is left (kinds null: no new orbs, the cells stay empty; quests).
  // In a fight (kinds given), a set of 5+ leaves one Gleam orb of its kind on its last cell (lowest, then rightmost).
  // s.gm: Gleam orbs in the set (each counts as 2 orbs for the hit and the heal). Hedges split a column: orbs above a hedge rest on it, and the
  // cells under a hedge refill from the hedge down. Returns the passes (for the show) and every set.
  function settle(b, o, kinds) {
    var passes = [], all = [], g = gl(b);
    for (var guard = 0; guard < 40; guard++) {
      var ss = sets(b); if (!ss.length) break;
      ss.forEach(function (s) {
        all.push(s); s.gm = s.cells.filter(function (i) { return g[i]; }).length;
        s.cells.forEach(function (i) { b.c[i] = null; b.f[i] = 0; g[i] = 0; });
        if (kinds && s.n >= 5) { var keep = s.cells[s.cells.length - 1]; b.c[keep] = s.k; g[keep] = 1; s.gleam = keep; }
      });
      var falls = [], adds = [];
      for (var c = 0; c < b.w; c++) {
        var r = b.h - 1;
        while (r >= 0) {
          var bot = r; while (bot >= 0 && b.c[bot * b.w + c] === '#') bot--; // skip hedges
          if (bot < 0) break;
          var top = bot; while (top - 1 >= 0 && b.c[(top - 1) * b.w + c] !== '#') top--;
          // segment rows top..bot
          var wr = bot;
          for (var rr = bot; rr >= top; rr--) {
            var i = rr * b.w + c;
            if (b.c[i] != null) { if (wr !== rr) { var to = wr * b.w + c; b.c[to] = b.c[i]; b.f[to] = b.f[i]; g[to] = g[i]; b.c[i] = null; b.f[i] = 0; g[i] = 0; falls.push({ from: i, to: to }); } wr--; }
          }
          var hole = wr - top + 1;
          for (; wr >= top; wr--) { var ni = wr * b.w + c; b.f[ni] = 0; g[ni] = 0; if (!kinds) { b.c[ni] = null; continue; } b.c[ni] = kinds[(rnd(o) * kinds.length) | 0]; adds.push({ i: ni, k: b.c[ni], drop: hole }); }
          r = top - 1;
        }
      }
      passes.push({ sets: ss, falls: falls, adds: adds, after: b.c.slice(), afterG: g.slice() });
    }
    return { passes: passes, sets: all };
  }

  // ---- a battle ----
  function teamOf(list) { // list: [{ id, lv }]
    return list.filter(function (t) { return t && HEROES[t.id]; }).map(function (t) {
      var h = HEROES[t.id], lv = Math.max(1, Math.min(4, t.lv | 0 || 1)), mx = actTurns(t.id, lv);
      return { id: t.id, k: h.k, atk: h.atk, hp: h.hp, lv: lv, act: h.act[0], max: mx, cd: mx };
    });
  }
  function leadsOf(team, two) {
    var L = [];
    (two ? team.slice(0, 2) : team.slice(0, 1)).forEach(function (t) { var d = HEROES[t.id].lead; L.push({ id: t.id, t: d[0], v: t.lv >= 3 ? d[2] : d[1], tier: t.lv >= 3 ? 1 : 0, k: t.k }); });
    return L;
  }
  // A Helper (ps-helper.js picks it): only its leader skill joins, at tier 1, as one more leader. Not a hero on the team.
  function helperLead(L, id) {
    if (!HEROES[id] || L.some(function (l) { return l.id === id; })) return L;
    var d = HEROES[id].lead; return L.concat([{ id: id, t: d[0], v: d[1], tier: 0, k: HEROES[id].k, helper: 1 }]);
  }
  function leadMul(st, type) { var x = 1; st.leads.forEach(function (l) { if (l.t === type) x *= l.v; }); return x; }
  function hasLead(st, type) { return st.leads.some(function (l) { return l.t === type; }); }
  function foeOf(id, P, rule) {
    var f = FOES[id], big = (P.big && P.big[id]) || 1, mx = Math.round(f.hp * P.hpf * big * (P.hpx || 1) * (rule === 'big' ? 0.25 : rule === 'small' ? 0.7 : 1));
    return { id: id, k: rule === 'mirror' ? MIRROR[f.k] : f.k, max: mx, hp: mx, hit: Math.round(f.hit * P.hitf), dial: f.dial + (P.dl || 0), d: f.dial + (P.dl || 0), trick: f.trick,
      boss: !!(f.boss || (P.bossIds && P.bossIds.indexOf(id) >= 0)), strikes: 0 };
  }
  // opts: { place, team: [{ id, lv }], seed, rule (Moon Gate rule id), mode: 'timer'|'calm'|'tap' }
  function newBattle(opts) {
    var P = place(opts.place); if (!P || P.quests) throw new Error('no battle place ' + opts.place);
    var rule = P.weekly ? (opts.rule || 'stone') : '';
    var team = teamOf(opts.team || []);
    if (P.only) team = team.filter(function (t) { return P.only.indexOf(t.k) >= 0; });
    if (!team.length) throw new Error('empty team');
    var kinds = Array.isArray(P.kinds) ? P.kinds.slice() : P.kinds === 4 ? ['E', 'W', 'L', 'H'] : KINDS.slice();
    var ts = Array.isArray(opts.ts) ? opts.ts.filter(function (id) { return teamSkill(id); }).slice(0, TS_MAX + 1) : teamSkillsOf(team.map(function (t) { return t.id; }));
    var st = { v: 1, place: P.id, rule: rule, r: (opts.seed | 0) || 1, team: team, leads: helperLead(leadsOf(team, rule === 'two'), opts.helper), kinds: kinds, ts: ts, helper: HEROES[opts.helper] ? opts.helper : '', date: opts.date || '',
      heal: P.heal || ['H'], diag: P.diag !== false, hedges: P.hedges || [], w: rule === 'small' ? 5 : 6, h: rule === 'small' ? 4 : 5,
      wave: 0, turn: 0, aim: 0, still: 0, spark: 0, fogNext: 0, best: 0, combo8: false, over: '', mode: opts.mode || 'timer' };
    if (opts.rush === 'on' || opts.rush === 'calm') st.rushOn = opts.rush; // Swirl Rush (ps-rush.js), opt-in: off adds nothing
    var BM = bloomMod(); st.bp = BM ? BM.of(team) : [];
    st.own = {}; st.bp.forEach(function (pid) { var x = BM.get(pid); if (x.fx.own) st.own[x.hero] = x.fx.own; if (x.fx.hold) st.hold = 1; });
    st.hpMax = Math.round(team.reduce(function (a, t) { return a + t.hp; }, 0) * leadMul(st, 'hp') * (hasLead(st, 'heal') ? 1.1 : 1) * tsMul(st, 'hp'));
    var dr = tsFx(st, 'drop'); if (dr.length) st.dropK = dr;
    st.pk = tsFx(st, 'packX').length ? packKind(team) : '';
    st.hp = st.hpMax;
    st.b = fresh(st.w, st.h, kinds, st, st.hedges);
    startWave(st);
    return st;
  }
  function startWave(st) {
    var P = place(st.place), add = 0;
    st.leads.forEach(function (l) { if (l.t === 'dial') add += l.v; });
    var ids = P.pick ? P.pick(st, st.wave) : P.waves[st.wave];
    st.foes = ids.map(function (id) { var f = foeOf(id, P, st.rule); if (P.grow) P.grow(f, st.wave, st); f.d += add; return f; });
    st.aim = 0; st.aimSet = 0;
  }
  function alive(st) { return st.foes.filter(function (f) { return f.hp > 0; }); }
  function target(st) { var f = st.foes[st.aim]; if (f && f.hp > 0) return f; return alive(st)[0] || null; }
  // Tap a foe to aim at it (st.aimSet); tap the aimed foe again to go back to smart aim.
  function setAim(st, i) { if (!st.foes[i] || st.foes[i].hp <= 0) return; if (st.aimSet && st.aim === i) st.aimSet = 0; else { st.aim = i; st.aimSet = 1; } }
  function limits(st) {
    var t = 0, s = 0, n = 20;
    st.leads.forEach(function (l) { if (l.t === 'time') { t += TIME.s[l.tier]; s += TIME.n[l.tier]; } });
    if (st.still) { t += STILL.s; s += STILL.n; }
    t += tsSum(st, 'secs'); s += tsSum(st, 'steps');
    var hu = hurry(st);
    return { secs: Math.max(3, 5 + t - (hu ? RULE.hurry : 0)), steps: Math.max(8, n + s - (hu ? RULE.hurryN : 0)) };
  }
  // Tick Cricket stands: drags are 1 s shorter (Calm, Tap: 4 steps fewer).
  function hurry(st) { return (st.foes || []).some(function (f) { return f.hp > 0 && f.trick === 'hurry'; });
  }
  function canPick(st, i) { var k = st.b.c[i]; return !st.over && (live(k) || k === 'X') && !st.b.f[i]; } // Stone can be moved; a hidden or burr orb cannot be picked up
  // Hero hit multiplier from the leaders.
  function leadX(st, h, f, combos) {
    var x = 1;
    st.leads.forEach(function (l) {
      if (l.t === 'elem' && h.k === l.k) x *= l.v;
      else if (l.t === 'pairEL' && (h.k === 'E' || h.k === 'L')) x *= l.v;
      else if (l.t === 'pairSM' && (h.k === 'S' || h.k === 'M')) x *= l.v;
      else if (l.t === 'combo6' && combos >= 6) x *= l.v;
      else if (l.t === 'boss' && f && f.boss) x *= l.v;
    });
    return x;
  }
  function comboX(st, n) {
    var step = 0.25; st.leads.forEach(function (l) { if (l.t === 'step') step = Math.max(step, l.v); });
    return 1 + step * Math.max(0, n - 1);
  }
  // One hit, before rounding: attack x (sets / 3) x combo x element x leaders (x 1/2 for Shell under 5 combos).
  function hitOf(st, h, f, share, n) {
    return h.atk * share * comboX(st, n) * elemX(h.k, f.k) * leadX(st, h, f, n) * (st.pk && h.k === st.pk ? tsMul(st, 'packX') : 1) * (st.boost && st.boost.k === h.k ? st.boost.x : 1) * (st.own && st.own[h.id] || 1) * (st.rushX || 1) *
      (f.trick === 'shell' && !st.shellOff && n < RULE.shell - tsSum(st, 'shell') ? 0.5 : 1);
  }
  // Prism: no damage from drags on a turn with fewer than 3 kinds of attack sets. Bubble: the first 4 hits do 0.
  function shield(st, f, d, dry) {
    if (f.trick === 'prism' && (st.k3 || 0) < RULE.prism) return 0;
    if (f.trick === 'bubble' && (f.pops || 0) < RULE.bubble) { if (!dry) f.pops = (f.pops || 0) + 1; return 0; }
    return d;
  }
  // Smart aim (no foe tapped): one foe for every single hit this turn. 1. a foe this turn beats (most max HP first);
  // 2. else the lowest dial; 3. else the one this turn hurts most. A foe this turn cannot hurt is skipped.
  function smartAim(st, cnt, n, kx) {
    var al = alive(st); if (al.length < 2) return al[0] || null;
    var best = null, bv = -1e9;
    al.forEach(function (f, i) {
      var tot = 0;
      st.team.forEach(function (h) { var one = 0; cnt.forEach(function (s) { if (s.k === h.k && s.n < 5) one += (s.n + (s.gm || 0)) / 3; }); if (one) tot += shield(st, f, Math.round(hitOf(st, h, f, one, n) * kx), true); });
      var v = (tot >= f.hp ? 1e5 + f.max : 0) + (9 - Math.min(9, f.d)) * 1000 + tot / 1000 - i * 1e-6;
      if (tot === 0) v -= 1e7;
      if (v > bv) { bv = v; best = f; }
    });
    return best;
  }
  // The foe a skill blast aims at with no tap: the one it hurts most, then the lowest dial.
  function blastAim(st, h) {
    if (st.aimSet) return target(st);
    var best = null, bv = -1;
    alive(st).forEach(function (f, i) { var v = elemX(h.k, f.k) * 100 + (9 - Math.min(9, f.d)) - i * 0.01; if (v > bv) { bv = v; best = f; } });
    return best;
  }
  function healOf(st, share, n) { return 40 * share * comboX(st, n) * leadMul(st, 'heal') * tsMul(st, 'heal'); }
  function counted(st, s) { return st.rule === 'big' ? s.n >= 4 : true; }
  function cntKind(b, k) { var n = 0; for (var i = 0; i < b.c.length; i++) if (b.c[i] === k) n++; return n; }

  // A skill (before the drag). Returns { ok, says, hits: [{ foe, dmg }] } or { ok: false, why }.
  function skillReady(st, hi) { var h = st.team[hi]; return !!h && !st.over && h.cd === 0; }
  function useSkill(st, hi) {
    var h = st.team[hi]; if (!h) return { ok: false, why: 'none' };
    if (st.over) return { ok: false, why: 'over' };
    if (h.cd > 0) return { ok: false, why: 'wait' };
    var b = st.b, i, n = b.w * b.h, hits = [], changed = [];
    function turnTo(j, k) { if (live(b.c[j]) && b.c[j] !== k) { b.c[j] = k; changed.push(j); } }
    switch (h.act) {
      case 'kindle': for (i = 0; i < n; i++) if (b.c[i] === 'H') turnTo(i, 'E'); break;
      case 'rowTop': for (i = 0; i < b.w; i++) turnTo(i, 'E'); break;
      case 'rowBot': for (i = n - b.w; i < n; i++) turnTo(i, 'W'); break;
      case 'colLeft': for (i = 0; i < n; i += b.w) turnTo(i, 'L'); break;
      case 'rain': {
        var pool = []; for (i = 0; i < n; i++) if (live(b.c[i]) && b.c[i] !== 'W') pool.push(i);
        for (var q = 0; q < 6 && pool.length; q++) { var p = (rnd(st) * pool.length) | 0; turnTo(pool[p], 'W'); pool.splice(p, 1); }
        break;
      }
      case 'wash': for (i = 0; i < n; i++) if (b.c[i] === 'X' || b.f[i]) { b.c[i] = 'W'; b.f[i] = 0; changed.push(i); } break;
      case 'sunburst': for (i = 0; i < n; i++) if (b.c[i] === 'M') turnTo(i, 'S'); break;
      case 'swapHM': for (i = 0; i < n; i++) { if (b.c[i] === 'H') { b.c[i] = 'M'; changed.push(i); } else if (b.c[i] === 'M') { b.c[i] = 'H'; changed.push(i); } } break;
      case 'fresh': st.b = fresh(b.w, b.h, st.kinds, st, st.hedges); for (i = 0; i < n; i++) changed.push(i); break;
      case 'still': st.still = 1; break;
      case 'spark': st.spark = 1; break;
      case 'hush': st.foes.forEach(function (f) { if (f.hp > 0) f.d++; }); break;
      case 'mend': st.hp = Math.min(st.hpMax, st.hp + Math.round(st.hpMax * 0.3)); break;
      case 'flare': case 'nightfall': {
        var mul = h.act === 'flare' ? 6 : 5, tg = h.act === 'flare' ? [blastAim(st, h)] : alive(st);
        tg.forEach(function (f) { if (!f) return; var d = Math.round(h.atk * mul * elemX(h.k, f.k) * leadX(st, h, f, 0)); f.hp = Math.max(0, f.hp - d); hits.push({ foe: st.foes.indexOf(f), dmg: d, hero: hi }); });
        break;
      }
    }
    h.cd = h.max;
    var res = { ok: true, says: HEROES[h.id].act[2], hits: hits, changed: changed, wave: false };
    if (hits.length && !alive(st).length) res.wave = nextWave(st);
    return res;
  }
  function nextWave(st) {
    var P = place(st.place);
    if (st.wave + 1 >= P.waves.length) { st.over = 'won'; return 'won'; }
    st.wave++; if (P.rest && st.wave % P.rest.every === 0) { st.rested = Math.round(st.hpMax * P.rest.heal); st.hp = Math.min(st.hpMax, st.hp + st.rested); } else st.rested = 0;
    startWave(st); return 'next';
  }
  // Stone left from the last strike turns back after the drag that saw it (to a kind that makes no line).
  function unstone(st) {
    var b = st.b, back = [];
    for (var i = 0; i < b.c.length; i++) if (b.c[i] === 'X') {
      var opts = st.kinds.filter(function (k) { b.c[i] = k; var bad = makesAny(b, i, k); b.c[i] = 'X'; return !bad; });
      b.c[i] = (opts.length ? opts : st.kinds)[(rnd(st) * (opts.length || st.kinds.length)) | 0]; back.push(i);
    }
    return back;
  }
  function hide(st, n) {
    var b = st.b, pool = [];
    for (var i = 0; i < b.c.length; i++) if (b.c[i] !== '#' && !b.f[i]) pool.push(i);
    var out = [];
    for (var q = 0; q < n && pool.length; q++) { var p = (rnd(st) * pool.length) | 0; b.f[pool[p]] = 1; out.push(pool[p]); pool.splice(p, 1); }
    return out;
  }
  function burrN(st, n) {
    var b = st.b, pool = [], out = [];
    for (var i = 0; i < b.c.length; i++) if (live(b.c[i]) && !b.f[i]) pool.push(i);
    for (var q = 0; q < n && pool.length; q++) { var p = (rnd(st) * pool.length) | 0; b.f[pool[p]] = 2; out.push(pool[p]); pool.splice(p, 1); }
    return out;
  }
  // Danger: the foes at dial 1 whose hits together would KO the team now. Returns their indexes (empty: no danger).
  function danger(st) {
    if (st.over || !st.foes) return [];
    var guard = foeGuard(st), sum = 0, out = [];
    st.foes.forEach(function (f, i) { if (f.hp > 0 && f.d === 1) { sum += Math.round(f.hit * guard); out.push(i); } });
    return sum >= st.hp && out.length ? out : [];
  }
  function stoneN(st, n) {
    var b = st.b, pool = [], out = [];
    for (var i = 0; i < b.c.length; i++) if (live(b.c[i])) pool.push(i);
    for (var q = 0; q < n && pool.length; q++) { var p = (rnd(st) * pool.length) | 0; b.c[pool[p]] = 'X'; out.push(pool[p]); pool.splice(p, 1); }
    return out;
  }
  // Check a path: path[0] is the orb picked up, each next cell is next to the last (8 ways, or 4 without
  // diagonals), not a hedge. Returns the number of swaps, or -1.
  function checkPath(st, path, mode) {
    if (!Array.isArray(path) || path.length < 1) return -1;
    var b = st.b, n = b.w * b.h;
    if (!(path[0] >= 0 && path[0] < n) || !canPick(st, path[0])) return -1;
    for (var i = 1; i < path.length; i++) if (!adj(b, path[i - 1], path[i], st.diag)) return -1;
    var lim = limits(st);
    if ((mode === 'calm' || mode === 'tap') && path.length - 1 > lim.steps) return -1;
    if (st.stepCap && path.length - 1 > st.stepCap) return -1;
    return path.length - 1;
  }
  // One turn: apply the drag, pop and drop, the heroes hit, Hearts heal, the foes count down and strike.
  // Returns null when the path is not a turn (no swap or not valid). Otherwise a log for the show.
  function turn(st, path, mode) {
    if (st.over) return null;
    var swaps = checkPath(st, path, mode || st.mode);
    if (swaps < 1) return null;
    var b = st.b, i;
    // a burr stops the drag on the cell it is on (that swap counts)
    var burr = -1;
    for (i = 1; i < path.length; i++) { var hit = b.f[path[i]] === 2; swap(b, path[i - 1], path[i]); if (hit) { burr = path[i]; path = path.slice(0, i + 1); break; } }
    for (i = 0; i < b.f.length; i++) if (b.f[i] !== 2) b.f[i] = 0; // the fog lifts once you let go; burrs stay
    st.turn++;
    var res = settle(b, st, st.dropK ? dropList(st.kinds, st.dropK) : st.kinds);
    var cnt = res.sets.filter(function (s) { return counted(st, s); });
    var tw = cnt.length >= 5 && tsSum(st, 'combo5') ? 1 : 0; // Twilight: once a turn, only after a good drag
    var n = cnt.length + (st.spark ? 1 : 0) + tw, log = { path: path.slice(), passes: res.passes, sets: res.sets, combos: n, spark: st.spark, tw: tw, drop: 0, hits: [], heal: 0, strikes: [], wave: '', stone: [], unstone: [], fog: [], burr: burr, burrs: [], shielded: [] };
    // sets that came from the drop (after the first pass)
    log.drop = res.passes.length ? res.sets.length - res.passes[0].sets.length : 0;
    st.spark = 0; st.still = 0;
    log.unstone = unstone(st);
    if (n > st.best) st.best = n;
    if (st.rushOn) rushMod().onTurn(st, n);
    st.cs = (st.cs || 0) + n; // combos so far (for the tip on a loss)
    if (n >= 8) st.combo8 = true;
    // Hearts (or a Trial's kinds) heal
    var hs = 0; cnt.forEach(function (s) { if (st.heal.indexOf(s.k) >= 0) hs += (s.n + (s.gm || 0)) / 3; });
    if (hs) { log.heal = Math.round(healOf(st, hs, n)); st.hp = Math.min(st.hpMax, st.hp + log.heal); }
    // heroes hit, in team order (Rainbow: x1.1 on a turn with sets of 4+ kinds)
    var kx = tsFx(st, 'kinds4').length && cnt.reduce(function (a, s) { if (a.indexOf(s.k) < 0) a.push(s.k); return a; }, []).length >= 4 ? tsMul(st, 'kinds4') : 1;
    log.kx = kx;
    st.k3 = cnt.reduce(function (a, s) { if (s.k !== 'H' && a.indexOf(s.k) < 0) a.push(s.k); return a; }, []).length;
    var aimF = st.aimSet ? null : smartAim(st, cnt, n, kx); log.auto = aimF ? st.foes.indexOf(aimF) : -1;
    var land = function (hi, f, d, wide) {
      var d2 = shield(st, f, d); if (d2 !== d && log.shielded.indexOf(st.foes.indexOf(f)) < 0) log.shielded.push(st.foes.indexOf(f));
      f.hp = Math.max(0, f.hp - d2); log.hits.push({ hero: hi, foe: st.foes.indexOf(f), dmg: d2, wide: wide });
    };
    st.team.forEach(function (h, hi) {
      var one = 0, wide = 0;
      cnt.forEach(function (s) { if (s.k === h.k) { var sz = s.n + (s.gm || 0); if (s.n >= 5) wide += sz / 3; else one += sz / 3; } });
      if (wide) alive(st).forEach(function (f) { land(hi, f, Math.round(hitOf(st, h, f, wide, n) * leadMul(st, 'wide') * kx), true); });
      if (one) { var f = aimF && aimF.hp > 0 ? aimF : target(st); if (f) land(hi, f, Math.round(hitOf(st, h, f, one, n) * kx), false); }
    });
    if (!alive(st).length) { log.wave = nextWave(st); duoTurnEnd(st); tick(st); return log; }
    // foes count down and strike
    var guard = foeGuard(st);
    var s0hold = false;
    st.foes.forEach(function (f, fi) {
      if (f.hp <= 0) return;
      if (--f.d > 0) return;
      f.d = f.dial; f.strikes++;
      var d = Math.round(f.hit * guard); st.hp = Math.max(0, st.hp - d);
      if (st.hp <= 0 && st.hold === 1) { st.hp = 1; st.hold = 2; s0hold = true; } // Brine's Bloom: Hold Fast, once a fight
      var s = { foe: fi, dmg: d, trick: '', hold: s0hold }; s0hold = false;
      if (f.boss) f.hit = Math.round(f.hit * FURY);
      if (f.trick === 'glare') { s.trick = 'glare'; log.stone = log.stone.concat(stoneN(st, RULE.glare)); }
      if (f.trick === 'mend') { var o = st.foes.filter(function (x) { return x !== f && x.hp > 0; })[0]; if (o) { var m = Math.round(o.max * RULE.mend); o.hp = Math.min(o.max, o.hp + m); s.trick = 'mend'; s.mend = { foe: st.foes.indexOf(o), hp: m }; } }
      if (f.trick === 'fog' && f.strikes % 2 === 0) { s.trick = 'fog'; st.fogNext = 1; }
      if (f.trick === 'burr') { s.trick = 'burr'; log.burrs = log.burrs.concat(burrN(st, RULE.burr)); }
      if (st.rule === 'stone') log.stone = log.stone.concat(stoneN(st, 3));
      log.strikes.push(s);
    });
    duoTurnEnd(st);
    if (st.hp <= 0) { st.over = 'lost'; return log; }
    if (st.rule === 'fog' && st.turn % 3 === 2) st.fogNext = 1; // hidden for every 3rd drag
    if (st.fogNext) { st.fogNext = 0; log.fog = hide(st, RULE.fog); }
    tick(st);
    return log;
  }
  // Foe hits on the team: guard leaders, team skills and a Duo ward.
  function foeGuard(st) { return leadMul(st, 'guard') * tsMul(st, 'guard') * (st.ward && st.ward.n > 0 ? st.ward.x : 1); }
  // A Duo's one-turn bonus ends with the turn; a ward counts down its turns.
  function duoTurnEnd(st) { st.boost = null; st.shellOff = 0; if (st.ward && --st.ward.n <= 0) st.ward = null; if (st.rushX) delete st.rushX; } // and a Rush bonus
  function tick(st) { st.team.forEach(function (h) { if (h.cd > 0) h.cd--; }); }
  function stars(st) {
    if (st.over !== 'won') return 0;
    var P = place(st.place); if (!isStage(P.id)) return 1;
    return 1 + (st.turn <= P.par ? 1 : 0) + (st.turn <= P.par && st.hp >= st.hpMax * 0.5 ? 1 : 0);
  }

  // ---- help for a new player ----
  // The elements that beat a place's foes, most foe HP first: s2 Brook -> ['L', 'E'] (Leaf beats Wave, Ember beats Leaf...).
  function weakTo(id, rule) {
    var P = place(id), hp = {}; if (!P || !P.waves) return [];
    P.waves.forEach(function (w) { w.forEach(function (f) { var o = foeOf(f, P, rule || ''); hp[o.k] = (hp[o.k] || 0) + o.max; }); });
    var ks = Object.keys(hp).sort(function (a, z) { return hp[z] - hp[a]; }), out = [];
    ks.forEach(function (k) { for (var a in BEATS) if (BEATS[a] === k && out.indexOf(a) < 0) out.push(a); });
    return out;
  }
  // One tip after a lost fight: few combos a drag first, then the element, then Hearts.
  // { id: 'combo' | 'elem' | 'heart', says }
  var TIP_COMBO = 3;
  function tip(st) {
    var avg = st.turn ? (st.cs || 0) / st.turn : 0, P = place(st.place);
    if (avg < TIP_COMBO) return { id: 'combo', says: 'Make 3+ sets in one drag: try lining up the orbs at the bottom first. New orbs drop in and can make more.' };
    var w = weakTo(st.place, st.rule)[0], foeK = w && BEATS[w];
    if (w && !(P && P.only) && !st.team.some(function (h) { return BEATS[h.k] === foeK; }))
      return { id: 'elem', k: w, says: NAME[w] + ' beats ' + NAME[foeK] + ': try a ' + NAME[w] + ' hero, and put it first as leader.' };
    if (w && !(P && P.only) && st.team[0] && BEATS[st.team[0].k] !== foeK)
      return { id: 'elem', k: w, says: NAME[w] + ' beats ' + NAME[foeK] + ': try a ' + NAME[w] + ' leader.' };
    return { id: 'heart', says: 'Watch the red dials: a foe at 1 strikes next turn. Make Heart sets to heal, and use skills when they are ready.' };
  }

  // ---- Notice Board quests: one drag on a fixed board, one goal ----
  // g: goal { t: 'combos', n } | 'hearts' (every Heart on the board popped, plus n combos) | 'set' (one set of k, size n+)
  //    | 'nok' (n combos, no set of k) | 'kinds' (n combos, all different kinds) | 'sets5' (n sets of 5+) | 'foes' (beat the foes)
  // diag: false = 4 ways only. steps: a step cap for every mode. seed: the board (fixed, checked by a bot in the tests).
  var QUESTS = [
    { id: 'a1', pack: 0, says: 'Make 3 combos in one drag.', kinds: 4, g: { t: 'combos', n: 3 }, sh: 'L', seed: 101 },
    { id: 'a2', pack: 0, says: 'Make 4 combos in one drag.', kinds: 5, g: { t: 'combos', n: 4 }, sh: 'W', seed: 102 },
    { id: 'a3', pack: 0, says: 'Make one set of 4 Leaf.', kinds: 5, g: { t: 'set', k: 'L', n: 4 }, sh: 'L', seed: 103 },
    { id: 'a4', pack: 0, says: 'Clear every Heart in one drag.', kinds: 5, g: { t: 'hearts', n: 0 }, sh: 'E', seed: 107 },
    { id: 'a5', pack: 0, says: 'Make 5 combos in one drag.', kinds: 5, g: { t: 'combos', n: 5 }, sh: 'G', seed: 105 },
    { id: 'a6', pack: 0, says: '3 combos, each a different kind.', kinds: 5, g: { t: 'kinds', n: 3 }, sh: 'W', seed: 106 },
    { id: 'b1', pack: 1, says: 'Make 6 combos in one drag.', kinds: 6, g: { t: 'combos', n: 6 }, sh: 'E', seed: 201 },
    { id: 'b2', pack: 1, says: 'Make one set of 6 Leaf.', kinds: 5, g: { t: 'set', k: 'L', n: 6 }, sh: 'L', seed: 204 },
    { id: 'b3', pack: 1, says: '5 combos with no Ember set.', kinds: 6, g: { t: 'nok', k: 'E', n: 5 }, sh: 'W', seed: 203 },
    { id: 'b4', pack: 1, says: '4 ways only: 5 combos.', kinds: 5, diag: false, g: { t: 'combos', n: 5 }, sh: 'G', seed: 204 },
    { id: 'b5', pack: 1, says: 'Make one set of 5 Wave.', kinds: 6, g: { t: 'set', k: 'W', n: 5 }, sh: 'W', seed: 209 },
    { id: 'b6', pack: 1, says: '5 combos in 10 steps.', kinds: 5, steps: 10, g: { t: 'combos', n: 5 }, sh: 'E', seed: 206 },
    { id: 'c1', pack: 2, says: 'Make 8 combos in one drag.', kinds: 5, g: { t: 'combos', n: 8 }, sh: 'G', seed: 314 },
    { id: 'c2', pack: 2, says: '3 foes, 1 drag: win.', kinds: 6, g: { t: 'foes' }, sh: 'E', seed: 303,
      team: ['cinder', 'ripple', 'sprout', 'glint'], foes: [['moth', 120], ['toad', 120], ['snail', 120]] },
    { id: 'c3', pack: 2, says: 'Clear every Heart and make 6 combos.', kinds: 5, g: { t: 'hearts', n: 6 }, sh: 'L', seed: 304 },
    { id: 'c4', pack: 2, says: '4 ways only: 6 combos.', kinds: 5, diag: false, g: { t: 'combos', n: 6 }, sh: 'W', seed: 304 },
    { id: 'c5', pack: 2, says: '7 combos with no Heart set.', kinds: 5, g: { t: 'nok', k: 'H', n: 7 }, sh: 'G', seed: 312 },
    { id: 'c6', pack: 2, says: 'Make 2 sets of 5 or more.', kinds: 6, g: { t: 'sets5', n: 2 }, sh: 'E', seed: 308 }
  ];
  var PACKS = ['Starter', 'Tricky', 'Master'];
  // Quest of the day: a board from the date, a goal from this list, +5 shards of the date's kind.
  var DAILY_GOALS = [
    { says: 'Make 5 combos in one drag.', g: { t: 'combos', n: 5 } },
    { says: 'Make 4 combos in 12 steps.', g: { t: 'combos', n: 4 }, steps: 12 },
    { says: '4 combos with no Ember set.', g: { t: 'nok', k: 'E', n: 4 } },
    { says: 'Make one set of 5.', g: { t: 'set', k: '', n: 5 } },
    { says: '3 combos, each a different kind.', g: { t: 'kinds', n: 3 } },
    { says: '4 ways only: 4 combos.', g: { t: 'combos', n: 4 }, diag: false }
  ];
  var SHARDS = ['E', 'W', 'L', 'G'];
  function quest(id) { for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i]; return null; }
  function dayIndex(date) { var p = String(date).split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function dailyQuest(date) {
    var d = dayIndex(date), G = DAILY_GOALS[((d % DAILY_GOALS.length) + DAILY_GOALS.length) % DAILY_GOALS.length];
    return { id: 'day', daily: true, date: date, says: G.says, kinds: 5, g: G.g, diag: G.diag, steps: G.steps || 0, sh: SHARDS[((d % 4) + 4) % 4], seed: hash('pipswirl ' + date) };
  }
  function kindsOf(n) { return n === 4 ? ['E', 'W', 'L', 'H'] : n === 5 ? ['E', 'W', 'L', 'S', 'H'] : KINDS.slice(); }
  // A quest state looks like a battle state (the same drag and board code).
  function newQuest(q) {
    var kinds = kindsOf(q.kinds);
    var st = { v: 1, quest: q.id, date: q.date || '', r: q.seed | 0 || 1, kinds: kinds, heal: ['H'], diag: q.diag !== false, hedges: [], w: 6, h: 5,
      team: [], leads: [], foes: [], wave: 0, turn: 0, aim: 0, still: 0, spark: 0, fogNext: 0, best: 0, combo8: false, over: '', stepCap: q.steps || 0, rule: '' };
    st.b = fresh(6, 5, kinds, st, null);
    if (q.g.t === 'foes') {
      st.team = teamOf(q.team.map(function (id) { return { id: id, lv: 1 }; })); st.leads = leadsOf(st.team, false);
      st.foes = q.foes.map(function (p) { var f = FOES[p[0]]; return { id: p[0], k: f.k, max: p[1], hp: p[1], hit: 0, dial: 9, d: 9, trick: '', boss: false, strikes: 0 }; });
      st.hpMax = st.hp = 1;
    }
    st.r0 = st.r; st.b0 = JSON.parse(JSON.stringify(st.b));
    return st;
  }
  // Play the one drag (no new orbs drop in: every set is the player's own); returns { ok, combos, sets, passes, hits }.
  function questTurn(st, q, path, mode) {
    var swaps = checkPath(st, path, mode);
    if (swaps < 1) return null;
    var b = st.b, i, hearts = cntKind(b, 'H');
    for (i = 1; i < path.length; i++) swap(b, path[i - 1], path[i]);
    var res = settle(b, st, null), n = res.sets.length, g = q.g, ok = false, hits = [];
    var heartsPopped = 0; res.sets.forEach(function (s) { if (s.k === 'H') heartsPopped += s.n; });
    if (g.t === 'combos') ok = n >= g.n;
    else if (g.t === 'hearts') ok = heartsPopped >= hearts && hearts > 0 && n >= g.n;
    else if (g.t === 'set') ok = res.sets.some(function (s) { return (!g.k || s.k === g.k) && s.n >= g.n; });
    else if (g.t === 'nok') ok = n >= g.n && !res.sets.some(function (s) { return s.k === g.k; });
    else if (g.t === 'kinds') { var seen = {}, uniq = true; res.sets.forEach(function (s) { if (seen[s.k]) uniq = false; seen[s.k] = 1; }); ok = n >= g.n && uniq; }
    else if (g.t === 'sets5') ok = res.sets.filter(function (s) { return s.n >= 5; }).length >= g.n;
    else if (g.t === 'foes') {
      st.team.forEach(function (h, hi) {
        var one = 0, wide = 0;
        res.sets.forEach(function (s) { if (s.k === h.k) { if (s.n >= 5) wide += s.n / 3; else one += s.n / 3; } });
        if (wide) alive(st).forEach(function (f) { var d = Math.round(hitOf(st, h, f, wide, n)); f.hp = Math.max(0, f.hp - d); hits.push({ hero: hi, foe: st.foes.indexOf(f), dmg: d, wide: true }); });
        if (one) { var f = target(st); if (f) { var d = Math.round(hitOf(st, h, f, one, n)); f.hp = Math.max(0, f.hp - d); hits.push({ hero: hi, foe: st.foes.indexOf(f), dmg: d }); } }
      });
      ok = !alive(st).length;
    }
    st.turn = 1; st.best = n; st.over = ok ? 'won' : 'lost';
    return { ok: ok, combos: n, sets: res.sets, passes: res.passes, hits: hits, hearts: hearts, heartsPopped: heartsPopped, path: path.slice() };
  }
  function questReset(st) { st.b = JSON.parse(JSON.stringify(st.b0)); st.r = st.r0; st.over = ''; st.turn = 0; st.best = 0; st.foes.forEach(function (f) { f.hp = f.max; }); st.aim = 0; }

  // ---- a light check that a saved battle is sane (bad saves are dropped, never crash the page) ----
  function valid(st) {
    try {
      if (!st || st.v !== 1 || !st.b || !Array.isArray(st.b.c) || st.b.c.length !== st.b.w * st.b.h) return false;
      if (st.quest) return !!(quest(st.quest) || st.quest === 'day');
      var P = place(st.place); if (!P || P.quests || !st.team.length || !st.team.every(function (t) { return HEROES[t.id]; })) return false;
      return Array.isArray(st.foes) && st.wave < P.waves.length && st.hp >= 0;
    } catch (e) { return false; }
  }

  var api = { KINDS: KINDS, NAME: NAME, BEATS: BEATS, elemX: elemX, rnd: rnd, hash: hash, HEROES: HEROES, ORDER: ORDER, START: START, TIME: TIME, STILL: STILL,
    STEEP: STEEP, STEEP_SET: STEEP_SET, shield: shield, hurry: hurry, smartAim: smartAim, danger: danger, burrN: burrN, gl: gl,
    EXTRA: EXTRA, fxOf: fxOf, Kin: Kin, foeGuard: foeGuard, helperLead: helperLead, foeOf: foeOf,
    leadV: leadV, leadText: leadText, actTurns: actTurns, levels: levels, TEAM_SKILLS: TEAM_SKILLS, TS_MAX: TS_MAX, teamSkill: teamSkill, needText: needText,
    teamSkillsOf: teamSkillsOf, dropList: dropList, FOES: FOES, TRICK: TRICK, FURY: FURY, RULE: RULE, STAGES: STAGES, PLACES: PLACES, RULES: RULES, MIRROR: MIRROR,
    place: place, isStage: isStage, fresh: fresh, sets: sets, adj: adj, swap: swap, settle: settle, live: live,
    newBattle: newBattle, alive: alive, target: target, setAim: setAim, limits: limits, canPick: canPick, comboX: comboX, hitOf: hitOf, healOf: healOf,
    skillReady: skillReady, useSkill: useSkill, checkPath: checkPath, turn: turn, stars: stars, teamOf: teamOf, leadsOf: leadsOf,
    QUESTS: QUESTS, PACKS: PACKS, DAILY_GOALS: DAILY_GOALS, SHARDS: SHARDS, quest: quest, dailyQuest: dailyQuest, dayIndex: dayIndex, kindsOf: kindsOf,
    newQuest: newQuest, questTurn: questTurn, questReset: questReset, valid: valid, weakTo: weakTo, tip: tip, TIP_COMBO: TIP_COMBO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PipSwirl = api;
})(this);
