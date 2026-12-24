// Pip Swirl words: How to play and the Library (heroes, foes, orbs, places, Moon Gate weeks), all built from the
// engine's tables so the numbers always match. window.PSText.
(function () {
  'use strict';
  var PS = window.PipSwirl, P = window.PSProg, A = window.PSArt;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ELEM = [['E', 'Ember', 'beats Leaf, loses to Wave'], ['W', 'Wave', 'beats Ember, loses to Leaf'], ['L', 'Leaf', 'beats Wave, loses to Ember'],
    ['S', 'Sun', 'beats Moon, and Moon beats Sun'], ['M', 'Moon', 'beats Sun, and Sun beats Moon'], ['H', 'Heart', 'heals the team']];
  function how() {
    var o = function (k) { return A.tag('orb:' + k, 18); };
    return '<p><b>Drag one orb.</b> Press any orb, then drag it. Every orb it passes swaps with it (8 ways, diagonals too). Let go to end the move. ' +
      'With <b>Timer 5 s</b> the clock starts at your first swap, not when you press, so you can look first.</p>' +
      '<p><b>Lines pop.</b> 3 or more of one kind in a row or column pop. Touching lines of one kind are one set. Each set is one <b>combo</b>. Orbs fall, new ones drop in, and new lines pop too: they count.</p>' +
      '<p><b>Your heroes hit.</b> Each hero hits once for each set of its own kind. The combo makes every hit bigger: \u00d71.25 for 2 combos, \u00d71.75 for 4, \u00d72.5 for 7. A set of 5 or more hits <b>every</b> foe and leaves one ' + A.tag('orb:E:g', 18) + ' <b>Gleam</b> orb of its kind: a Gleam counts as 2 orbs in a set. ' + o('H') + ' Heart sets heal.</p>' +
      '<table class="rules"><tr><th scope="row">Elements</th><td>' + o('E') + ' Ember beats ' + o('L') + ' Leaf, Leaf beats ' + o('W') + ' Wave, Wave beats Ember: \u00d72, and \u00d7\u00bd the other way. ' + o('S') + ' Sun and ' + o('M') + ' Moon beat each other.</td></tr>' +
      '<tr><th scope="row">Foes</th><td>Each foe has a dial. It counts down each turn. At 0 the foe hits your team. Beat every wave to win.</td></tr>' +
      '<tr><th scope="row">Aim</th><td><b>Smart aim</b> is on: each turn your heroes pick the best foe, one they can beat, else the next to strike (a dashed ring and Auto show the pick). Tap a foe to aim at it yourself; tap it again for smart aim.</td></tr>' +
      '<tr><th scope="row">Danger</th><td>' + A.tag('danger', 18) + ' A cracked red heart by a dial, and a red HP bar: the next strikes can knock your team out. Heal, or use a skill.</td></tr>' +
      '<tr><th scope="row">Swirl Rush</th><td>Extra, off unless you turn it on in camp. Combos past 3 fill a meter; when it is full, tap \u26a1 Rush before a drag and tap groups of 3+ touching orbs to pop them: each pop +5% on your next drag, up to +50%. On: 8 s from your first tap. No clock: 6 taps (with reduced motion, On is No clock). Twice a fight.</td></tr>' +
      '<tr><th scope="row">Bloom</th><td>A hero at Lv 3 can Bloom to Lv 4: pay 30 shards of its kind and 2 Crests, then win its Bloom fight alone. Lv 4 keeps the Lv 3 numbers and adds one passive, like Brine\u2019s Hold Fast (once a fight, a knockout hit leaves 1 HP).</td></tr>' +
      '<tr><th scope="row">Duo move</th><td>Two partners side by side (Cinder + Coalby, Ripple + Brine, Sprout + Moss, Glint + Goldie, Dusk + Sable), both skills ready: tap the \u2726 between their cards. Both skills fire, plus a bonus.</td></tr>' +
      '<tr><th scope="row">Kin</th><td>Every hero is Fur, Wing or Hardy. 3 of one kin on the team turn on a kin bond: Warm Coats (team HP +5%), Flock (+1 s drag) or Hard Hides (foe hits \u00d70.95).</td></tr>' +
      '<tr><th scope="row">Helper</th><td>Lost a fight twice in a row? On the next try a friend offers help: only the friend\u2019s leader skill joins, as one more leader. The friend does not fight. Stars and drops stay the same.</td></tr>' +
      '<tr><th scope="row">Long Climb</th><td>Build it after Sun Peak. Once a day: 20 waves of random foes, each a bit harder; team HP carries over and every 5th wave heals 30%. Leave any time and keep what you earned: every 5 waves +3 shards, all 20 +1 Crest.</td></tr>' +
      '<tr><th scope="row">Steep path</th><td>Win a stage with 3 stars to open its Steep path: tougher foes, and a trick foe joins. First clear: 1 Crest. First win today: +4 shards.</td></tr>' +
      '<tr><th scope="row">Skills</th><td>Tap a hero. When its count is 0, Use it before your drag. Skills change the board, the time or the dials.</td></tr>' +
      '<tr><th scope="row">Leader</th><td>Your first hero leads: its leader skill is on all fight.</td></tr>' +
      '<tr><th scope="row">Team skills</th><td>Some heroes help each other, like Ember + Wave (Steam: +1 s drag). Up to ' + PS.TS_MAX + ' are on. See them in the Library.</td></tr>' +
      '<tr><th scope="row">Stars</th><td>1 for a win, 2 within the turn par, 3 with half your HP or more left too.</td></tr>' +
      '<tr><th scope="row">Drag modes</th><td><b>Calm</b>: no clock, 20 steps. <b>Tap path</b>: tap an orb, then the cells next to it, then Go. Undo takes back a step.</td></tr>' +
      '<tr><th scope="row">Keys</th><td>Arrows move. Space or Enter picks up and drops. Q E Z C move on diagonals. Backspace undoes a step (Calm, Tap). Escape puts the orb back before a swap.</td></tr></table>' +
      '<h3>Shards, places and heroes</h3>' +
      '<p>Each stage drops one kind of shard: ' + A.tag('shard:E', 16) + ' Ember, ' + A.tag('shard:W', 16) + ' Wave, ' + A.tag('shard:L', 16) + ' Leaf, ' + A.tag('shard:G', 16) + ' Glow. ' +
      'A <b>first clear</b> gives ' + P.FIRST + ' and a hero, a ' + A.tag('crest', 16) + ' Crest or a building plot. Each place\u2019s <b>first win today</b> gives its full drop; later wins that day +' + P.REPEAT + '. A new star +' + P.NEW_STAR + '. An 8+ combo turn in today\u2019s first win +' + P.COMBO8 + '. A loss gives nothing and keeps today\u2019s first win.</p>' +
      '<p>Spend shards to <b>build</b> 8 places, each with its own rule, to <b>recruit</b> Coalby and Misty (' + P.COST.recruit + ' each) and to <b>level</b> heroes: Lv 2 costs ' + P.COST.lv2 + ', Lv 3 costs ' + P.COST.lv3 + ' and 1 Crest. Levels only cut skill turns and raise the leader skill. Attack and HP never grow.</p>' +
      '<p>No energy, no clock on screen but the drag, nothing to buy. Your progress is saved on this device.</p>';
  }
  // The leader value at a level, short: 'x1.3', '+2 s', '+1 turn', '+0.3'.
  function leadShort(id, lv) {
    var t = PS.HEROES[id].lead[0], v = PS.leadV(id, lv), tier = lv >= 3 ? 1 : 0;
    if (t === 'time') return '+' + PS.TIME.s[tier] + ' s';
    if (t === 'dial') return '+' + v + ' turn' + (v > 1 ? 's' : '');
    if (t === 'step') return '+' + v;
    return '\u00d7' + v;
  }
  // Lv 1 / Lv 2 / Lv 3 side by side: skill turns, leader value and tier, the cost. lv: the hero's level (0: not yours).
  function lvTable(id, lv) {
    var L = PS.levels(id), k = P.shardOf(PS.HEROES[id].k);
    var cst = ['\u2014', A.tag('shard:' + k, 14) + P.COST.lv2, A.tag('shard:' + k, 14) + P.COST.lv3 + ' + ' + A.tag('crest', 14) + P.COST.lv3crest];
    var col = function (i) { return L[i].lv === lv ? ' class="now"' : ''; };
    var row = function (th, f) { return '<tr><th scope="row">' + th + '</th>' + L.map(function (x, i) { return '<td' + col(i) + '>' + f(x, i) + '</td>'; }).join('') + '</tr>'; };
    return '<table class="lvt" data-lvt="' + id + '"><thead><tr><td></td>' + L.map(function (x, i) { return '<th scope="col"' + col(i) + (x.lv === lv ? ' aria-current="true"' : '') + '>Lv ' + x.lv + (x.lv === lv ? ' <small>now</small>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      row('Skill', function (x) { return x.turns + ' turns'; }) +
      row('\u265b Leader', function (x) { return leadShort(id, x.lv) + ' <small>tier ' + x.tier + '</small>'; }) +
      row('Cost', function (x, i) { return cst[i]; }) + '</tbody></table>' +
      '<p class="small">Attack and HP stay the same at every level.</p>';
  }
  // The next level for a hero you have: 'Next: Lv 3 for 20 + 1 Crest (you have 12 and 0)', or 'Top level'.
  function nextLv(prog, id) {
    var c = P.lvCost(prog, id); if (!c) return '<p class="nextlv">' + (prog.heroes[id] >= 4 ? 'Top level: Lv 4, Bloomed.' : 'Lv 3: the top level with shards. Next: Bloom (Lv 4).') + '</p>';
    return '<p class="nextlv">Next: <b>Lv ' + (prog.heroes[id] + 1) + '</b> for ' + A.tag('shard:' + c.sh, 14) + c.n + (c.cr ? ' + ' + A.tag('crest', 14) + c.cr : '') +
      ' <small>(you have ' + (prog.sh[c.sh] || 0) + (c.cr ? ' and ' + prog.cr + ' Crest' + (prog.cr === 1 ? '' : 's') : '') + ')</small></p>';
  }
  function heroRow(id, prog) {
    var h = PS.HEROES[id], own = prog && P.has(prog, id), lv = own ? prog.heroes[id] : 0;
    var dz = window.PSDuo ? PSDuo.DUOS.filter(function (d) { return d.a === id || d.b === id; })[0] : null;
    return '<div class="lrow">' + A.tag('hero:' + id + (prog && !own ? ':off' : ''), 40) + '<div><b>' + esc(h.name) + '</b> <small>' + esc(h.animal) + ', ' + PS.NAME[h.k] + ', ' + PS.Kin.NAMES[PS.Kin.KIN[id]] + ', attack ' + h.atk + ', HP ' + h.hp + (own ? ', Lv ' + lv : '') + '</small>' +
      (dz ? '<p class="duol">\u2726 Duo: ' + esc(dz.name) + ' with ' + esc(PS.HEROES[dz.a === id ? dz.b : dz.a].name) + '</p>' : '') +
      (window.PSBloom ? '<p class="bloomL">\u273f Bloom (Lv 4): ' + esc(PSBloom.passive(id).name) + ': ' + esc(PSBloom.passive(id).says) + (lv >= PSBloom.LV ? ' <b>(Bloomed)</b>' : '') + '</p>' : '') +
      '<p>\u265b ' + esc(PS.leadText(id, lv || 1)) + '</p>' +
      '<p>Skill: ' + esc(h.act[2]) + '</p>' + lvTable(id, lv) + (own ? nextLv(prog, id) : '') +
      '<p class="earn">' + (own ? 'In your roster' : 'Get it: ' + esc(h.earn)) + '</p></div></div>';
  }
  // Team skills on for a team: 'Team skill: Ember + Wave, Steam: +1 s drag'. ids: hero ids.
  function tsLine(ids) {
    var on = PS.teamSkillsOf(ids);
    if (!on.length) return '<p class="tsl none">No team skill yet. Try 2 heroes of different elements, or a named pair.</p>';
    return on.map(function (id) { var s = PS.teamSkill(id); return '<p class="tsl' + (s.kin ? ' kin' : '') + '" data-ts="' + id + '">\u2726 ' + (s.kin ? 'Kin bond' : 'Team skill') + ': ' + esc(PS.needText(s)) + ', <b>' + esc(s.name) + '</b>: ' + esc(s.says) + '</p>'; }).join('');
  }
  function tsRow(s, on) {
    return '<div class="lrow tsrow' + (on ? ' on' : '') + '" data-ts="' + s.id + '"><span class="tsi" aria-hidden="true">\u2726</span><div><b>' + esc(s.name) + '</b> <small>' + esc(PS.needText(s)) + '</small>' +
      '<p>' + esc(s.says) + '.</p>' + (on ? '<p class="earn">On in your team</p>' : '') + '</div></div>';
  }
  function foeRow(id) {
    var inW = function (s) { return s.waves.some(function (w) { return w.indexOf(id) >= 0; }); };
    var f = PS.FOES[id], where = PS.STAGES.filter(inW).map(function (s) { return s.name; }), steep = PS.STEEP.filter(inW).map(function (s) { return s.name; });
    if (steep.length) { if (where.length) where[where.length - 1] += ', and on Steep paths'; else where = ['Steep paths: ' + steep.join(', ')]; }
    return '<div class="lrow">' + A.tag('foe:' + id, 48) + '<div><b>' + esc(f.name) + '</b>' + (f.boss ? ' <small>boss</small>' : '') + ' <small>' + PS.NAME[f.k] + ', dial ' + f.dial + '</small>' +
      '<p>' + (f.trick ? esc(PS.TRICK[f.trick]) : 'No trick: it hits when its dial reaches 0.') + (f.boss ? ' Bosses hit 15% harder each strike.' : '') + '</p>' +
      '<p class="earn">' + (where.length ? 'On: ' + esc(where.join(', ')) : 'In the places you build') + '</p></div></div>';
  }
  function orbRow(e) {
    return '<div class="lrow">' + A.tag('orb:' + e[0], 36) + '<div><b>' + e[1] + '</b><p>' + e[2] + '.</p></div></div>';
  }
  function placeRow(P0) {
    var cost = Object.keys(P0.cost).map(function (k) { return A.tag('shard:' + k, 14) + P0.cost[k]; }).join(' ');
    var after = PS.place(P0.after).name, first = [];
    if (P0.first.crest) first.push(P0.first.crest + ' Crests'); if (P0.first.hero) first.push(PS.HEROES[P0.first.hero].name);
    return '<div class="lrow">' + A.tag('place:' + P0.id, 44) + '<div><b>' + esc(P0.name) + '</b> <small>' + cost + '</small><p>' + esc(P0.twist) + ' Team: ' + esc(P0.team) + '.</p>' +
      '<p class="earn">Plot opens after ' + esc(after) + (first.length ? '. First clear: ' + esc(first.join(' + ')) : '') + '</p></div></div>';
  }
  var TABS = [['heroes', 'Heroes'], ['team', 'Teams'], ['foes', 'Foes'], ['orbs', 'Orbs'], ['places', 'Places']];
  function lib(tab, prog) {
    if (tab === 'team') {
      var on = prog ? PS.teamSkillsOf(prog.team) : [];
      return '<p>Some heroes help each other. When the team has them, a team skill is on for the whole fight. Up to ' + PS.TS_MAX + ' are on: the first ones in this list. They are small: the drag still wins the fight.</p>' +
        PS.TEAM_SKILLS.map(function (s) { return tsRow(s, on.indexOf(s.id) >= 0); }).join('') +
        '<h3>Kin bonds</h3><p>Every hero is Fur, Wing or Hardy. ' + PS.Kin.NEED + ' heroes of one kin turn on its bond, on top of the team skills (1 bond at most).</p>' +
        PS.Kin.BONDS.map(function (s) { return tsRow(s, on.indexOf(s.id) >= 0).replace('</small>', ': ' + esc(PS.Kin.ABOUT[s.kin]) + '</small>'); }).join('') +
        (window.PSDuo ? '<h3>Duo moves</h3><p>Two partners side by side, both skills ready: tap the \u2726 between their cards. Both skills fire, plus a bonus.</p>' +
          PSDuo.DUOS.map(function (d) { return '<div class="lrow tsrow" data-duo-l="' + d.id + '"><span class="tsi" aria-hidden="true">\u2726</span><div><b>' + esc(d.name) + '</b> <small>' + esc(PS.HEROES[d.a].name) + ' + ' + esc(PS.HEROES[d.b].name) + '</small><p>' + esc(PSDuo.says(d)) + '</p></div></div>'; }).join('') : '');
    }
    if (tab === 'foes') return Object.keys(PS.FOES).map(foeRow).join('');
    if (tab === 'orbs') return ELEM.map(orbRow).join('') + '<div class="lrow">' + A.tag('orb:X', 36) + '<div><b>Stone</b><p>Matches nothing. It turns back after one drag.</p></div></div>' +
      '<div class="lrow">' + A.tag('orb:E:g', 36) + '<div><b>Gleam</b><p>A set of 5 or more leaves one Gleam orb of its kind where its last orb was. A Gleam counts as 2 orbs in a set, for hits and heals.</p></div></div>' +
      '<div class="lrow">' + A.tag('orb:L:b', 36) + '<div><b>Burr</b><p>Burr Beetle puts burrs on orbs. Moving onto a burr ends your drag. A burr orb cannot be picked up; it goes when it pops. Brine washes burrs off.</p></div></div>';
    if (tab === 'places') return '<p><b>Steep paths</b>: each hill stage has one. Win the stage with 3 stars to open it. Tougher foes, 3 waves, a trick foe in wave 2. First clear: 1 Crest. First win today: +4 shards. No stars.</p>' + PS.PLACES.map(placeRow).join('') + '<h3>Moon Gate weeks</h3>' + PS.RULES.map(function (r) { return '<p><b>' + esc(r.name) + '</b>: ' + esc(r.says) + '</p>'; }).join('');
    return PS.ORDER.map(function (id) { return heroRow(id, prog); }).join('');
  }
  window.PSText = { how: how, lib: lib, TABS: TABS, esc: esc, ELEM: ELEM, lvTable: lvTable, nextLv: nextLv, tsLine: tsLine, leadShort: leadShort };
})();
