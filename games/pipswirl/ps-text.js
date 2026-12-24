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
      '<p><b>Your heroes hit.</b> Each hero hits once for each set of its own kind. The combo makes every hit bigger: \u00d71.25 for 2 combos, \u00d71.75 for 4, \u00d72.5 for 7. A set of 5 or more hits <b>every</b> foe. ' + o('H') + ' Heart sets heal.</p>' +
      '<table class="rules"><tr><th scope="row">Elements</th><td>' + o('E') + ' Ember beats ' + o('L') + ' Leaf, Leaf beats ' + o('W') + ' Wave, Wave beats Ember: \u00d72, and \u00d7\u00bd the other way. ' + o('S') + ' Sun and ' + o('M') + ' Moon beat each other.</td></tr>' +
      '<tr><th scope="row">Foes</th><td>Each foe has a dial. It counts down each turn. At 0 the foe hits your team. Tap a foe to aim. Beat every wave to win.</td></tr>' +
      '<tr><th scope="row">Skills</th><td>Tap a hero. When its count is 0, Use it before your drag. Skills change the board, the time or the dials.</td></tr>' +
      '<tr><th scope="row">Leader</th><td>Your first hero leads: its leader skill is on all fight.</td></tr>' +
      '<tr><th scope="row">Stars</th><td>1 for a win, 2 within the turn par, 3 with half your HP or more left too.</td></tr>' +
      '<tr><th scope="row">Drag modes</th><td><b>Calm</b>: no clock, 20 steps. <b>Tap path</b>: tap an orb, then the cells next to it, then Go. Undo takes back a step.</td></tr>' +
      '<tr><th scope="row">Keys</th><td>Arrows move. Space or Enter picks up and drops. Q E Z C move on diagonals. Backspace undoes a step (Calm, Tap). Escape puts the orb back before a swap.</td></tr></table>' +
      '<h3>Shards, places and heroes</h3>' +
      '<p>Each stage drops one kind of shard: ' + A.tag('shard:E', 16) + ' Ember, ' + A.tag('shard:W', 16) + ' Wave, ' + A.tag('shard:L', 16) + ' Leaf, ' + A.tag('shard:G', 16) + ' Glow. ' +
      'A <b>first clear</b> gives ' + P.FIRST + ' and a hero, a ' + A.tag('crest', 16) + ' Crest or a building plot. Each place\u2019s <b>first win today</b> gives its full drop; later wins that day +' + P.REPEAT + '. A new star +' + P.NEW_STAR + '. An 8+ combo turn in today\u2019s first win +' + P.COMBO8 + '. A loss gives nothing and keeps today\u2019s first win.</p>' +
      '<p>Spend shards to <b>build</b> 8 places, each with its own rule, to <b>recruit</b> Coalby and Misty (' + P.COST.recruit + ' each) and to <b>level</b> heroes: Lv 2 costs ' + P.COST.lv2 + ', Lv 3 costs ' + P.COST.lv3 + ' and 1 Crest. Levels only cut skill turns and raise the leader skill. Attack and HP never grow.</p>' +
      '<p>No energy, no clock on screen but the drag, nothing to buy. Your progress is saved on this device.</p>';
  }
  function heroRow(id, prog) {
    var h = PS.HEROES[id], own = prog && P.has(prog, id), lv = own ? prog.heroes[id] : 1;
    return '<div class="lrow">' + A.tag('hero:' + id + (prog && !own ? ':off' : ''), 40) + '<div><b>' + esc(h.name) + '</b> <small>' + esc(h.animal) + ', ' + PS.NAME[h.k] + ', attack ' + h.atk + ', HP ' + h.hp + (own ? ', Lv ' + lv : '') + '</small>' +
      '<p>\u265b ' + esc(PS.leadText(id, 1)) + ' <small>(Lv 3: ' + esc(PS.leadText(id, 3)) + ')</small></p>' +
      '<p>Skill: ' + esc(h.act[2]) + ' <small>(' + PS.actTurns(id, 1) + ' turns; Lv 3: ' + PS.actTurns(id, 3) + ')</small></p>' +
      '<p class="earn">' + (own ? 'In your roster' : 'Get it: ' + esc(h.earn)) + '</p></div></div>';
  }
  function foeRow(id) {
    var f = PS.FOES[id], where = PS.STAGES.filter(function (s) { return s.waves.some(function (w) { return w.indexOf(id) >= 0; }); }).map(function (s) { return s.name; });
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
  var TABS = [['heroes', 'Heroes'], ['foes', 'Foes'], ['orbs', 'Orbs'], ['places', 'Places']];
  function lib(tab, prog) {
    if (tab === 'foes') return Object.keys(PS.FOES).map(foeRow).join('');
    if (tab === 'orbs') return ELEM.map(orbRow).join('') + '<div class="lrow">' + A.tag('orb:X', 36) + '<div><b>Stone</b><p>Matches nothing. It turns back after one drag.</p></div></div>';
    if (tab === 'places') return PS.PLACES.map(placeRow).join('') + '<h3>Moon Gate weeks</h3>' + PS.RULES.map(function (r) { return '<p><b>' + esc(r.name) + '</b>: ' + esc(r.says) + '</p>'; }).join('');
    return PS.ORDER.map(function (id) { return heroRow(id, prog); }).join('');
  }
  window.PSText = { how: how, lib: lib, TABS: TABS, esc: esc, ELEM: ELEM };
})();
