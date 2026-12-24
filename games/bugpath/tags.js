// Bug Path tower tags (design offline-apps-design/bug-path-2/tower-filter): the filter chips on Pick your towers and
// the small tags on each tower card. Each tag comes from the towers' own data and the threat chips' rules (KIT_AID),
// never typed by hand, so a new tower gets its tags. No DOM; adds BugPath.TAGS, towerTags and filterTags.
// Loaded after bugpath.js in the page; in Node require this file (it loads bugpath.js).
(function (root) {
  'use strict';
  var BP = root.BugPath || (typeof module !== 'undefined' && module.exports ? require('./bugpath.js') : null);
  var DATA = root.BugPathData, T = DATA.TOWERS, F = DATA.FORKS, H = DATA.HITS;
  var aid = function (k) { for (var i = 0; i < BP.KIT_AID.length; i++) if (BP.KIT_AID[i].k === k) return BP.KIT_AID[i].ok; };
  var X = {};   // a plain stage: not Mole Hill, not the Roof, no Sweet Smell
  // the tower at level 1 and 2 (base + first upgrade), and both last-upgrade sides
  function lv(k) { return [T[k], Object.assign({}, T[k], T[k].ups[0] || {})]; }
  function sides(k) { return F[k] ? [F[k].a, F[k].b] : []; }
  function any(list, f) { return list.some(f); }
  function hurts(k) { return T[k].dmg > 0 || T[k].dps > 0; }
  // id, word, icon (ui/icons.js), say (aria and the README), has(k)
  var TAGS = [
    { id: 'slow', name: 'Slow', ic: 'snail', say: 'slows, pushes back or holds bugs',
      has: function (k) { return aid('fast')(k, X) || any(sides(k), function (f) { return f.slow || f.freeze || f.cold || f.wax; }); } },
    { id: 'fly', name: 'Flyers', ic: 'wing', say: 'works on flyers',
      has: function (k) { return H[k].fly >= 1; } },
    { id: 'boss', name: 'Bosses', ic: 'crown', say: 'good on bosses',
      has: function (k) { return aid('boss')(k, X) || any(sides(k), function (f) { return f.bossX || f.big; }); } },
    { id: 'shell', name: 'Shells', ic: 'shell', say: 'gets through shells',
      has: function (k) { return aid('shell')(k, X) || any(sides(k), function (f) { return f.pierce; }); } },
    { id: 'crowd', name: 'Crowds', ic: 'splash', say: 'hits a group: splash, sparks that jump, a cloud',
      has: function (k) { return hurts(k) && any(lv(k), function (s) { return s.splash > 0 || s.chain > 1 || s.jumps > 0 || s.cloud > 0; }); } },
    { id: 'hide', name: 'Hidden', ic: 'eye', say: 'sees hidden bugs',
      has: function (k) { return aid('hide')(k, X); } },
    { id: 'heal', name: 'Healers', ic: 'heart', say: 'stops healers',
      has: function (k) { return aid('heal')(k, X); } },
    { id: 'far', name: 'Far', ic: 'ring', say: 'long range, 2.4 or more',
      has: function (k) { return T[k].rate > 0 && any(lv(k), function (s) { return s.range >= 2.4; }); } },
    { id: 'wet', name: 'Wet', ic: 'wet', say: 'makes bugs wet, or hits wet bugs harder',
      has: function (k) { return !!DATA.WATER_T[k] || DATA.COMBOS.some(function (c) { return c.status === 'wet' && !(c.x < 1) && c.towers.indexOf(k) >= 0; }); } },
    // combo-balance (design bug-path-2/combo-balance): the elements coloured bugs resist (red: fire x1/4, yellow:
    // lightning x1/4). Fire: a fire hit or burn (Torch, Candle); Lightning: a spark or bolt (Lamp, Mirror, Storm Rod).
    { id: 'fire', name: 'Fire', ic: 'flame', say: 'fire: red bugs take a quarter',
      has: function (k) { return T[k].kind === 'flame' || T[k].kind === 'candle'; } },
    { id: 'zap', name: 'Lightning', ic: 'jolt', say: 'lightning: yellow bugs take a quarter',
      has: function (k) { return T[k].kind === 'spark' || T[k].kind === 'bolt' || T[k].kind === 'mirror'; } },
    { id: 'gold', name: 'Gold', ic: 'coin', say: 'makes gold',
      has: function (k) { return T[k].kind === 'honey' || any(sides(k), function (f) { return f.keeper; }); } }
  ];
  var ON = {};
  DATA.ORDER.forEach(function (k) { ON[k] = TAGS.filter(function (t) { return t.has(k); }).map(function (t) { return t.id; }); });
  // a tower's tag ids, in TAGS order
  function towerTags(k) { return (ON[k] || []).slice(); }
  // the towers (from list) that have every picked tag (AND); no tags picked: all of them
  function filterTags(list, picked) { picked = picked || []; return list.filter(function (k) { return picked.every(function (id) { return (ON[k] || []).indexOf(id) >= 0; }); }); }
  BP.TAGS = TAGS; BP.towerTags = towerTags; BP.filterTags = filterTags;
  if (typeof module !== 'undefined' && module.exports) module.exports = BP;
})(typeof window !== 'undefined' ? window : globalThis);
